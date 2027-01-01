// Planung, Vorgaben, Steigerung und Prüfung von Sicherungen. Ohne Oberfläche, damit alles testbar ist (tests/).
(function (root) {
const GEAR = { hanteln: 'Hanteln', band: 'Band', stuhl: 'Stuhl oder Sofa', hoop: 'Hula-Hoop' };
const VERSION = 1;
const copy = o => JSON.parse(JSON.stringify(o));

const fresh = () => ({ v: VERSION, history: [], levels: {}, off: {}, edits: {}, custom: [], modes: {}, modeOff: {}, tests: [], prog: {}, recent: {}, gear: {}, focus: null, testSkip: -1, current: null,
  settings: { sound: true, bands: '', clientId: '', playlist: '', warmPlaylist: '' } });

// ---------- Datum ----------
const isoDay = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const isoFromGerman = s => { const m = String(s).match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/); return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''; };
const isoOf = entry => entry.iso || isoFromGerman(entry.date);
// Montag der Kalenderwoche
function weekKey(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  d.setDate(d.getDate() - (d.getDay() + 6) % 7);
  return isoDay(d);
}

// Ältere Speicherstände auf die heutige Form bringen
function migrate(raw) {
  const S = Object.assign(fresh(), raw);
  S.settings = Object.assign(fresh().settings, raw && raw.settings);
  return S;
}

// ---------- Übungen ----------
const parseDose = (raw, hold) => {
  const t = String(raw || (hold ? '30s' : '12'));
  return { n: parseInt(t, 10), side: /x2$/.test(t), hold: /s(x2)?$/.test(t) };
};
function allExercises(S, D, builtins) {
  const built = builtins.map(e => {
    const ed = S.edits[e.id] || {}, t = D.targets[e.id] || [], g = D.gear[e.id] || [];
    return { id: e.id, cat: e.cat, name: ed.name || e.name, text: ed.text || e.text,
      levels: e.levels.map((l, i) => Object.assign({ label: (ed.labels && ed.labels[i]) || l.label, anim: l.anim, gear: g[i] || [] }, parseDose(t[i] || t[t.length - 1]))) };
  });
  return built.concat(S.custom.map(c => ({ id: c.id, cat: c.cat, name: c.name, text: c.text, custom: true,
    levels: (c.levels || (c.labels || []).map(label => ({ label }))).map(l => ({ label: l.label, anim: null, gear: l.gear || [], n: l.n || (c.hold ? 30 : 12), side: !!l.side, hold: l.hold != null ? !!l.hold : !!c.hold })) })));
}
const levelOf = (S, D, ex) => Math.min(Math.max(S.levels[ex.id] || D.start[ex.id] || 1, 1), ex.levels.length);
const hasGear = (S, level) => level.gear.every(g => S.gear[g] !== false);
// Gewünschte Stufe, sonst die nächstniedrigere, sonst die nächsthöhere machbare; 0 = nicht machbar
function usableLevel(S, ex, want) {
  for (let i = want; i >= 1; i--) if (hasGear(S, ex.levels[i - 1])) return i;
  for (let i = want + 1; i <= ex.levels.length; i++) if (hasGear(S, ex.levels[i - 1])) return i;
  return 0;
}

// ---------- Vorgaben ----------
function dose(D, level, plus) {
  const p = D.progression, step = level.hold ? p.seconds : level.side || level.n <= 8 ? p.repsSmall : p.reps;
  return { n: level.n + (plus || 0) * step, base: level.n, side: level.side, hold: level.hold };
}
// Halteübungen müssen in die Zeit passen: Zirkel = Belastungszeit, EMOM = Minute mit mindestens 15 s Pause
function fitDose(t, mode, params) {
  if (!t.hold) return t;
  let max = mode === 'zirkel' ? params.work : mode === 'emom' ? 45 : Infinity;
  if (t.side) max = max / 2;
  return t.n > max ? Object.assign({}, t, { n: Math.max(5, Math.floor(max / 5) * 5), capped: true }) : t;
}
const targetText = t => (t.hold ? t.n + ' s halten' : t.n + ' Wdh.') + (t.side ? ' je Seite' : '');
function diceTarget(base, die) {
  if (base.hold) return Object.assign({}, base, { n: Math.round(base.n * (0.7 + die * 0.1) / 5) * 5 });
  return Object.assign({}, base, { n: base.base >= 12 && !base.side ? die * 2 + 10 + base.n - base.base : Math.max(2, Math.round(base.n * (0.7 + die * 0.1))) });
}
const diceRange = t => { const a = diceTarget(t, 1).n, b = diceTarget(t, 6).n; return (a === b ? a : a + '–' + b) + (t.hold ? ' s' : ' Wdh.') + (t.side ? ' je Seite' : ''); };

// ---------- Planung ----------
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function shuffled(list, seed) { const r = rng(seed), a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const enabledModes = (S, D) => D.modeOrder.filter(k => !S.modeOff[k]);
function modeParams(S, D, k) {
  const o = {};
  for (const f in D.modes[k].fields) {
    const [, def, min, max] = D.modes[k].fields[f], v = Number(S.modes[k] && S.modes[k][f]);
    o[f] = v ? Math.min(max, Math.max(min, Math.round(v))) : def;
  }
  return o;
}
const focusOf = (S, D) => S.focus || D.focus;
const planItem = (S, D, ex) => ({ id: ex.id, level: usableLevel(S, ex, levelOf(S, D, ex)), plus: S.prog[ex.id] || 0 });
// Jede Kategorie wird reihum durchlaufen; nach jedem Durchgang neu gemischt.
function planFor(S, D, exercises, n) {
  const ex = exercises.filter(e => !S.off[e.id] && usableLevel(S, e, levelOf(S, D, e))), focus = focusOf(S, D);
  const used = new Set(), items = [], missing = [];
  D.slots.forEach(slot => {
    let pool = ex.filter(e => e.cat === slot.cat).map(e => e.id), pos = n, id, tries = 0;
    if (slot.pick) { const part = pool.filter(x => D.squat.includes(x) === (slot.pick === 'squat')); if (part.length) pool = part; }
    if (!pool.length) return missing.push(slot.cat);
    if (pool.length > 1 && pool.includes(focus.id)) {
      if (n % focus.every === 0) id = focus.id;
      else { pool = pool.filter(x => x !== focus.id); pos = n - Math.floor(n / focus.every) - 1; }
    }
    if (!id || used.has(id)) do { id = shuffled(pool, slot.cat + (slot.pick || '') + Math.floor(pos / pool.length))[pos % pool.length]; pos++; } while (used.has(id) && ++tries < pool.length * 2);
    if (used.has(id)) return missing.push(slot.cat);
    used.add(id);
    items.push(planItem(S, D, ex.find(x => x.id === id)));
  });
  const modes = enabledModes(S, D);
  return { n, mode: modes.length ? modes[n % modes.length] : null, items, missing };
}
// Was hindert den Start in diesem Modus?
function planProblem(D, plan) {
  if (!plan.mode) return 'Wähle mindestens einen Trainingsmodus.';
  const need = plan.mode === 'tabata' ? D.slots.length : plan.mode === 'amrap' ? 2 : 1, have = plan.items.length;
  if (have >= need) return '';
  if (plan.mode === 'tabata') return `Für 4 Tabatas braucht es ${need} Übungen, es sind nur ${have}.`;
  if (plan.mode === 'amrap') return `AMRAP braucht mindestens 2 Übungen, damit beide Blöcke besetzt sind. Es sind nur ${have}.`;
  return 'Es ist keine Übung aktiv.';
}
// Ersatz aus derselben Kategorie für heute (reihum)
function swapItem(S, D, exercises, plan, i) {
  const cur = exercises.find(e => e.id === plan.items[i].id);
  if (!cur) return null;
  const same = exercises.filter(e => e.cat === cur.cat), taken = new Set(plan.items.map(x => x.id)), at = same.findIndex(e => e.id === cur.id);
  for (let k = 1; k < same.length; k++) {
    const e = same[(at + k) % same.length];
    if (!taken.has(e.id) && !S.off[e.id] && usableLevel(S, e, levelOf(S, D, e))) return planItem(S, D, e);
  }
  return null;
}
// Beim Start festhalten, was trainiert wird. Spätere Änderungen am Katalog berühren die Einheit nicht.
function snapshot(S, D, exercises, plan) {
  const items = plan.items.map(it => {
    const ex = exercises.find(e => e.id === it.id);
    if (!ex) return it.name ? it : null;
    const level = Math.min(it.level, ex.levels.length), l = ex.levels[level - 1];
    return { id: it.id, level, plus: it.plus || 0, cat: ex.cat, name: ex.name, label: l.label, text: ex.text, gear: l.gear, t: dose(D, l, it.plus) };
  }).filter(Boolean);
  return { n: plan.n, mode: plan.mode, params: D.modes[plan.mode] ? modeParams(S, D, plan.mode) : {}, items };
}

// Phasenliste für Zirkel und EMOM
function phases(plan) {
  const par = plan.params, list = [{ type: 'prep', sec: 10, i: 0 }];
  for (let r = 0; r < par.rounds; r++) plan.items.forEach((it, i) => {
    if (plan.mode === 'zirkel') { list.push({ type: 'work', sec: par.work, i, r }); if (!(r === par.rounds - 1 && i === plan.items.length - 1)) list.push({ type: 'rest', sec: par.rest, i: (i + 1) % plan.items.length, r }); }
    else list.push({ type: 'minute', sec: 60, i, r });
  });
  return list;
}
// Dauer des Hauptteils in Sekunden (Tabata und Würfel geschätzt)
function mainSeconds(mode, params, count) {
  if (mode === 'zirkel') return 10 + count * params.rounds * params.work + Math.max(0, count * params.rounds - 1) * params.rest;
  if (mode === 'emom') return 10 + count * params.rounds * 60;
  if (mode === 'amrap') return 2 * params.minutes * 60 + 60;
  if (mode === 'tabata') return Math.ceil(count / 2) * 240 + Math.max(0, Math.ceil(count / 2) - 1) * 60;
  if (mode === 'wuerfel') return count * params.rounds * (40 + params.rest);
  return 0;
}

// ---------- Rückmeldung und Steigerung ----------
// log: je Satz { i: Übung, r: 'done' (bestätigt) | 'ran' (Zeit abgelaufen) | 'skip', rest: freie Sekunden im EMOM }
function statusFromLog(log, count, sets) {
  return Array.from({ length: count }, (_, i) => {
    const mine = Object.values(log || {}).filter(x => x.i === i);
    const skipped = mine.filter(x => x.r === 'skip').length, done = mine.filter(x => x.r === 'done').length;
    const rests = mine.filter(x => x.rest != null).map(x => x.rest);
    let status = '';
    if (mine.length && skipped === mine.length) status = 'skipped';
    else if (skipped) status = 'partial';
    else if (sets && done >= sets) status = 'done';
    return { status, feel: '', tight: rests.some(s => s < 15) };
  });
}
// Liefert neue Stufen und Zielwerte plus eine Zeile je Übung. S bleibt unverändert.
function progress(S, D, exercises, plan, result) {
  const levels = Object.assign({}, S.levels), prog = Object.assign({}, S.prog), recent = Object.assign({}, S.recent), lines = [], max = D.progression.sessions;
  plan.items.forEach(it => {
    const ex = exercises.find(e => e.id === it.id), r = result[it.id] || {}, name = it.name || (ex && ex.name) || it.id;
    const line = (kind, text, extra) => lines.push(Object.assign({ id: it.id, name, kind, text }, extra));
    if (r.status === 'skipped') return line('none', 'übersprungen, nichts geändert');
    if (!r.status) return line('none', 'nicht bestätigt, nichts geändert');
    if (!ex) return line('none', 'Übung gibt es nicht mehr');
    delete recent[it.id];
    const level = Math.min(it.level, ex.levels.length), plus = it.plus || 0;
    const step = dir => { for (let i = level + dir; i >= 1 && i <= ex.levels.length; i += dir) if (hasGear(S, ex.levels[i - 1])) return i; return 0; };
    const change = (to, why) => {
      levels[it.id] = to; prog[it.id] = 0;
      const gear = ex.levels[to - 1].gear.map(g => GEAR[g]).join(', ');
      recent[it.id] = { from: level, fromPlus: to > level ? 0 : plus, to, why };
      line(to > level ? 'up' : 'down', `neue Stufe ${to}: ${ex.levels[to - 1].label}${gear ? ' (braucht ' + gear + ')' : ''}. ${why}`, { from: level, to });
    };
    if (r.feel === 'hard') {
      const to = step(-1);
      if (to) return change(to, 'Du fandest es schwer.');
      prog[it.id] = 0; return line('down', 'Ziel zurück auf den Ausgangswert');
    }
    if (r.status === 'partial') return line('none', 'teilweise geschafft, Stufe und Ziel bleiben');
    if (!r.feel) return line('none', 'ohne Rückmeldung, nichts geändert');
    if (r.feel === 'easy') {
      const to = step(1);
      if (to) return change(to, 'Du fandest es leicht.');
    } else if (r.tight && plan.mode === 'emom') return line('none', 'knappe Pause, Ziel nicht erhöht');
    const next = plus + 1, to = step(1);
    if (next >= max && to) return change(to, `Ziel ${max}-mal gut geschafft.`);
    prog[it.id] = Math.min(next, max);
    if (plan.mode === 'tabata' || prog[it.id] === plus) return line('none', to ? `Stufe beibehalten (${prog[it.id]} von ${max} bis zur nächsten)` : 'höchste Stufe, beibehalten');
    const t = dose(D, ex.levels[level - 1], prog[it.id]);
    line('target', `${t.hold ? 'Zielzeit erhöht' : 'Ziel erhöht'}: ${targetText(t)}`);
  });
  return { levels, prog, recent, lines };
}

// ---------- Sicherungen prüfen ----------
function checkBackup(o, D, builtins) {
  const errors = [], obj = x => x && typeof x === 'object' && !Array.isArray(x), num = x => typeof x === 'number' && isFinite(x), int = (x, a, b) => num(x) && Number.isInteger(x) && x >= a && x <= b;
  const bad = t => { if (errors.length < 5) errors.push(t); };
  if (!obj(o) || o.v !== VERSION || !Array.isArray(o.history)) return ['Das ist keine Sicherung dieser App.'];
  o.history.forEach((h, i) => {
    const at = `Verlauf, Eintrag ${i + 1}: `;
    if (!obj(h) || typeof h.date !== 'string') return bad(at + 'Datum fehlt.');
    if (!Object.prototype.hasOwnProperty.call(D.modes, h.mode)) bad(at + `unbekannter Modus „${h.mode}“.`);
    if (!Array.isArray(h.items) || h.items.some(x => !obj(x) || typeof x.id !== 'string' || !int(x.level, 1, 20))) bad(at + 'Übungen oder Stufen sind ungültig.');
    if (['easy', 'hard', 'rounds'].some(k => h[k] != null && !Array.isArray(h[k]))) bad(at + 'Rückmeldung ist ungültig.');
  });
  for (const [key, label] of [['levels', 'Stufe'], ['prog', 'Zielzähler']]) if (o[key] != null) {
    if (!obj(o[key])) bad(label + 'n sind ungültig.');
    else for (const id in o[key]) if (!int(o[key][id], key === 'prog' ? 0 : 1, 20)) bad(`${label} von „${id}“ ist keine gültige Zahl.`);
  }
  for (const key of ['off', 'modeOff', 'edits', 'modes', 'recent', 'gear', 'settings']) if (o[key] != null && !obj(o[key])) bad(`Feld „${key}“ ist ungültig.`);
  if (obj(o.modes)) for (const k in o.modes) {
    if (!D.modes[k]) bad(`Unbekannter Modus „${k}“ in den Einstellungen.`);
    else for (const f in o.modes[k]) if (!num(o.modes[k][f])) bad(`${D.modes[k].name}: „${f}“ ist keine Zahl.`);
  }
  if (o.tests != null && (!Array.isArray(o.tests) || o.tests.some(t => !obj(t) || typeof t.date !== 'string'))) bad('Testergebnisse sind ungültig.');
  else (o.tests || []).forEach((t, i) => { if (['pushups', 'wall', 'plank', 'sideL', 'sideR'].some(k => t[k] != null && t[k] !== '' && !isFinite(Number(t[k])))) bad(`Test ${i + 1}: Ein Messwert ist keine Zahl.`); });
  if (obj(o.settings) && Object.entries(o.settings).some(([k, v]) => typeof v !== (k === 'sound' ? 'boolean' : 'string'))) bad('Einstellungen sind ungültig.');
  if (Array.isArray(o.custom) && o.custom.some(c => obj(c) && Array.isArray(c.levels) && c.levels.some(l => obj(l) && (l.n != null && !int(l.n, 1, 600) || l.gear != null && !Array.isArray(l.gear))))) bad('Eigene Übungen: Zielwert oder Gerät ist ungültig.');
  if (obj(o.recent) && Object.values(o.recent).some(r => !obj(r) || !int(r.from, 1, 20) || !int(r.to, 1, 20))) bad('Letzte Stufenwechsel sind ungültig.');
  if (o.custom != null && (!Array.isArray(o.custom) || o.custom.some(c => !obj(c) || typeof c.id !== 'string' || typeof c.name !== 'string' || !D.categories.includes(c.cat)
    || !(Array.isArray(c.levels) && c.levels.length && c.levels.every(l => obj(l) && typeof l.label === 'string') || Array.isArray(c.labels) && c.labels.length)))) bad('Eigene Übungen sind unvollständig.');
  if (o.focus != null && !(obj(o.focus) && typeof o.focus.id === 'string' && int(o.focus.every, 1, 10))) bad('Schwerpunkt ist ungültig.');
  return errors;
}

const L = { GEAR, VERSION, copy, fresh, migrate, isoDay, isoOf, weekKey, parseDose, allExercises, levelOf, hasGear, usableLevel, dose, fitDose, targetText, diceTarget, diceRange,
  enabledModes, modeParams, focusOf, planFor, planProblem, swapItem, snapshot, phases, mainSeconds, statusFromLog, progress, checkBackup };
root.LOGIC = L;
if (typeof module !== 'undefined') module.exports = L;
})(typeof window !== 'undefined' ? window : globalThis);
