// The whole reply flow.
//
// GenAI mode (default, CHAT_ENGINE=genai):
//   1. Our own code finds the topic and runs the Fit Check steps (agent/fitcheck-agent.mjs).
//   2. Fit Check questions, verdict cards and the welcome are shown as written (guided steps).
//   3. Everything else: pick checked sources (topic sources + library search).
//   4. The AI on your PC writes the answer from those sources only, with citations.
//   5. Code guardrails check it. If it fails or the PC is offline, the team's written answer is shown.
//
// Dialogflow mode (CHAT_ENGINE=dialogflow): same, but Dialogflow ES/CX finds the topic in step 1,
// and the AI only answers questions Dialogflow didn't recognise when the sources clearly cover them.

import { getConfig, PublicError } from './config.js';
import { detectIntent as realDetectIntent } from './dialogflow.js';
import { callLLM as realCallLLM, buildMessages, buildBridgeMessages, cleanAnswer, llmConfigured as realLlmConfigured } from './llm.js';
import { INTENTS } from '../agent/fitcheck-agent.mjs';
import { getSources as realGetSources } from './sources.js';
import { sourcesFor } from './knowledge.js';
import { checkAnswer, citedIds } from './guard.js';

const EMPTY_REPLY = "Sorry, I don't have an answer for that yet. Try asking another way.";
const FALLBACK_MIN_SCORE = 3;
const RESUME = 'Resume the Fit Check';
const RESUME_RE = /^\s*(resume|continue|back to|go back to|return to|keep going with)\b.*\b(fit check|quiz)\b|^\s*(resume|continue|keep going)\s*[.!]?\s*$/i;

// Fit Check helpers (GenAI mode: the browser carries the quiz state between messages)
const isQuizCtx = (k) => /^quiz-/.test(k);
const activeQuiz = (state) => (state && typeof state === 'object' ? Object.keys(state).find((k) => isQuizCtx(k) && state[k] > 0) : null);
const reaskFor = (ctx) => INTENTS.find((i) => i.fallback && i.inputContexts.includes(ctx));
const questionOf = (reask) => reask.messages.slice(1).join('\n\n'); // Dialogflow mode: how well the library must match before the AI answers an unrecognised question

async function handleChatInner({ message, sessionId, ai = true, history = [], state = null, _picked = null }, deps = {}) {
  const {
    detectIntent = realDetectIntent,
    callLLM = realCallLLM,
    getSources = realGetSources,
    llmConfigured = realLlmConfigured,
  } = deps;
  const cfg = getConfig();
  const genai = cfg.engine === 'genai';

  const userMessage = String(message ?? '').trim();
  if (!userMessage) throw new PublicError(400, 'Type a message first.');
  if (userMessage.length > cfg.limits.maxMessageChars) {
    throw new PublicError(400, `Please keep messages under ${cfg.limits.maxMessageChars} characters.`);
  }
  const past = Array.isArray(history) ? history.slice(-6) : [];
  const quizCtx = genai ? activeQuiz(state) : null;

  // "Resume the Fit Check": show the question they paused on, exactly as written
  if (quizCtx && RESUME_RE.test(userMessage)) {
    const r = reaskFor(quizCtx);
    if (r) {
      return {
        answer: `Picking up where you left off.\n\n${questionOf(r)}`,
        answeredBy: 'guided', engine: cfg.engine,
        ruleBased: { engine: 'Fit Check rules (in our code)', intent: r.name.replace('.fallback', '.resume'), confidence: 1, isFallback: false, matchType: 'RESUME', text: questionOf(r) },
        sources: [], suggestions: r.suggestions, state: { [quizCtx]: 2 },
        ai: { status: 'skipped', reason: 'Resuming the Fit Check: the question is shown exactly as our team wrote it.' },
        timings: { rulesMs: 0 },
      };
    }
  }

  // 1. Topic + Fit Check step
  const t0 = Date.now();
  const df = await detectIntent(userMessage, sessionId, state && typeof state === 'object' ? state : null);
  const rulesMs = Date.now() - t0;
  const ruleText = df.text || EMPTY_REPLY;
  const intentSources = getSources(df.intent, df.payload);

  const result = {
    answer: ruleText,
    answeredBy: 'rule-based',
    engine: cfg.engine,
    ruleBased: {
      engine: df.engine,
      intent: df.intent,
      page: df.page,
      confidence: df.confidence,
      isFallback: df.isFallback,
      matchType: df.matchType,
      text: ruleText,
      parameters: df.parameters,
    },
    sources: intentSources,
    suggestions: Array.isArray(df.payload?.suggestions)
      ? df.payload.suggestions.filter((s) => typeof s === 'string').slice(0, 6)
      : [],
    state: df.contexts || null,
    ai: { status: 'off', reason: 'AI answers are switched off, so this is the team\'s written answer.' },
    timings: { rulesMs },
  };
  const keep = (answeredBy, status, reason, extra = {}) => {
    result.answeredBy = answeredBy;
    result.ai = { status, reason, ...extra };
    return result;
  };
  const backup = genai ? 'backup' : 'rule-based';

  // A side question in the middle of the Fit Check: answer it, keep the user's place,
  // and offer to resume (unless they deliberately left, e.g. the welcome or a verdict).
  const matched = INTENTS.find((i) => i.name === df.intent);
  const pausedQuiz = quizCtx && !/^quiz\./.test(df.intent || '')
    && !(matched?.outputContexts || []).some((c) => c.name === quizCtx && c.lifespan === 0);
  if (pausedQuiz) {
    result.state = { ...(result.state || {}), [quizCtx]: 2 };
    result.suggestions = [RESUME, ...result.suggestions.filter((x) => x !== RESUME)].slice(0, 6);
    result.resumeNote = 'You can pick up the Fit Check where you left off any time: tap "Resume the Fit Check".';
  }

  // Off-script answer during the Fit Check: the AI acknowledges it, answers from the sources if
  // it's a real question, and steers back; then the question is shown exactly as written.
  const isReask = genai && /^quiz\..*\.fallback$/.test(df.intent || '');
  if (isReask && ai && llmConfigured()) {
    const question = questionOf(matched || { messages: [ruleText] });
    const { sources, topScore } = sourcesFor({ question: userMessage, max: 3 });
    const useSources = topScore >= FALLBACK_MIN_SCORE ? sources : [];
    const t1 = Date.now();
    try {
      const raw = cleanAnswer(await callLLM(buildBridgeMessages({ bot: cfg.bot, userMessage, question, sources: useSources, history: past })));
      result.timings.llmMs = Date.now() - t1;
      const choice = (raw.match(/^\s*CHOICE:\s*(A|B|NONE)\b/im) || [])[1]?.toUpperCase();
      const bridge = raw.replace(/^\s*CHOICE:.*$/im, '').trim();

      // The AI is sure the message means one of the options: answer that option for them,
      // through the same Fit Check rules (so the next question and the numbers are as written).
      const chips = matched?.suggestions || [];
      const chip = choice === 'A' ? chips[0] : choice === 'B' ? chips[1] : null;
      if (chip && !_picked && state) {
        const next = await handleChatInner({ message: chip, sessionId, ai, history, state, _picked: chip }, deps);
        if (!/fallback/.test(next.ruleBased?.intent || '')) {
          next.ai = { status: 'applied', model: cfg.llm.model, matchedOption: choice,
            reason: `The AI read your answer as option ${choice} ("${chip}"), and the Fit Check continued with that option exactly as our team wrote it.` };
          next.timings = { ...next.timings, llmMs: result.timings.llmMs };
          next.answer = `Sounds like option ${choice}: ${chip.charAt(0).toLowerCase()}${chip.slice(1)}.\n\n${next.answer}`;
          return next;
        }
      }
      if (!bridge) return keep('guided', 'rejected', 'The AI reply was empty, so the question is shown as written.');
      const check = checkAnswer({ answer: bridge, ruleText: question, userMessage, sources: useSources, guard: { ...cfg.guard, maxWords: 90 } });
      const parrots = /didn.t catch|^[AB]\)|\n[AB]\)/i.test(bridge);
      if (check.ok && !parrots && useSources.length === 0 && /\[\d+\]/.test(bridge)) check.ok = false;
      if (check.ok && !parrots) {
        result.answer = `${bridge}\n\n${question}`;
        result.answeredBy = 'ai-from-checked-sources';
        result.sources = useSources;
        result.cited = citedIds(bridge);
        result.ai = { status: 'applied', model: cfg.llm.model,
          reason: 'Your message wasn\'t one of the options, so the AI wrote a short reply from our checked sources, then the Fit Check question is shown exactly as written.' };
        return result;
      }
      return keep('guided', 'rejected', `Our checks blocked the AI reply (${parrots ? 'it repeated the options' : check.reasons.join('; ')}), so the question is shown as written.`, { attempted: bridge, model: cfg.llm.model });
    } catch (err) {
      console.error('[llm]', err.message);
      result.timings.llmMs = Date.now() - t1;
      return keep('guided', 'unavailable', 'The AI on our PC is offline, so the question is shown as written.');
    }
  }

  // 2. Guided steps are never rewritten. (In GenAI mode the AI does handle the general
  //    "didn't catch that" case; mid-quiz fallbacks still re-ask the same question.)
  const aiHandlesFallback = genai && df.intent === 'Default Fallback Intent';
  if ((df.payload?.polish === false && !aiHandlesFallback) || cfg.llm.noPolishIntents.includes(df.intent)) {
    return keep('guided', 'skipped', 'Fit Check questions, verdict cards and the welcome are shown exactly as our team wrote them, so the numbers never change.');
  }
  if (!ai) return result;

  // 3. Checked sources for this question (a short follow-up also searches with the previous question)
  let picked = sourcesFor({ intentSources, question: userMessage });
  const lastUser = [...past].reverse().find((m) => m?.role === 'user' && typeof m.content === 'string');
  if (picked.topScore < FALLBACK_MIN_SCORE && lastUser) {
    const again = sourcesFor({ intentSources, question: `${userMessage} ${lastUser.content.slice(0, 300)}` });
    if (again.topScore > picked.topScore) picked = again;
  }
  const { sources, topScore } = picked;
  if (!genai && df.isFallback && (topScore < FALLBACK_MIN_SCORE || !sources.length)) {
    return keep('rule-based', 'skipped', "Dialogflow didn't recognise this and none of our checked sources cover it, so the AI doesn't answer.");
  }
  if (!llmConfigured()) {
    return keep(backup, 'unavailable', 'The AI on our PC is not set up, so the team\'s written answer is shown.');
  }

  // 4. The AI writes the answer from the sources
  const t1 = Date.now();
  let answer;
  try {
    answer = cleanAnswer(await callLLM(buildMessages({ bot: cfg.bot, userMessage, df: { ...df, text: ruleText }, sources, history: past })));
  } catch (err) {
    console.error('[llm]', err.message);
    result.timings.llmMs = Date.now() - t1;
    return keep(backup, 'unavailable', 'The AI on our PC is offline right now, so the team\'s written answer is shown.');
  }
  result.timings.llmMs = Date.now() - t1;

  // 5. Guardrails
  const check = checkAnswer({ answer, ruleText: df.isFallback ? '' : ruleText, userMessage, sources, guard: cfg.guard });
  if (!check.ok) {
    return keep(backup, 'rejected', `Our checks blocked the AI answer (${check.reasons.join('; ')}), so the team's written answer is shown.`, {
      attempted: answer,
      model: cfg.llm.model,
    });
  }

  result.answer = answer;
  result.answeredBy = 'ai-from-checked-sources';
  result.sources = sources;
  result.cited = citedIds(answer);
  result.ai = {
    status: 'applied',
    reason: sources.length
      ? 'The AI wrote this answer using only our checked sources. Code checked every number, car and link against them.'
      : 'No checked source covers this, so the AI only gave a short reply with no facts. Code checked it adds no numbers or links.',
    model: cfg.llm.model,
  };
  if (df.isFallback && !result.suggestions.length) result.suggestions = ['Start the Fit Check', 'Talk to a person'];
  return result;
}

export async function handleChat(args, deps) {
  const r = await handleChatInner(args, deps);
  if (r.resumeNote) {
    r.answer = `${r.answer}\n\n${r.resumeNote}`;
    delete r.resumeNote;
  }
  return r;
}
