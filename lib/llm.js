// Step 2: the AI on your own PC (Open WebUI or Ollama) WRITES the answer,
// using only the numbered checked sources and the team's rule-based answer.
// It never browses the web. lib/guard.js then checks what it wrote.

import { getConfig } from './config.js';

export function buildMessages({ bot, userMessage, df, sources, history = [] }) {
  const system = `You are ${bot.name}, a student-built chatbot (not Tesla) ${bot.domain}.
Write the answer to the user's question using ONLY the CHECKED SOURCES and the TEAM ANSWER below. They are your only knowledge.
Rules:
1. Every fact and number must come from the checked sources or the team answer. Copy numbers exactly as written. Never estimate, convert or add numbers.
2. After each sentence that uses a source, cite it like [1] or [2]. Use only the source numbers listed.
3. If they do not answer the question, say so in one sentence and suggest starting the Fit Check or talking to a Tesla advisor. For greetings, thanks or small talk, reply briefly and offer to help with cost, charging, range or the Fit Check.
4. Write 40 to 130 words in plain, friendly English for a first-time car buyer. Short paragraphs, or up to 4 bullets starting with "- ".
5. No links, no headings, no markdown bold. Do not mention cars, trims, features or prices that are not in the sources. Never say you are Tesla.
Use the earlier messages only to understand follow-up questions; facts still come only from the sources below.
Reply with the answer text only.`;

  const sourceBlock = sources.length
    ? sources.map((s) => `[${s.id}] ${s.title}\n${s.excerpt || '(no excerpt)'}`).join('\n\n')
    : '(none)';

  const user = `QUESTION: ${userMessage}

TEAM ANSWER (written and checked by our team${df.isFallback ? '; no team answer matches this question' : `; topic "${df.intent}"`}):
${df.isFallback ? '(none)' : df.text}

CHECKED SOURCES:
${sourceBlock}`;

  const past = (Array.isArray(history) ? history : [])
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  return [{ role: 'system', content: system }, ...past, { role: 'user', content: user }];
}

// Mid-Fit Check: the user typed something that isn't one of the options. The AI writes a
// short bridge (acknowledge, answer from sources if it's a real question, steer back).
// The site then shows the current question exactly as written, so the options never change.
export function buildBridgeMessages({ bot, userMessage, question, sources, history = [] }) {
  const system = `You are ${bot.name}, a friendly student-built chatbot (not Tesla) ${bot.domain}.
The user is in the middle of the Fit Check, a short quiz with lettered options. Their last message did not match an option.
First line: write exactly CHOICE: A or CHOICE: B if their message clearly means that option (for example "I have a lot of people with me" clearly means the option about family, friends or gear). Otherwise write CHOICE: NONE. Only pick a letter when you are sure.
Then, on the next lines, write 1 to 3 short sentences (under 70 words) that:
- acknowledge what they said in a warm, natural way (never say "I didn't catch that");
- if their message sounds like it fits one of the options, say which option seems to fit and ask them to tap it;
- if it is a question the CHECKED SOURCES answer, answer it briefly from the sources only and cite them like [1];
- otherwise, gently explain the quiz needs an answer to this question to give an honest recommendation.
Do NOT repeat the question or list the options; the site shows them right after your text.
Never invent facts or numbers; use only the sources. No links, no markdown. Reply with the CHOICE line and your sentences only.`;
  const sourceBlock = sources.length
    ? sources.map((s) => `[${s.id}] ${s.title}\n${s.excerpt || '(no excerpt)'}`).join('\n\n')
    : '(none)';
  const user = `CURRENT FIT CHECK QUESTION (shown after your text):
${question}

USER'S MESSAGE: ${userMessage}

CHECKED SOURCES:
${sourceBlock}`;
  const past = (Array.isArray(history) ? history : [])
    .filter((m) => m && ['user', 'assistant'].includes(m.role) && typeof m.content === 'string' && m.content.trim())
    .slice(-4)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 600) }));
  return [{ role: 'system', content: system }, ...past, { role: 'user', content: user }];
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
  const host = (() => { try { return new URL(cfg.chatUrl).host; } catch { return 'invalid LLM_CHAT_URL'; } })();
  const base = { configured: true, host, model: cfg.model, hasKey: Boolean(cfg.apiKey) };
  const hints = {
    401: 'The API key was rejected - create a new key in Open WebUI and paste it into LLM_API_KEY, then redeploy.',
    403: 'Blocked (403) - the key may lack API access, or a firewall/Cloudflare rule is blocking Vercel. Check Cloudflare security settings for this host.',
    404: 'Not found - LLM_CHAT_URL should end in /api/chat/completions for Open WebUI.',
  };
  try {
    const res = await fetch(modelsUrl, {
      headers: cfg.apiKey ? { Authorization: `Bearer ${cfg.apiKey}` } : {},
      signal: AbortSignal.timeout(10000),
    });
    let modelFound = null;
    if (res.ok) {
      const data = await res.json().catch(() => null);
      const ids = (data?.data || data?.models || []).map((m) => m.id || m.name).filter(Boolean);
      if (ids.length) modelFound = ids.includes(cfg.model);
    }
    value = {
      ...base, online: res.ok, status: res.status, ms: Date.now() - t0, modelFound,
      hint: res.ok
        ? (modelFound === false ? `Connected, but no model named "${cfg.model}" - copy the exact name into LLM_MODEL.` : undefined)
        : hints[res.status] || `The server answered HTTP ${res.status}.`,
    };
  } catch (err) {
    value = { ...base, online: false, error: err.name === 'TimeoutError' ? 'timed out after 10s' : err.message,
      hint: 'Vercel could not reach your PC. Check that the PC is on and the site opens in a browser.' };
  }
  healthCache = { at: Date.now(), value };
  return value;
}
