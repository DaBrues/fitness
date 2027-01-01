// Aufruf: node --test tests/
const test = require('node:test');
const assert = require('node:assert');
global.window = global;
require('../data.js');
const EX = require('../exercises.js');
const L = require('../logic.js');
const D = global.DATA;

const setup = change => { const S = L.fresh(); if (change) change(S); return { S, ex: L.allExercises(S, D, EX) }; };
const planOf = (S, ex, n, mode) => { const p = L.planFor(S, D, ex, n); if (mode) p.mode = mode; return L.snapshot(S, D, ex, p); };
const rate = (plan, status, feel) => Object.fromEntries(plan.items.map(it => [it.id, { status, feel }]));

test('Gleiche Eingaben ergeben den gleichen Plan', () => {
  const { S, ex } = setup();
  for (let n = 0; n < 40; n++) assert.deepStrictEqual(L.planFor(S, D, ex, n), L.planFor(S, D, ex, n));
});

test('Jeder der fünf Modi hat im normalen Ablauf einen startbaren Plan', () => {
  const { S, ex } = setup();
  D.modeOrder.forEach((mode, n) => {
    const p = planOf(S, ex, n);
    assert.strictEqual(p.mode, mode);
    assert.strictEqual(p.items.length, 8);
    assert.strictEqual(L.planProblem(D, p), '');
    assert.ok(L.mainSeconds(p.mode, p.params, 8) > 0);
  });
});

test('Standardzirkel dauert im Hauptteil 950 Sekunden', () => {
  const { S, ex } = setup();
  const p = planOf(S, ex, 0, 'zirkel');
  assert.strictEqual(L.phases(p).reduce((s, x) => s + x.sec, 0), 950);
  assert.strictEqual(L.mainSeconds('zirkel', p.params, 8), 950);
});

test('Leerer Plan: kein Start, in keinem Modus', () => {
  const { S, ex } = setup(s => EX.forEach(e => s.off[e.id] = true));
  D.modeOrder.forEach(mode => assert.notStrictEqual(L.planProblem(D, planOf(S, ex, 0, mode)), ''));
});

test('Tabata und AMRAP melden einen fehlenden zweiten Block', () => {
  const { S, ex } = setup(s => EX.filter(e => e.id !== 'kniebeuge').forEach(e => s.off[e.id] = true));
  assert.match(L.planProblem(D, planOf(S, ex, 0, 'tabata')), /Tabatas/);
  assert.match(L.planProblem(D, planOf(S, ex, 0, 'amrap')), /AMRAP/);
  assert.strictEqual(L.planProblem(D, planOf(S, ex, 0, 'zirkel')), '');
});

test('Alle Modi aus: kein Rückfall auf Zirkel', () => {
  const { S, ex } = setup(s => D.modeOrder.forEach(k => s.modeOff[k] = true));
  const p = L.planFor(S, D, ex, 0);
  assert.strictEqual(p.mode, null);
  assert.match(L.planProblem(D, p), /Trainingsmodus/);
});

test('Komplett übersprungener Zirkel ändert weder Stufen noch Ziele', () => {
  const { S, ex } = setup(s => s.prog.kniebeuge = 2);
  const p = planOf(S, ex, 0, 'zirkel');
  const log = Object.fromEntries(L.phases(p).map((ph, k) => [k, ph]).filter(([, ph]) => ph.type === 'work').map(([k, ph]) => [k, { i: ph.i, r: 'skip' }]));
  const status = L.statusFromLog(log, 8, p.params.rounds);
  assert.ok(status.every(x => x.status === 'skipped'));
  const out = L.progress(S, D, ex, p, Object.fromEntries(p.items.map((it, i) => [it.id, status[i]])));
  assert.deepStrictEqual(out.levels, S.levels);
  assert.deepStrictEqual(out.prog, S.prog);
});

test('Abgelaufene Zeit allein gilt nicht als geschafft', () => {
  assert.strictEqual(L.statusFromLog({ 1: { i: 0, r: 'ran' }, 2: { i: 0, r: 'ran' } }, 1, 2)[0].status, '');
  assert.strictEqual(L.statusFromLog({ 1: { i: 0, r: 'done' }, 2: { i: 0, r: 'done' } }, 1, 2)[0].status, 'done');
  assert.strictEqual(L.statusFromLog({ 1: { i: 0, r: 'done' }, 2: { i: 0, r: 'skip' } }, 1, 2)[0].status, 'partial');
});

test('Ohne Rückmeldung keine Steigerung, mit „passt“ nach dreimal die nächste Stufe', () => {
  const { S, ex } = setup();
  let p = planOf(S, ex, 0, 'zirkel');
  assert.deepStrictEqual(L.progress(S, D, ex, p, rate(p, 'done', '')).prog, {});
  const id = p.items[0].id, level = p.items[0].level;
  for (let k = 0; k < 3; k++) {
    p = L.snapshot(S, D, ex, { n: 0, mode: 'zirkel', items: [{ id, level: S.levels[id] || level, plus: S.prog[id] || 0 }] });
    Object.assign(S, (({ levels, prog, recent }) => ({ levels, prog, recent }))(L.progress(S, D, ex, p, rate(p, 'done', 'ok'))));
  }
  assert.strictEqual(S.levels[id], level + 1);
  assert.strictEqual(S.recent[id].from, level);
});

test('Knappe Pause im EMOM erhöht das Ziel nicht', () => {
  const { S, ex } = setup();
  const p = planOf(S, ex, 2, 'emom'), id = p.items[0].id;
  const out = L.progress(S, D, ex, p, { [id]: { status: 'done', feel: 'ok', tight: true } });
  assert.strictEqual(out.prog[id], undefined);
});

test('Halteübungen passen in die Minute', () => {
  const t = L.fitDose({ n: 25, side: true, hold: true }, 'emom', {});
  assert.ok(t.n * 2 <= 45 && t.capped);
});

test('Ohne Gerät wird eine machbare Stufe gewählt', () => {
  const { S, ex } = setup(s => s.gear = { band: false, hanteln: false, stuhl: false });
  for (let n = 0; n < 20; n++) L.planFor(S, D, ex, n).items.forEach(it => assert.deepStrictEqual(ex.find(e => e.id === it.id).levels[it.level - 1].gear, []));
});

test('Gerätetabelle passt zu den Übungen', () => {
  for (const id in D.gear) { const e = EX.find(x => x.id === id); assert.ok(e, id); assert.strictEqual(D.gear[id].length, e.levels.length, id); }
});

test('Gestartetes Training behält seine Werte, auch wenn sich der Katalog ändert', () => {
  const { S, ex } = setup();
  const p = planOf(S, ex, 0, 'zirkel'), before = L.copy(p);
  S.modes.zirkel = { work: 60, rounds: 4 };
  S.custom = [];
  assert.deepStrictEqual(p, before);
  assert.strictEqual(L.phases(p).filter(x => x.type === 'work')[0].sec, 40);
});

test('Eingaben für Modi werden begrenzt', () => {
  const { S } = setup(s => s.modes.zirkel = { work: 9999, rest: -3, rounds: 50 });
  assert.deepStrictEqual(L.modeParams(S, D, 'zirkel'), { work: 90, rest: 10, rounds: 4 });
});

test('Sicherungen: alte Fassung wird angenommen, fehlerhafte mit Begründung abgelehnt', () => {
  const ok = { v: 1, history: [{ date: '1.1.2027', mode: 'zirkel', items: [{ id: 'kniebeuge', level: 2 }], easy: [], hard: [] }], custom: [{ id: 'eigen_1', name: 'X', cat: 'Rumpf', labels: ['a'] }], tests: [] };
  assert.deepStrictEqual(L.checkBackup(ok, D, EX), []);
  const badMode = L.copy(ok); badMode.history[0].mode = 'quatsch';
  assert.match(L.checkBackup(badMode, D, EX)[0], /unbekannter Modus „quatsch“/);
  const badLevel = L.copy(ok); badLevel.levels = { kniebeuge: 'x' };
  assert.strictEqual(L.checkBackup(badLevel, D, EX).length, 1);
  assert.strictEqual(L.checkBackup({ v: 1 }, D, EX).length, 1);
  const badTest = L.copy(ok); badTest.tests = [{ date: '1.1.2027', wall: 'lang' }];
  assert.match(L.checkBackup(badTest, D, EX)[0], /keine Zahl/);
});

test('Kalenderwoche beginnt am Montag, auch bei alten Einträgen', () => {
  assert.strictEqual(L.weekKey(L.isoOf({ date: '3.1.2027' })), '2026-12-28');
  assert.strictEqual(L.weekKey(L.isoOf({ date: '4.1.2027' })), '2027-01-04');
});
