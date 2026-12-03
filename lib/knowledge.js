// The fixed library of checked sources. The AI may only write from these.
// Every excerpt was checked by the team against the linked page (dates in the text).
// To add a fact: add a source here (or in agent/fitcheck-agent.mjs), with a short
// excerpt that states the fact and its date. The AI never browses the web.

import { SOURCES } from '../agent/fitcheck-agent.mjs';

const EXTRA = {
  model3: {
    title: 'Tesla Model 3 Standard and 2026 pricing - Motor1',
    url: 'https://www.motor1.com/news/775005/tesla-model-3-standard/',
    excerpt: 'Model 3 prices including the $1,390 destination fee and $250 order fee: Standard Rear-Wheel Drive $38,630 (321 miles of range, 0-60 mph in 5.8 seconds), Premium Rear-Wheel Drive $44,130, Premium All-Wheel Drive $49,130, Performance $56,630. Full Self-Driving (Supervised) can be ordered for $8,000.',
    tags: 'model 3 sedan price trim standard premium performance fsd self driving cost',
  },
  model3Specs: {
    title: '2026 Tesla Model 3 trims - Kelley Blue Book',
    url: 'https://www.kbb.com/tesla/model_3/2026/',
    excerpt: '2026 Model 3 trims: Premium Rear-Wheel Drive 363 miles of range and 0-60 mph in 4.9 seconds; Premium All-Wheel Drive 346 miles and 4.2 seconds; Performance 309 miles and 2.9 seconds.',
    tags: 'model 3 range acceleration fast quick 0-60 premium performance awd',
  },
};

// Extra search words for sources defined in the Dialogflow agent file.
const TAGS = {
  dot: 'charging level 1 level 2 fast charger speed outlet 240 volt miles per hour',
  feg: 'home charger install installation cost public charging price wall connector',
  afdcHome: 'home charging overnight cost per mile electricity',
  aaa: 'winter cold weather range loss heat temperature',
  taxCredit: 'tax credit federal incentive rebate 7500 expired',
  chargerCredit: 'tax credit home charger incentive expired',
  prices: 'price cost model 3 model y standard premium cheap cheapest',
  pricesWithFees: 'price fees destination standard cut features cheapest',
  range: 'range miles epa standard premium battery how far',
  standardCuts: 'standard trim features autosteer missing differences premium',
  warranty: 'battery warranty drive unit years miles degradation life',
  usedWarranty: 'used warranty pre-owned',
  maintenance: 'maintenance service tires brake filter repair',
  demoDrive: 'test drive demo drive age book appointment',
  insurance: 'insurance discount student good driver',
  insuranceTesla: 'insurance cost expensive',
  usedM3: 'used model 3 price second hand pre-owned',
  usedMY: 'used model y price second hand pre-owned',
  loanRates: 'loan finance financing apr interest rate lease payment monthly credit',
  insuranceAvg: 'insurance monthly premium full coverage cost',
  insuranceCom: 'insurance monthly cost average',
  electricity: 'electricity price kwh home charging cost',
  gas: 'gas gasoline price fuel compare',
  superchargerPrice: 'supercharger supercharging price cost kwh member road trip fast charging',
  efficiency: 'efficiency kwh per 100 miles energy use',
  cybertruck: 'cybertruck truck pickup price cyberbeast',
  cybertruckSpecs: 'cybertruck truck pickup range miles',
  cybertruckEnd: 'cybertruck truck pickup discontinued ending production deposit refund cybercab robotaxi',
  modelSX: 'model s model x plaid luxury sedan suv discontinued seven seats price range',
  modelY: 'model y suv crossover price range trim premium performance awd six seats model y l acceleration',
};

const LIBRARY = [
  ...Object.entries(SOURCES).map(([key, s]) => ({ key, ...s, tags: TAGS[key] || '' })),
  ...Object.entries(EXTRA).map(([key, s]) => ({ key, ...s })),
];

const STOP = new Set(('a an the i im me my is are am do does did to of for on in at it its this that what whats how can could would should will be with and ' +
  'or you your about tell please there any some much get got want need know if than then so just really like vs versus tesla car cars ev electric best good great top new now one ones thing things make go').split(' '));

const stem = (t) => (t.length > 4 ? t.replace(/(ing|ers|er|es|s)$/, '') : t);
export const tokenize = (s) => String(s).toLowerCase().replace(/[’']/g, '').replace(/model\s+([3syx])\b/g, 'model$1')
  .replace(/[^a-z0-9$. ]+/g, ' ').split(/\s+/).map((t) => t.replace(/^\.+|\.+$/g, '')).filter((t) => t && !STOP.has(t)).map(stem);

const DOCS = LIBRARY.map((s) => ({
  s,
  words: new Set(tokenize(`${s.title} ${s.tags} ${s.excerpt}`)),
  focus: new Set(tokenize(`${s.title} ${s.tags}`)), // what the source is mainly about
}));
const DF = new Map();
for (const d of DOCS) for (const w of d.words) DF.set(w, (DF.get(w) || 0) + 1);
// Car names matter most: a question about the Cybertruck should get Cybertruck sources.
const NAMES = new Set(['model3', 'modely', 'models', 'modelx', 'cybertruck', 'cyberbeast', 'plaid']);
const idf = (w) => Math.log(1 + DOCS.length / (DF.get(w) || DOCS.length)) * (NAMES.has(w) ? 2 : 1);

export function allSources() {
  return LIBRARY;
}

// Rank the library for a question. Returns [{source, score}] best first.
export function searchSources(query, limit = 4) {
  const q = [...new Set(tokenize(query))];
  if (!q.length) return [];
  return DOCS.map((d) => ({ source: d.s, score: q.reduce((sum, w) => sum + (d.words.has(w) ? idf(w) * (d.focus.has(w) ? 1.5 : 1) : 0), 0) }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

// Sources for one answer: the intent's own sources first, then the best matches
// for the question. Returns numbered sources ready for the prompt and the UI.
export function sourcesFor({ intentSources = [], question = '', max = 5, minScore = 2 }) {
  const out = [];
  const seen = new Set();
  const add = (s) => {
    const k = s.url || s.title;
    if (!k || seen.has(k) || out.length >= max) return;
    seen.add(k);
    out.push({ id: out.length + 1, title: s.title, url: s.url || null, excerpt: s.excerpt || '' });
  };
  intentSources.forEach(add);
  const hits = searchSources(question, max);
  hits.filter((h) => h.score >= minScore).forEach((h) => add(h.source));
  return { sources: out, topScore: hits[0]?.score || 0 };
}
