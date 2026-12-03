// Step 2: the AI on your own PC (Open WebUI or Ollama) WRITES the answer,
// using only the numbered checked sources and the team's rule-based answer.
// It never browses the web. lib/guard.js then checks what it wrote.

import { getConfig } from './config.js';

export function buildMessages({ bot, userMessage, df, sources }) {
  const system = `You are ${bot.name}, a student-built chatbot (not Tesla) ${bot.domain}.
Write the answer to the user's question using ONLY the CHECKED SOURCES and the TEAM ANSWER below. They are your only knowledge.
Rules:
1. Every fact and number must come from the checked sources or the team answer. Copy numbers exactly as written. Never estimate, convert or add numbers.
2. After each sentence that uses a source, cite it like [1] or [2]. Use only the source numbers listed.
3. If they do not answer the question, say so in one sentence and suggest starting the Fit Check or talking to a Tesla advisor.
4. Write 40 to 130 words in plain, friendly English for a first-time car buyer. Short paragraphs, or up to 4 bullets starting with "- ".
5. No links, no headings, no markdown bold. Do not mention cars, trims, features or prices that are not in the sources. Never say you are Tesla.
Reply with the answer text only.`;

  const sourceBlock = sources.length
    ? sources.map((s) => `[${s.id}] ${s.title}\n${s.excerpt || '(no excerpt)'}`).join('\n\n')
    : '(none)';

  const user = `QUESTION: ${userMessage}

TEAM ANSWER (rule-based, written and checked by our team${df.isFallback ? '; Dialogflow did not recognise this question' : `; matched intent "${df.intent}"`}):
${df.isFallback ? '(none)' : df.text}

CHECKED SOURCES:
${sourceBlock}`;

  return [
    { role: 'system', content: system },
    { role: 'user', content: user },
  ];
}

// Clean up what the model returned: strip thinking blocks, markdown and stray labels.
export function cleanAnswer(content) {
  return String(content || '')
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*(answer|response)\s*:\s*/i, '')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/^#+\s*/gm, '')
    .replace(/^\s*[*•]\s+/gm, '- ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function post(cfg, body) {
  return fetch(cfg.chatUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(cfg.timeoutMs),
  });
}

export async function callLLM(messages) {
  const cfg = getConfig().llm;
  const res = await post(cfg, { model: cfg.model, messages, temperature: 0.2, max_tokens: 500, stream: false });
  if (!res.ok) throw new Error(`LLM HTTP ${res.status}: ${(await res.text().catch(() => '')).slice(0, 200)}`);
  const data = await res.json();
  return data?.choices?.[0]?.message?.content ?? '';
}

export function llmConfigured() {
  return Boolean(getConfig().llm.chatUrl);
}

let healthCache = { at: 0, value: null };

export async function llmHealth() {
  const cfg = getConfig().llm;
  if (!cfg.chatUrl) return { configured: false, online: false };
  if (Date.now() - healthCache.at < 30000 && healthCache.value) return healthCache.value;
  const modelsUrl = cfg.chatUrl.replace(/\/chat\/completions\/?$/, '/models');
  const t0 = Date.now();
  let value;
  try {
    const res = await fetch(modelsUrl, {
      headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {},
      signal: AbortSignal.timeout(4000),
    });
    value = { configured: true, online: res.ok, model: cfg.model, ms: Date.now() - t0 };
  } catch {
    value = { configured: true, online: false, model: cfg.model };
  }
  healthCache = { at: Date.now(), value };
  return value;
}
