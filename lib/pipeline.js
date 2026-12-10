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
const questionOf = (reask) => reask.messages.slice(1).join('\n\n');
const normPick = (t) => String(t).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
// A tap on an option button (or a bare letter) needs no judging.
const isExactPick = (msg, chips) => {
  const m = normPick(msg);
  return ['a', 'b', 'option a', 'option b'].includes(m) || chips.some((c) => normPick(c) === m);
}; // Dialogflow mode: how well the library must match before the AI answers an unrecognised question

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

  // Typed answers during the Fit Check. Word-matching alone can't tell "a lot of people" from
  // "hundreds of people", so when a quiz question is open and the user typed (rather than tapped
  // an option), the AI judges what they meant:
  //   - clearly option A or B  -> the Fit Check continues with that option, exactly as written;
  //   - joke / impossible / unclear / a side remark -> a short AI reply, then the same question again.
  // The AI never writes the questions, options or verdict cards. If it's offline or its reply fails
  // the checks, the word-matching result (or the question as written) is used.
  const isReask = genai && /^quiz\..*\.fallback$/.test(df.intent || '');
  const activeReask = quizCtx ? reaskFor(quizCtx) : null;
  const isStepForActive = genai && !!quizCtx && !!matched && !matched.fallback && matched.inputContexts.includes(quizCtx);
  const typed = !isExactPick(userMessage, activeReask?.suggestions || []);
  if ((isReask || (isStepForActive && typed)) && activeReask && ai && llmConfigured() && !_picked) {
    const question = questionOf(activeReask);
    const chips = activeReask.suggestions;
    const { sources, topScore } = sourcesFor({ question: userMessage, max: 3 });
    const useSources = topScore >= FALLBACK_MIN_SCORE ? sources : [];
    const t1 = Date.now();
    let raw = null;
    let llmError = '';
    try {
      raw = cleanAnswer(await callLLM(buildBridgeMessages({ bot: cfg.bot, userMessage, question, chips, sources: useSources, history: past })));
    } catch (err) {
      llmError = err.message;
      console.error('[llm]', err.message);
    }
    const llmMs = Date.now() - t1;
    result.timings.llmMs = llmMs;
    if (raw === null && isReask) return keep('guided', 'unavailable', `The AI on our PC didn't answer (${llmError}), so the question is shown as written.`);
    if (raw === null) raw = ''; // offline on a typed answer: fall through to the keyword match below
    const choice = (raw.match(/^\s*CHOICE:\s*(A|B|NONE)\b/im) || [])[1]?.toUpperCase() || 'NONE';
    const said = raw.replace(/^\s*CHOICE:.*$/im, '').trim();
    const check = checkAnswer({ answer: said, ruleText: question, userMessage, sources: useSources, guard: { ...cfg.guard, maxWords: 90 }, requireCitations: false });
    const parrots = /didn.t catch|^[AB]\)|\n[AB]\)/i.test(said);
    const saidOk = !!said && check.ok && !parrots && !(useSources.length === 0 && /\[\d+\]/.test(said));

    // Clearly one of the options: continue the Fit Check with it
    const chip = choice === 'A' ? chips[0] : choice === 'B' ? chips[1] : null;
    if (chip) {
      const next = await handleChatInner({ message: chip, sessionId, ai, history, state, _picked: chip }, deps);
      if (!/fallback/.test(next.ruleBased?.intent || '')) {
        const lead = saidOk ? said : `Sounds like option ${choice}: ${chip.charAt(0).toLowerCase()}${chip.slice(1)}.`;
        next.answer = `${lead}\n\n${next.answer}`;
        next.ai = { status: 'applied', model: cfg.llm.model, matchedOption: choice,
          reason: `The AI read "${userMessage}" as option ${choice} ("${chip}"), so the Fit Check continued with that option exactly as our team wrote it.` };
        next.timings = { ...next.timings, llmMs };
        if (saidOk) { next.sources = useSources; next.cited = citedIds(said); }
        return next;
      }
    }

    // Not a clear option: short AI reply, then ask the same question again (keep the user's place)
    if (saidOk) {
      return {
        ...result,
        answer: `${said}\n\n${question}`,
        answeredBy: 'ai-from-checked-sources',
        ruleBased: { ...result.ruleBased, intent: activeReask.name, isFallback: true, matchType: 'AI_JUDGED_UNCLEAR', text: activeReask.messages.join('\n\n') },
        suggestions: chips,
        state: { ...(isReask ? result.state : {}), [quizCtx]: 2 },
        sources: useSources,
        cited: citedIds(said),
        ai: { status: 'applied', model: cfg.llm.model,
          reason: isStepForActive
            ? `Keyword matching guessed "${df.intent}", but the AI judged "${userMessage}" isn't a clear answer, so it replied and asked the question again.`
            : 'Your message wasn\'t one of the options, so the AI wrote a short reply, then the Fit Check question is shown exactly as written.' },
      };
    }
    if (!raw) { result.ai = { status: 'unavailable', reason: `The AI on our PC didn't answer (${llmError || 'empty reply'}), so your typed answer was matched by keywords.` }; }
    const why = parrots ? 'it repeated the options' : said ? check.reasons.join('; ') : 'it was empty';
    // The AI answered and did not pick an option: never let keyword matching override that.
    // Show the question again as written (its reply failed our checks, so it isn't shown).
    if (raw) {
      return {
        ...result,
        answer: activeReask.messages.join('\n\n'),
        answeredBy: 'guided',
        ruleBased: { ...result.ruleBased, intent: activeReask.name, isFallback: true, matchType: 'AI_JUDGED_UNCLEAR', text: activeReask.messages.join('\n\n') },
        suggestions: chips,
        state: { ...(isReask ? result.state : {}), [quizCtx]: 2 },
        sources: [],
        ai: { status: 'rejected', model: cfg.llm.model, attempted: raw,
          reason: `The AI judged "${userMessage}" isn't a clear answer, but its reply failed our checks (${why}), so the question is shown again as written.` },
      };
    }
    // AI offline on a typed answer: fall through to the (strict) keyword match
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
    return keep(backup, 'unavailable', `The AI on our PC didn't answer (${err.message}), so the team's written answer is shown.`);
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
