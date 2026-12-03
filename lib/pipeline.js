// The whole reply flow, in order:
//   1. Dialogflow (rule-based) matches the intent and gives the team's checked answer.
//   2. The Fit Check questions and verdict cards always stay exactly as written.
//   3. Pick the checked sources for this question (intent sources + library search).
//   4. The AI on your PC writes the answer from those sources only, with citations.
//   5. Code guardrails check it. If anything fails, or the PC is offline, or AI answers
//      are switched off, the site shows the rule-based answer instead.

import { getConfig, PublicError } from './config.js';
import { detectIntent as realDetectIntent } from './dialogflow.js';
import { callLLM as realCallLLM, buildMessages, cleanAnswer, llmConfigured as realLlmConfigured } from './llm.js';
import { getSources as realGetSources } from './sources.js';
import { sourcesFor } from './knowledge.js';
import { checkAnswer, citedIds } from './guard.js';

const EMPTY_REPLY = "Sorry, I don't have an answer for that yet. Try asking another way.";
const FALLBACK_MIN_SCORE = 3; // how well the library must match before the AI answers a question Dialogflow didn't recognise

export async function handleChat({ message, sessionId, ai = true }, deps = {}) {
  const {
    detectIntent = realDetectIntent,
    callLLM = realCallLLM,
    getSources = realGetSources,
    llmConfigured = realLlmConfigured,
  } = deps;
  const cfg = getConfig();

  const userMessage = String(message ?? '').trim();
  if (!userMessage) throw new PublicError(400, 'Type a message first.');
  if (userMessage.length > cfg.limits.maxMessageChars) {
    throw new PublicError(400, `Please keep messages under ${cfg.limits.maxMessageChars} characters.`);
  }

  // 1. Rule-based answer from Dialogflow
  const t0 = Date.now();
  const df = await detectIntent(userMessage, sessionId);
  const dfMs = Date.now() - t0;
  const ruleText = df.text || EMPTY_REPLY;
  const intentSources = getSources(df.intent, df.payload);

  const result = {
    answer: ruleText,
    answeredBy: 'rule-based',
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
    ai: { status: 'off', reason: 'AI answers are switched off, so this is the exact Dialogflow response.' },
    timings: { dialogflowMs: dfMs },
  };
  const keepRule = (status, reason, extra = {}) => { result.ai = { status, reason, ...extra }; return result; };

  // 2. Cases where the AI never writes
  if (!ai) return result;
  if (df.payload?.polish === false || cfg.llm.noPolishIntents.includes(df.intent)) {
    return keepRule('skipped', 'Fit Check questions, verdicts and the welcome stay exactly as our team wrote them.');
  }

  // 3. Checked sources for this question
  const { sources, topScore } = sourcesFor({ intentSources, question: userMessage });
  if (df.isFallback && (topScore < FALLBACK_MIN_SCORE || !sources.length)) {
    return keepRule('skipped', "Dialogflow didn't recognise this and none of our checked sources cover it, so the AI doesn't answer.");
  }
  if (!llmConfigured()) {
    return keepRule('unavailable', 'The AI on our PC is not set up, so the Dialogflow response is shown.');
  }

  // 4. The AI writes the answer from the sources
  const t1 = Date.now();
  let answer;
  try {
    answer = cleanAnswer(await callLLM(buildMessages({ bot: cfg.bot, userMessage, df: { ...df, text: ruleText }, sources })));
  } catch (err) {
    console.error('[llm]', err.message);
    result.timings.llmMs = Date.now() - t1;
    return keepRule('unavailable', 'The AI on our PC is offline right now, so the Dialogflow response is shown.');
  }
  result.timings.llmMs = Date.now() - t1;

  // 5. Guardrails
  const check = checkAnswer({ answer, ruleText: df.isFallback ? '' : ruleText, userMessage, sources, guard: cfg.guard });
  if (!check.ok) {
    return keepRule('rejected', `Our checks blocked the AI answer (${check.reasons.join('; ')}), so the Dialogflow response is shown.`, {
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
    reason: df.isFallback
      ? "Dialogflow didn't match an intent, so the AI answered from our checked sources only. Every number was checked against them."
      : 'Dialogflow matched the intent; the AI wrote this answer from our checked sources only. Every number was checked against them.',
    model: cfg.llm.model,
  };
  if (df.isFallback && !result.suggestions.length) result.suggestions = ['Start the Fit Check', 'Talk to a person'];
  return result;
}
