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
import { callLLM as realCallLLM, buildMessages, cleanAnswer, llmConfigured as realLlmConfigured } from './llm.js';
import { getSources as realGetSources } from './sources.js';
import { sourcesFor } from './knowledge.js';
import { checkAnswer, citedIds } from './guard.js';

const EMPTY_REPLY = "Sorry, I don't have an answer for that yet. Try asking another way.";
const FALLBACK_MIN_SCORE = 3; // Dialogflow mode: how well the library must match before the AI answers an unrecognised question

export async function handleChat({ message, sessionId, ai = true, history = [], state = null }, deps = {}) {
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
