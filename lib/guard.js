// Code-level guardrails on the AI-written answer. The AI may only write from the
// checked sources; this proves it did. If any check fails, the site shows the
// team's rule-based answer instead.

const NUM_RE = /\$?\d[\d,]*(?:\.\d+)?\s?%?/g;
const URL_RE = /https?:\/\/[^\s)\]]+|www\.[^\s)\]]+/gi;
const CITE_RE = /\[(\d+)\]/g;

const normNum = (n) => n.replace(/[$,%\s]/g, '').replace(/\.0+$/, '').replace(/^0+(?=\d)/, '');

function numbersIn(text) {
  return (String(text).replace(CITE_RE, ' ').replace(/\b0-60\b/gi, ' ').match(NUM_RE) || []).map(normNum).filter(Boolean);
}

const wordCount = (t) => String(t).replace(CITE_RE, '').trim().split(/\s+/).filter(Boolean).length;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function checkAnswer({ answer, ruleText = '', userMessage = '', sources = [], guard, requireCitations = true }) {
  const reasons = [];
  const text = String(answer || '').trim();
  if (!text) return { ok: false, reasons: ['the AI returned an empty answer'] };

  const allowedText = [ruleText, userMessage, ...sources.flatMap((s) => [s.title, s.excerpt])].join('\n');
  const allowedLower = allowedText.toLowerCase();

  // 1. Every number must appear in a checked source, the team answer or the question
  const allowedNums = new Set(numbersIn(allowedText));
  const newNums = [...new Set(numbersIn(text))].filter((n) => !allowedNums.has(n));
  if (newNums.length) reasons.push(`numbers not in the checked sources: ${newNums.join(', ')}`);

  // 2. No links at all (sources are shown by the site, not the AI)
  if (URL_RE.test(text)) reasons.push('added a link');

  // 3. Citations must point at real sources, and a sourced answer must cite something
  const cites = [...text.matchAll(CITE_RE)].map((m) => Number(m[1]));
  const bad = cites.filter((n) => n < 1 || n > sources.length);
  if (bad.length) reasons.push(`cited sources that don't exist: ${[...new Set(bad)].join(', ')}`);
  if (requireCitations && sources.length && !cites.length && !/fit check|advisor|don.t (have|know)|not sure|can.t answer/i.test(text)) {
    reasons.push('no citations');
  }

  // 4. Car, feature and money terms only if a source or the team answer used them
  const newTerms = guard.watchTerms.filter((term) => {
    const re = new RegExp(`\\b${esc(term)}(?:e?s)?\\b`, 'i');
    return re.test(text) && !allowedLower.includes(term.toLowerCase());
  });
  if (newTerms.length) reasons.push(`mentioned things the sources don't: ${newTerms.join(', ')}`);

  // 5. Never pretend to be Tesla
  if (/\b(I am|I'm|we are|we're)\s+(from\s+)?Tesla\b/i.test(text)) reasons.push('claimed to be Tesla');

  // 6. Length
  if (wordCount(text) > guard.maxWords) reasons.push(`too long (${wordCount(text)} words)`);

  return { ok: reasons.length === 0, reasons };
}

// Every citation number in the answer, so the site can show only the sources used.
export function citedIds(answer) {
  return [...new Set([...String(answer).matchAll(CITE_RE)].map((m) => Number(m[1])))];
}
