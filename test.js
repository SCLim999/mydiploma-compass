// Engine self-check: node test.js
const assert = require('node:assert');
const E = require('./public/engine.js');

const ACTIVE = E.QUESTIONS.filter((q) => !q.retired);
assert.deepStrictEqual(E.QUESTIONS.filter((q) => q.retired).map((q) => q.id), ['Q5', 'Q20'], 'only the coding-knowledge items are retired');
assert.strictEqual(ACTIVE.length + E.INTEREST.length + E.PAIRS.length + E.READINESS.length, 69, '69 assessment items asked');
// Pairs: two areas each; Quick's first four show every area once, all eight show every area twice, never against itself.
for (const p of E.PAIRS) assert.ok(p.d.length === 2 && p.d[0] !== p.d[1], p.id);
const seen = (ps) => E.DISCIPLINES.map((d) => ps.filter((p) => p.d.includes(d.id)).length);
assert.ok(seen(E.PAIRS.slice(0, 4)).every((n) => n === 1), 'quick pairs cover each area once');
assert.ok(seen(E.PAIRS).every((n) => n === 2), 'all pairs cover each area twice');
const count = (d) => ACTIVE.filter((q) => q.dim === d).length;
assert.deepStrictEqual(E.DIMS.map((d) => count(d.id)), [9, 9, 8, 7, 5, 5]);
// Every skill has an easy, a medium and a hard question.
for (const d of E.DIMS) assert.deepStrictEqual([...new Set(ACTIVE.filter((q) => q.dim === d.id).map((q) => q.level))].sort(), [1, 2, 3], d.id + ' has all three levels');
for (const d of E.DISCIPLINES) assert.strictEqual(Object.values(d.w).reduce((a, b) => a + b, 0), 100, d.id + ' weights total 100');
for (const q of E.QUESTIONS) {
  assert.ok(q.answer >= 0 && q.answer < q.options.length, q.id + ' answer in range');
  assert.strictEqual(new Set(q.options).size, q.options.length, q.id + ' options unique');
}

// Quick mode: 27 items, 3 per skill across more than one difficulty level, every discipline has an interest item.
for (let i = 0; i < 50; i++) {
  const p = E.pick('quick');
  const items = Object.values(p).flat();
  assert.strictEqual(items.length, 30);
  assert.strictEqual(new Set(items.map((x) => x.id)).size, 30, 'no repeats');
  assert.strictEqual(items.filter((x) => x.kind === 'pair').length, 4, 'quick asks 4 pairs');
  for (const d of E.DIMS) {
    const mine = items.filter((x) => x.dim === d.id);
    assert.strictEqual(mine.length, 3, d.id + ' has 3 questions');
    assert.deepStrictEqual(mine.map((x) => x.level).sort(), [1, 2, 3], d.id + ' gets one easy, one medium, one hard');
    assert.ok(mine.every((x) => !x.retired), 'retired items are never asked');
  }
  const ids = new Set(items.map((x) => x.id));
  for (const d of E.DISCIPLINES) assert.ok(d.interest.some((id) => ids.has(id)), d.id + ' interest covered');
}
assert.strictEqual(Object.values(E.pick('full')).flat().length, 69);

// Perfect answers and max ratings give 100 everywhere.
const perfect = {};
for (const q of ACTIVE) perfect[q.id] = q.answer;
for (const q of [...E.INTEREST, ...E.READINESS]) perfect[q.id] = 5;
for (const p of E.PAIRS) perfect[p.id] = 0;
const top = E.score(perfect);
assert.ok(Object.values(top.aptitude).every((v) => v === 100));
assert.deepStrictEqual(top.aptCount, Object.fromEntries(E.DIMS.map((d) => [d.id, ACTIVE.filter((q) => q.dim === d.id).length])), 'aptCount counts answered questions per skill');
assert.strictEqual(top.overall, 100);
assert.ok(top.aptitude && Object.values(top.aptitude).every((v) => v === 100));
// Rating everything 5 no longer ties every area: the pairs separate them (D1 wins both its pairs, D8 loses both).
assert.strictEqual(top.interest.D1, 100);
assert.strictEqual(top.interest.D8, 70); // 100 × 0.7 + 0 × 0.3
// Without pair answers interest is ratings only, as in the spec.
const noPairs = { ...perfect }; for (const p of E.PAIRS) delete noPairs[p.id];
assert.ok(Object.values(E.score(noPairs).interest).every((v) => v === 100));
assert.ok(E.score(noPairs).matches.every((m) => m.score === 100 && m.band === 'Strong area to explore'));
// blend() with the live mix gives the same match scores as score().
{ const m = E.blend(top.aptitude, top.interest, top.readiness); for (const x of top.matches) assert.strictEqual(Math.round(m[x.id] * 10) / 10, x.score); }
assert.strictEqual(E.score({ P1: 2, P2: -1 }).answered, 0, 'pair values outside 0..1 are ignored');

// Hand-checked case: only Computing interest rated high, everything else wrong/low.
const a = { Q21: 0, Q22: 1, Q16: 0, I01: 5, I02: 5, I03: 1, L01: 3 };
const r = E.score(a);
assert.strictEqual(r.aptitude.computational, 100);
assert.strictEqual(r.aptitude.logical, 0);
assert.strictEqual(r.aptitude.numerical, null);
// Computing: A_d = (0*25 + 100*25)/50 = 50; I_d = 100; R = 60 → (30 + 30 + 6)/1.0 = 66
assert.strictEqual(r.matches.find((m) => m.id === 'D1').score, 66);
assert.strictEqual(r.top3[0].id, 'D1');

// Scenario items: credit per option, best option = answer with credit 1, and partial credit is scored.
const scen = E.QUESTIONS.filter((q) => q.credit);
assert.strictEqual(scen.length, 10);
for (const q of scen) {
  assert.strictEqual(q.credit.length, q.options.length, q.id + ' credit per option');
  assert.strictEqual(q.credit[q.answer], 1, q.id + ' answer has full credit');
  assert.ok(q.credit.every((c) => c >= 0 && c <= 1));
}
// Q13 (level 1) best + Q14 (level 2) half credit → (1×1 + 0.5×2) / 3 = 66.7
const q14half = E.BY_ID.Q14.credit.indexOf(0.5);
const pc = E.score({ Q13: E.BY_ID.Q13.answer, Q14: q14half });
assert.strictEqual(pc.aptitude.analytical, 66.7);
assert.strictEqual(pc.correct.Q14, 0.5);

// Reports saved before Q5/Q20 were retired still score them.
assert.strictEqual(E.score({ Q5: 1, Q20: 1 }).aptitude.computational, 100);
// Rushed answers: puzzles answered in under 3 seconds are counted; ratings and missing times are not.
assert.strictEqual(E.score({ Q1: 2, Q3: 2, Q15: 1, I01: 5 }, { Q1: 900, Q3: 2999, Q15: 3000, I01: 100 }).rushed, 2);
assert.strictEqual(E.score({ Q1: 2 }).rushed, 0);
// Tampered input is ignored.
assert.strictEqual(E.score({ Q1: 99, I01: 7, X9: 1, Q2: '0', L01: 2.5 }).answered, 0);
// Entry eligibility from expected SPM grades.
{
  assert.strictEqual(E.eligible('D1', { bm: 'A' }), null, 'needs all four core grades');
  const good = { bm: 'B', eng: 'C', math: 'B', sci: 'C', other: 0 };
  assert.ok(E.DISCIPLINES.every((d) => E.eligible(d.id, good).ok), 'four credits qualify for every diploma');
  const weakMath = { ...good, math: 'D' };
  assert.deepStrictEqual(E.eligible('D1', weakMath).missing, [{ kind: 'credit', s: 'math' }]);
  assert.ok(E.eligible('D4', weakMath).ok, 'business needs no maths credit');
  assert.deepStrictEqual(E.eligible('D4', { bm: 'G', eng: 'D', math: 'D', sci: 'D', other: 1 }).missing.map((m) => m.kind), ['credits', 'pass']);
}
console.log('engine ok');

// Translations: every UI key, question, option list and label exists in BM and Chinese.
const I = require('./public/i18n.js');
for (const lang of ['ms', 'zh']) {
  const C = I.CONTENT[lang], U = I.UI[lang];
  for (const k of Object.keys(I.UI.en)) assert.ok(k in U, `${lang} UI ${k}`);
  assert.strictEqual(U.levels.length, I.UI.en.levels.length, `${lang} levels`);
  for (const q of E.ALL) {
    const x = C.q[q.id];
    assert.ok(x && x.t, `${lang} ${q.id} text`);
    if (!q.options) continue;
    if (q.blocks) { assert.strictEqual((x.b || []).length, q.blocks.length, `${lang} ${q.id} blocks`); continue; }
    // Options with words must be translated; pure numbers, RM amounts and single letters may stay.
    const needs = q.options.some((o) => /[a-z]{2,}/i.test(o.replace(/^RM\d+$/, '')));
    if (needs || x.o) assert.strictEqual((x.o || []).length, q.options.length, `${lang} ${q.id} options`);
  }
  for (const d of E.DISCIPLINES) assert.strictEqual(C.disc[d.id].length, 3, `${lang} ${d.id}`);
  for (const d of E.DIMS) { assert.strictEqual(C.dim[d.id].length, 2); assert.ok(C.sug[d.id], `${lang} sug ${d.id}`); }
  for (const s of E.STAGES) assert.strictEqual(C.stage[s.id].length, 2);
  for (const p of ['Explorer', 'Analytical Thinker', 'Technical Creator', 'Creative Innovator', 'Business Strategist', 'Scientific Explorer']) assert.strictEqual(C.profile[p].length, 3, `${lang} ${p}`);
  for (const b of ['Strong area to explore', 'Good area to explore', 'Possible area of interest', 'Less evident match']) assert.ok(C.band[b]);
  for (const k of ['strong-strong', 'strong-developing', 'developing-strong', 'developing-developing']) assert.ok(C.quad[k]);
  assert.strictEqual(C.scale.length, 5); assert.strictEqual(C.agree.length, 5);
}
// Every profile and band the engine can produce has a translation key.
const res = E.score(perfect);
for (const p of res.profiles) assert.ok(I.CONTENT.ms.profile[p.name]);
console.log('translations ok');

// Robot puzzle: only Move → Turn → Pick up reaches the star, and the stored answer index matches it.
const V = require('./public/visuals.js');
const wins = E.PERMS.filter((p) => V.runRobot(p.map((i) => V.BLOCKS[i])).at(-1).has);
assert.deepStrictEqual(wins, [[0, 1, 2]]);
assert.strictEqual(E.BY_ID.Q37.answer, 0);
for (let i = 0; i < 30; i++) { const q37 = Object.values(E.pick('full')).flat().find((x) => x.id === 'Q37'); assert.notDeepStrictEqual(q37.blockOrder, [0, 1, 2]); }
// Every visual is keyed to a real question and option.
for (const id of Object.keys(V.STEM)) assert.ok(E.BY_ID[id], 'stem ' + id);
for (const [id, opts] of Object.entries(V.OPT)) assert.strictEqual(opts.length, E.BY_ID[id].options.length, 'option pictures ' + id);
const PIX = require('./public/pixel.js');
for (const [n, rows] of Object.entries(PIX.SPRITES)) assert(rows.length === 12 && rows.every((r) => r.length === 12), 'sprite ' + n + ' is not 12x12');
for (const n of [...Object.values(PIX.STAGE), ...Object.values(PIX.DISC)]) assert(PIX.SPRITES[n], 'missing sprite ' + n);
console.log('visuals ok');

// Themes: every wording override must name a real UI key, in every language
const THEME = require('./public/theme.js');
const UI = require('./public/i18n.js').UI;
for (const [id, langs] of Object.entries(THEME.WORDS)) for (const [lang, words] of Object.entries(langs)) for (const key of Object.keys(words)) assert.ok(key in UI.en, `theme ${id} ${lang}: unknown key ${key}`);
for (const id of ['journal', 'islands']) { THEME.set(id); assert.strictEqual(THEME.word('zh', 'passport'), '未来护照'); }
console.log('themes ok');
