// Walks real conversations through the agent definition (same intents/contexts as Dialogflow).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { mockDetectIntent, resetMockSessions } from '../lib/mock-dialogflow.js';
import { INTENTS } from '../agent/fitcheck-agent.mjs';

let n = 0;
const session = () => `t${++n}`;
const say = (s, text) => mockDetectIntent(text, s);

const QUIZ_CHIPS = new Set(['I can plug in at home', 'No plug where I live', 'Yes, a Supercharger is close', 'No Supercharger nearby',
  'Mostly just me', 'Family, friends or gear', 'Used, lower payment', 'New, higher payment']);

// Every data-ask button and ask('...') link on every page of the site.
function siteButtons() {
  const dir = new URL('../public/', import.meta.url);
  const files = [...fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => new URL(f, dir)), new URL('assets/site.js', dir)];
  const out = new Set();
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/data-ask="([^"$]+)"/g)) out.add(m[1]);
    for (const m of text.matchAll(/\bask\('([^']+)'\)/g)) out.add(m[1]);
  }
  for (const name of ['Model 3', 'Model Y', 'Cybertruck', 'Model S', 'Model X']) out.add(`Tell me about the ${name}`); // compare page
  return out;
}

test('every button on the site and in the bot lands on a real intent from a fresh chat', () => {
  const chips = new Set([...siteButtons(), ...INTENTS.flatMap((i) => i.suggestions)]);
  assert.ok(chips.size > 30);
  for (const chip of chips) {
    if (QUIZ_CHIPS.has(chip)) continue;
    const r = say(session(), chip);
    assert.equal(r.isFallback, false, `"${chip}" fell back`);
  }
});

test('the chat opens with the three buttons from the concept', () => {
  const r = say(session(), 'hi');
  assert.deepEqual(r.payload.suggestions, ['Start the Fit Check', 'Learn the EV basics first', 'Talk to a person']);
  assert.match(r.text, /student prototype \(not Tesla\)/);
});

const PATHS = [
  // [answers..., expected intent, verdict, model words]
  [['I can plug in at home', 'Mostly just me', 'Used, lower payment'], 'quiz.result.home.m3-used', 'GOOD FIT\n', 'Model 3, used'],
  [['I can plug in at home', 'Mostly just me', 'New, higher payment'], 'quiz.result.home.m3-new', 'GOOD FIT\n', 'Model 3 Standard, new'],
  [['I can plug in at home', 'Family, friends or gear', 'Used, lower payment'], 'quiz.result.home.my-used', 'GOOD FIT\n', 'Model Y, used'],
  [['I can plug in at home', 'Family, friends or gear', 'New, higher payment'], 'quiz.result.home.my-new', 'GOOD FIT\n', 'Model Y Standard, new'],
  [['No plug where I live', 'Yes, a Supercharger is close', 'Mostly just me', 'Used, lower payment'], 'quiz.result.fast.m3-used', 'GOOD FIT IF', 'Model 3, used'],
  [['No plug where I live', 'Yes, a Supercharger is close', 'Mostly just me', 'New, higher payment'], 'quiz.result.fast.m3-new', 'GOOD FIT IF', 'Model 3 Standard, new'],
  [['No plug where I live', 'Yes, a Supercharger is close', 'Family, friends or gear', 'Used, lower payment'], 'quiz.result.fast.my-used', 'GOOD FIT IF', 'Model Y, used'],
  [['No plug where I live', 'Yes, a Supercharger is close', 'Family, friends or gear', 'New, higher payment'], 'quiz.result.fast.my-new', 'GOOD FIT IF', 'Model Y Standard, new'],
  [['No plug where I live', 'No Supercharger nearby'], 'quiz.result.not_yet', 'NOT YET', 'What would change the answer'],
];

for (const [answers, expected, verdict, words] of PATHS) {
  test(`Fit Check path -> ${expected}`, () => {
    const s = session();
    assert.equal(say(s, 'Start the Fit Check').intent, 'quiz.start');
    let r;
    for (const a of answers) r = say(s, a);
    assert.equal(r.intent, expected);
    assert.ok(r.text.includes(verdict), `missing verdict ${verdict}`);
    assert.ok(r.text.includes(words), `missing ${words}`);
    if (verdict !== 'NOT YET') assert.match(r.text, /a month, all in/);
  });
}

test('never more than four questions', () => {
  const s = session();
  const start = say(s, 'Start the Fit Check');
  let asked = 1;
  let r = say(s, 'B');
  if (/\?/.test(r.text)) asked++;
  r = say(s, 'A');
  if (/\?/.test(r.text)) asked++;
  r = say(s, 'B');
  if (/\?/.test(r.text)) asked++;
  r = say(s, 'B');
  assert.match(r.intent, /^quiz\.result\./);
  assert.ok(asked <= 4 && start.intent === 'quiz.start');
});

test('the Fit Check works with typed letters and natural answers', () => {
  const s = session();
  say(s, 'will a Tesla fit my life');
  assert.equal(say(s, 'I park on the street').intent, 'quiz.q1.none');
  assert.equal(say(s, 'yes').intent, 'quiz.q1b.yes');
  assert.equal(say(s, 'kids').intent, 'quiz.q2.fast.my');
  assert.equal(say(s, 'a').intent, 'quiz.result.fast.my-used');
});

test('nonsense mid-quiz re-asks the same question and keeps your place', () => {
  const s = session();
  say(s, 'Start the Fit Check');
  say(s, 'garage');
  const r = say(s, 'purple elephant');
  assert.equal(r.intent, 'quiz.q2.home.fallback');
  assert.match(r.text, /Who usually rides with you/);
  assert.equal(say(s, 'just me').intent, 'quiz.q2.home.m3');
});

test('a side question mid-quiz does not lose your place', () => {
  const s = session();
  say(s, 'Start the Fit Check');
  say(s, 'garage');
  assert.equal(say(s, 'what is a kWh').intent, 'glossary.kwh');
  assert.equal(say(s, 'family').intent, 'quiz.q2.home.my');
});

test('a quiz answer outside the quiz falls back', () => {
  assert.equal(say(session(), 'B').intent, 'Default Fallback Intent');
});

test('common free-text questions match the right intent', () => {
  const cases = {
    'is there a tax credit for EVs?': 'cost.tax_credit',
    'how old do I have to be to test drive': 'testdrive.book',
    'what happens to range in the cold': 'range.winter',
    'can I charge at work': 'charging.away_from_home',
    'I live in an apartment': 'charging.no_home',
    'I have no credit': 'financing.no_credit',
    'Model 3 or Model Y': 'models.compare',
    'what should I check on a used Tesla': 'used.checklist',
    'how much per month': 'cost.monthly',
    'what does APR mean': 'glossary.apr',
    'is FSD included': 'fsd.autopilot',
    'what is the weather on mars': 'Default Fallback Intent',
  };
  for (const [q, intent] of Object.entries(cases)) assert.equal(say(session(), q).intent, intent, q);
});

test('every quiz reply is protected from AI polish', () => {
  for (const i of INTENTS.filter((x) => x.name.startsWith('quiz.'))) assert.equal(i.polish, false, i.name);
  resetMockSessions();
});

test('the Fit Check keeps its place when the browser carries the state (serverless-safe)', () => {
  let state = {};
  const step = (text) => { const r = mockDetectIntent(text, `fresh-${Math.random()}`, state); state = r.contexts; return r; };
  step('Start the Fit Check');
  step('I can plug in at home');
  step('Family, friends or gear');
  const r = step('New, higher payment');
  assert.equal(r.intent, 'quiz.result.home.my-new');
});
