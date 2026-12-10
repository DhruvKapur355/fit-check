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
export function buildBridgeMessages({ bot, userMessage, question, chips = [], sources, history = [] }) {
  const system = `You are ${bot.name}, a friendly student-built chatbot (not Tesla) ${bot.domain}.
The user is in the middle of the Fit Check, a short quiz. They typed a reply to the current question instead of tapping an option.

Line 1: decide what they meant and write exactly one of:
CHOICE: A   (their reply clearly and realistically means option A)
CHOICE: B   (their reply clearly and realistically means option B)
CHOICE: NONE   (anything else: unclear, both, neither, a question, small talk, a joke, or impossible / exaggerated, like "hundreds of people" or "I live on the moon")
Only choose A or B when a real person would obviously mean that option. When in doubt, choose NONE.

Then write 1 or 2 short sentences (under 60 words):
- After CHOICE: A or B: acknowledge their answer naturally in their own words (for example "A full car most days, got it."). Do not restate the option.
- After CHOICE: NONE: reply warmly. For a joke or an impossible answer, play along lightly, then say which option is closest to real life and ask them to pick. For a question the CHECKED SOURCES answer, answer it briefly from the sources and cite them like [1]. Otherwise say the Fit Check needs this answer to give an honest pick.
Never say "I didn't catch that". Do not repeat the question or list the options; the site shows them after your text.
Never invent facts or numbers; use only the sources. No links, no markdown.`;
  const sourceBlock = sources.length
    ? sources.map((s) => `[${s.id}] ${s.title}\n${s.excerpt || '(no excerpt)'}`).join('\n\n')
    : '(none)';
  const user = `CURRENT FIT CHECK QUESTION:
${question}
${chips.length === 2 ? `(Option A button: "${chips[0]}". Option B button: "${chips[1]}".)` : ''}

USER'S REPLY: ${userMessage}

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
  // Qwen3-style models "think" before answering; Open WebUI may force thinking on. "/no_think" is
  // Qwen3's own switch to skip it, so answers come back fast and the token budget goes to the answer.
  const msgs = /qwen3/i.test(cfg.model)
    ? messages.map((m, i) => (i === messages.length - 1 && m.role === 'user' ? { ...m, content: `${m.content}\n\n/no_think` } : m))
    : messages;
  let res;
  try {
    // think: false asks Open WebUI / Ollama not to use thinking mode (llama3.1 doesn't support it).
    res = await post(cfg, { model: cfg.model, messages: msgs, temperature: 0.2, max_tokens: cfg.maxTokens, stream: false, think: false });
  } catch (err) {
    if (err.name === 'TimeoutError' || err.name === 'AbortError') throw new Error(`no reply within ${Math.round(cfg.timeoutMs / 1000)}s`);
    throw new Error(`couldn't connect (${err.cause?.code || err.message})`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160)}`);
  const data = await res.json().catch(() => null);
  const choice = data?.choices?.[0];
  const content = choice?.message?.content;
  if (typeof content !== 'string') throw new Error(`unexpected reply format: ${JSON.stringify(data).slice(0, 160)}`);
  const visible = content.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '').trim();
  if (!visible) {
    const thought = choice?.message?.reasoning_content || choice?.message?.reasoning || /<think>/i.test(content);
    throw new Error(thought
      ? `the model spent its whole reply thinking and gave no answer (finish: ${choice?.finish_reason || 'unknown'})`
      : `empty reply (finish: ${choice?.finish_reason || 'unknown'})`);
  }
  return visible;
}

// A real, tiny request to the model (used by /api/health?test=1).
export async function llmTest() {
  const cfg = getConfig().llm;
  if (!cfg.chatUrl) return { ok: false, error: 'LLM_CHAT_URL is not set' };
  const t0 = Date.now();
  try {
    const reply = await callLLM([{ role: 'user', content: 'In one sentence, say what an electric car is.' }]);
    return { ok: true, ms: Date.now() - t0, reply: reply.slice(0, 80), timeoutMs: cfg.timeoutMs };
  } catch (err) {
    return { ok: false, ms: Date.now() - t0, error: err.message, timeoutMs: cfg.timeoutMs };
  }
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
