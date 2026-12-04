// Fit Check chat widget. Bottom-right button -> panel. Talks to /api/chat.
(function () {
  const store = {
    get(k) { try { return window.sessionStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { window.sessionStorage.setItem(k, v); } catch { /* ignore */ } },
    getL(k) { try { return window.localStorage.getItem(k); } catch { return null; } },
    setL(k, v) { try { window.localStorage.setItem(k, v); } catch { /* ignore */ } },
  };
  const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
  let sessionId = store.get('fc-session') || newId();
  store.set('fc-session', sessionId);

  const SVG = {
    chat: '<svg viewBox="0 0 24 24"><path d="M4 5h16v11H10l-5 4v-4H4z"/><path d="M8.5 10.5l2 2 4.5-4.5"/></svg>',
    check: '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    reset: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4h4"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M12 19V5M5.5 11.5L12 5l6.5 6.5"/></svg>',
  };

  document.body.insertAdjacentHTML('beforeend', `
    <button class="fc-launch" id="fcLaunch" type="button" aria-label="Open the Fit Check chatbot">${SVG.chat}<span class="lbl">Ask Fit Check</span></button>
    <section class="fc-panel" id="fcPanel" role="dialog" aria-label="Fit Check chatbot" aria-hidden="true">
      <div class="fc-head">
        <div class="fc-avatar">${SVG.check}</div>
        <div class="fc-title"><b>Fit Check</b><span><i class="fc-dot" id="fcDot"></i><span id="fcStatus">Student prototype, not Tesla</span></span></div>
        <button class="fc-hbtn" id="fcReset" type="button" title="New chat" aria-label="Start a new chat">${SVG.reset}</button>
        <button class="fc-hbtn" id="fcClose" type="button" title="Close" aria-label="Close chat">${SVG.close}</button>
      </div>
      <div class="fc-modebar">
        <label class="fc-switch" id="fcSwitch" hidden title="On: the AI writes each answer from our checked sources. Off: the exact rule-based Dialogflow answer.">
          <input type="checkbox" id="fcAi" /><span class="fc-track"></span><span>AI answers</span>
        </label>
        <span id="fcModeText"></span>
      </div>
      <div class="fc-msgs" id="fcMsgs" aria-live="polite"></div>
      <div class="fc-chips" id="fcChips"></div>
      <form class="fc-form" id="fcForm">
        <textarea id="fcInput" rows="1" maxlength="500" placeholder="Ask about cost, charging, range..." aria-label="Message"></textarea>
        <button class="fc-send" id="fcSend" type="submit" aria-label="Send" disabled>${SVG.send}</button>
      </form>
      <div class="fc-fine">Answers can be wrong. Check prices on tesla.com. Please don't share personal details.</div>
    </section>`);

  const $ = (id) => document.getElementById(id);
  const panel = $('fcPanel'); const launch = $('fcLaunch'); const msgs = $('fcMsgs');
  const chips = $('fcChips'); const form = $('fcForm'); const input = $('fcInput'); const send = $('fcSend');
  const aiBox = $('fcAi'); const modeText = $('fcModeText');
  let started = false; let busy = false; let engine = 'genai';
  let history = []; let state = null; // last messages for follow-ups; Fit Check progress

  aiBox.checked = store.getL('fc-ai') !== 'off';
  const setModeText = () => {
    modeText.textContent = engine === 'genai' ? 'AI writes every answer from our checked sources'
      : aiBox.checked ? 'Written from checked sources' : 'Exact rule-based answers';
  };
  setModeText();
  aiBox.addEventListener('change', () => { store.setL('fc-ai', aiBox.checked ? 'on' : 'off'); setModeText(); });

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Plain text -> paragraphs and lists, with [n] citations linked to the sources.
  function render(text, sources = []) {
    const cite = (s) => s.replace(/\[(\d+)\]/g, (m, n) => {
      const src = sources.find((x) => x.id === Number(n));
      if (!src) return '';
      return src.url ? `<sup><a href="${esc(src.url)}" target="_blank" rel="noopener" title="${esc(src.title)}">${n}</a></sup>` : `<sup>${n}</sup>`;
    });
    const blocks = String(text).trim().split(/\n{2,}/);
    return blocks.map((block) => {
      const lines = block.split('\n');
      let html = ''; let list = null; let para = [];
      const flushPara = () => { if (para.length) { html += `<p>${para.join('<br>')}</p>`; para = []; } };
      const flushList = () => { if (list) { html += `<${list.tag}>${list.items.map((i) => `<li>${i}</li>`).join('')}</${list.tag}>`; list = null; } };
      for (const raw of lines) {
        const ul = raw.match(/^\s*[-•]\s+(.*)/); const ol = raw.match(/^\s*\d+[.)]\s+(.*)/);
        if (ul || ol) {
          flushPara();
          const tag = ul ? 'ul' : 'ol';
          if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
          list.items.push(cite(esc((ul || ol)[1])));
        } else if (raw.trim()) { flushList(); para.push(cite(esc(raw))); }
      }
      flushList(); flushPara();
      return html;
    }).join('');
  }

  const scroll = () => { msgs.scrollTop = msgs.scrollHeight; };

  function addUser(text) {
    const el = document.createElement('div');
    el.className = 'fc-msg user'; el.textContent = text;
    msgs.appendChild(el); scroll();
  }

  function addBot(data) {
    const el = document.createElement('div');
    el.className = 'fc-msg bot';
    const sources = data.sources || [];
    const used = data.answeredBy === 'ai-from-checked-sources' && Array.isArray(data.cited) && data.cited.length
      ? sources.filter((s) => data.cited.includes(s.id)) : sources;
    const isAI = data.answeredBy === 'ai-from-checked-sources';
    const TAGS = {
      'ai-from-checked-sources': '<span class="fc-tag ai">AI · from checked sources</span>',
      guided: data.ai?.matchedOption ? '<span class="fc-tag ai">AI understood your answer · Fit Check step</span>' : '<span class="fc-tag rule">Fit Check step</span>',
      backup: `<span class="fc-tag rule">${data.ai?.status === 'rejected' ? 'Team answer (AI draft blocked)' : 'Team answer (AI offline)'}</span>`,
      'rule-based': '<span class="fc-tag rule">Rule-based</span>',
    };
    const tag = TAGS[data.answeredBy] || TAGS['rule-based'];
    const topicLabel = data.engine === 'dialogflow' ? 'Dialogflow (rule-based)' : 'Topic (found by our code)';
    el.innerHTML = `
      <div class="fc-bubble">${render(data.answer, sources)}</div>
      <div class="fc-meta">${tag}${used.length ? `<button type="button" class="fc-tag" data-t="src">${used.length} source${used.length > 1 ? 's' : ''}</button>` : ''}<button type="button" class="fc-tag" data-t="how">How was this answered?</button></div>
      <div class="fc-details" data-p="src" hidden>
        <h6>Checked sources</h6>
        <ol>${used.map((s) => `<li value="${s.id}">${s.url ? `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a>` : esc(s.title)}${s.excerpt ? `<div class="ex">${esc(s.excerpt)}</div>` : ''}</li>`).join('')}</ol>
      </div>
      <div class="fc-details" data-p="how" hidden>
        <h6>${topicLabel}</h6>
        <div>Intent: <b>${esc(data.ruleBased?.intent || 'none')}</b>${data.ruleBased?.isFallback ? ' (no match)' : ''}${typeof data.ruleBased?.confidence === 'number' ? ` · confidence ${data.ruleBased.confidence.toFixed(2)}` : ''}</div>
        <h6>AI</h6>
        <div>${esc(data.ai?.reason || '')}${data.ai?.model ? ` <span class="ex">(${esc(data.ai.model)})</span>` : ''}</div>
        ${isAI ? `<h6>Team's written answer for this topic</h6><pre>${esc(data.ruleBased?.text || '')}</pre>` : ''}
        ${data.ai?.attempted ? `<h6>Blocked AI draft</h6><pre>${esc(data.ai.attempted)}</pre>` : ''}
      </div>`;
    el.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => {
      const p = el.querySelector(`[data-p="${b.dataset.t}"]`);
      p.hidden = !p.hidden; if (!p.hidden) p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }));
    msgs.appendChild(el); scroll();
  }

  function addError(text, hint) {
    const el = document.createElement('div');
    el.className = 'fc-msg bot';
    el.innerHTML = `<div class="fc-bubble err">${esc(text)}${hint ? `<br><small>${esc(hint)}</small>` : ''}</div>`;
    msgs.appendChild(el); scroll();
  }

  function setChips(list) {
    chips.innerHTML = '';
    (list || []).forEach((t) => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'fc-chip'; b.textContent = t;
      b.addEventListener('click', () => ask(t));
      chips.appendChild(b);
    });
  }

  async function sendMessage(text, { silent = false } = {}) {
    if (busy) return;
    busy = true; send.disabled = true; setChips([]);
    if (!silent) addUser(text);
    const typing = document.createElement('div');
    typing.className = 'fc-msg bot'; typing.innerHTML = '<div class="fc-typing"><i></i><i></i><i></i></div>';
    msgs.appendChild(typing); scroll();
    try {
      const res = await fetch('/api/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId, ai: engine === 'genai' || aiBox.checked, history, state }),
      });
      const data = await res.json().catch(() => ({}));
      typing.remove();
      if (!res.ok) { addError(data.error || 'Something went wrong.', data.hint); setChips(['Start the Fit Check', 'Talk to a person']); }
      else {
        addBot(data); setChips(data.suggestions);
        if (data.state && typeof data.state === 'object') state = data.state;
        if (data.engine) setEngine(data.engine);
        if (data.answeredBy === 'ai-from-checked-sources') setOnline(true);
        if (!silent) history.push({ role: 'user', content: text });
        history.push({ role: 'assistant', content: String(data.answer || '').slice(0, 600) });
        history = history.slice(-8);
      }
    } catch {
      typing.remove();
      addError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      busy = false; send.disabled = !input.value.trim();
    }
  }

  function start() {
    if (started) return; started = true;
    sendMessage('hi', { silent: true }); // the welcome step introduces Fit Check
  }

  function open() {
    panel.classList.add('open'); panel.setAttribute('aria-hidden', 'false'); launch.classList.add('hide');
    start(); checkHealth();
    setTimeout(() => input.focus({ preventScroll: true }), 300);
  }
  function close() { panel.classList.remove('open'); panel.setAttribute('aria-hidden', 'true'); launch.classList.remove('hide'); }
  function ask(text) {
    open();
    if (!started) { started = true; sendMessage(text); return; }
    const go = () => (busy ? setTimeout(go, 150) : sendMessage(text));
    go();
  }

  let healthAt = 0;
  async function checkHealth() {
    if (Date.now() - healthAt < 60000) return; healthAt = Date.now();
    try {
      const h = await (await fetch('/api/health')).json();
      if (h?.engine) setEngine(h.engine);
      setOnline(!!h?.llm?.online);
    } catch { /* ignore */ }
  }

  function setOnline(on) {
    $('fcDot').classList.toggle('on', on);
    $('fcStatus').textContent = on ? 'AI online · student prototype, not Tesla' : 'AI offline: team answers · student prototype, not Tesla';
  }

  function setEngine(e) {
    engine = e === 'dialogflow' ? 'dialogflow' : 'genai';
    $('fcSwitch').hidden = engine === 'genai';
    setModeText();
  }

  launch.addEventListener('click', open);
  $('fcClose').addEventListener('click', close);
  $('fcReset').addEventListener('click', () => {
    sessionId = newId(); store.set('fc-session', sessionId);
    msgs.innerHTML = ''; setChips([]); history = []; state = null; started = false; start();
  });
  input.addEventListener('input', () => {
    send.disabled = busy || !input.value.trim();
    input.style.height = 'auto'; input.style.height = Math.min(input.scrollHeight, 110) + 'px';
  });
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const t = input.value.trim(); if (!t || busy) return;
    input.value = ''; input.style.height = 'auto'; sendMessage(t);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && panel.classList.contains('open')) close(); });

  window.FitCheckChat = { open, close, ask };
  if (new URLSearchParams(location.search).get('chat') === 'open') open();
})();
