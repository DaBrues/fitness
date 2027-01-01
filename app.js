// Fitness zu Hause: Oberfläche und Ablauf. Planung und Steigerung stehen in logic.js.
// Alle Daten bleiben auf diesem Gerät (localStorage).
(function () {
const D = window.DATA, L = window.LOGIC, KEY = 'fitness-app-v1';
const $app = document.getElementById('app'), $sheet = document.getElementById('sheet');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const still = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

// ---------- Speicher ----------
let S = L.fresh(), storageOk = true;
try {
  const raw = localStorage.getItem(KEY);
  if (raw) try { S = L.migrate(JSON.parse(raw)); } catch (e) { localStorage.setItem(KEY + '-defekt', raw); storageOk = false; }
} catch (e) { storageOk = false; }
// Gibt false zurück, wenn nicht gespeichert werden konnte
const write = state => { try { localStorage.setItem(KEY, JSON.stringify(state)); storageOk = true; } catch (e) { storageOk = false; } return storageOk; };
const save = () => write(S);

// ---------- Übungen und Pläne ----------
const all = () => L.allExercises(S, D, EXERCISES);
const byId = id => all().find(e => e.id === id);
const planFor = n => L.planFor(S, D, all(), n);
const snap = plan => Object.assign(L.snapshot(S, D, all(), plan), { warm: warmIds(plan.mode) });
const modeName = k => D.modes[k] ? D.modes[k].name : k === 'test' ? 'Test' : 'Kein Modus';
const today = () => new Date().toLocaleDateString('de-DE');
const todayIso = () => L.isoDay(new Date());
const testDue = () => { const n = S.history.length; return n % 12 === 0 && S.testSkip !== n && !S.tests.some(t => t.after === n); };
// Vorgabe eines Satzes, passend zum Modus
const doseFor = (it, plan) => L.fitDose(it.t, plan.mode, plan.params);
const goalText = (it, plan) => plan.mode === 'tabata' ? '' : plan.mode === 'wuerfel' ? L.diceRange(it.t) : L.targetText(doseFor(it, plan));
function goalLine(it, plan) {
  if (plan.mode === 'tabata') return '';
  if (plan.mode === 'wuerfel') return 'Je nach Würfel ' + goalText(it, plan);
  const t = doseFor(it, plan), more = it.plus && !t.capped ? t.n - t.base : 0;
  return 'Ziel: ' + L.targetText(t) + (more > 0 ? ` (+${more}${t.hold ? ' s' : ''})` : '') + (t.capped ? ', an die Zeit angepasst' : '');
}

// ---------- Warm-up-Liste und Dauer ----------
const warmIds = mode => WARMUP.filter(w => (mode !== 'tabata' || !w.skipTabata) && (!w.gear || S.gear[w.gear] !== false)).map(w => w.id);
const warmSeconds = mode => D.warmup.prep + warmIds(mode).reduce((s, id) => s + WARMUP.find(w => w.id === id).sec, 0);
const coolSeconds = () => D.stretches.reduce((s, x) => s + x[2], 0);
const minutes = s => Math.round(s / 60);

// ---------- Ton und Bildschirm ----------
let audio = null, lock = null;
function unlockAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch (e) {} }
// Weiche Sinustöne in mittlerer Lage, mit sanftem Ein- und Ausschwingen (kein Knacken)
function beep(freq = 523, dur = 0.18, delay = 0) {
  if (!S.settings.sound || !audio) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.22, t + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + dur + 0.02);
  } catch (e) {}
}
const TONE = { tick: 523, work: 659, rest: 392, done: 659 }; // C5, E5, G4
const halfTone = () => { beep(587, 0.14); beep(587, 0.14, 0.2); };

// ---------- Musiksteuerung: Titel, Fortschritt, ⏮ ⏯ ⏭ ----------
const svgIcon = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const ICON = {
  prev: svgIcon('<path d="M5 5h2.5v14H5zM20 5v14L9 12z"/>'), next: svgIcon('<path d="M16.5 5H19v14h-2.5zM4 5l11 7-11 7z"/>'),
  play: svgIcon('<path d="M7 4.5v15L20 12z"/>'), pause: svgIcon('<path d="M6 5h4v14H6zM14 5h4v14h-4z"/>')
};
let now = { name: '', pos: 0, dur: 0, playing: true, at: 0 }, polled = 0;
const songPos = () => now.dur ? Math.min(1, (now.pos + (now.playing ? Date.now() - now.at : 0)) / now.dur) : 0;
const playerShown = () => view === 'run' && run && (run.stage === 'warmup' ? warmMusic.state === 'on' : run.plan.mode === 'tabata' && run.stage === 'main' && run.m.playing && !!run.m.song);
// Neuer Titel oder neu gestartet: Balken auf Anfang, kurz danach bei Spotify nachfragen
function resetSong(name) { now = { name: name || '', pos: 0, dur: 0, playing: true, at: Date.now() }; polled = Date.now() - 3200; }
function player() {
  const problem = run.musicError ? `<p class="note">${esc(run.musicError)}</p><div class="row"><button class="btn" data-act="spreconnect">Neu verbinden</button><a class="btn" href="https://open.spotify.com" target="_blank" rel="noopener">Spotify öffnen</a></div>` : '';
  return `<div class="player"><img src="${DOG}" alt=""><div class="grow"><p id="np-title">${esc(now.name || (run.stage === 'warmup' ? 'Warm-up-Playlist (Shuffle)' : run.m.song))}</p>
    <div class="songbar" aria-hidden="true"><i id="songbar" style="width:${100 * songPos()}%"></i></div></div>
    <div class="music"><button data-act="mprev" aria-label="Voriger Titel">${ICON.prev}</button><button data-act="mtoggle" id="np-toggle" aria-label="${now.playing ? 'Musik anhalten' : 'Musik fortsetzen'}">${now.playing ? ICON.pause : ICON.play}</button><button data-act="mnext" aria-label="Nächster Titel">${ICON.next}</button></div></div>${problem}`;
}
function paintPlayer() {
  const bar = document.getElementById('songbar'), title = document.getElementById('np-title'), btn = document.getElementById('np-toggle');
  if (bar) bar.style.width = 100 * songPos() + '%';
  if (title && now.name) title.textContent = now.name;
  if (btn) { btn.innerHTML = now.playing ? ICON.pause : ICON.play; btn.setAttribute('aria-label', now.playing ? 'Musik anhalten' : 'Musik fortsetzen'); }
}
async function pollSong() {
  polled = Date.now();
  try {
    const s = await SPOTIFY.state();
    if (!s || !s.item) return;
    now = { name: s.item.name, pos: s.progress_ms || 0, dur: s.item.duration_ms || 0, playing: !!s.is_playing, at: Date.now() };
    paintPlayer();
  } catch (e) {}
}
async function musicStep(dir) {
  const warm = run.stage === 'warmup';
  run.musicError = '';
  try {
    if (!dir) {
      const pause = now.playing;
      // 403 = Spotify ist schon in diesem Zustand
      await SPOTIFY.setPaused(pause).catch(e => { if (e.status !== 403) throw e; });
      now = Object.assign(now, { pos: songPos() * now.dur, at: Date.now(), playing: !pause });
      if (warm) warmMusic.paused = pause;
      polled = Date.now() - 3000; paintPlayer(); return;
    }
    if (warm) {
      await (dir > 0 ? SPOTIFY.next() : SPOTIFY.previous()).catch(e => { if (e.status !== 403) throw e; });
      warmMusic.paused = false; resetSong();
    } else {
      // Beim Tabata blättern die Tasten durch die Tabata-Playlist
      if (!tracks || !tracks.length) return;
      const i = (((run.m.idx || 0) + dir) % tracks.length + tracks.length) % tracks.length;
      await SPOTIFY.play(tracks[i].uri);
      run.m.idx = i; run.m.song = tracks[i].name; persist(); resetSong(tracks[i].name);
    }
    const y = window.scrollY; render(); window.scrollTo(0, y);
  } catch (e) { run.musicError = e.message; render(); }
}

// ---------- Musik im Warm-up ----------
const warmMusic = { state: '', error: '', paused: false };
const warmId = () => SPOTIFY.playlistId(S.settings.warmPlaylist);
async function startWarmMusic() {
  if (!SPOTIFY.connected() || !warmId()) return;
  warmMusic.state = 'starting'; warmMusic.error = '';
  try {
    await SPOTIFY.playShuffled(warmId());
    if (!run || run.stage !== 'warmup') { SPOTIFY.pause(); warmMusic.state = ''; return; }
    warmMusic.state = 'on'; warmMusic.paused = false; resetSong(); if (run.paused != null) { SPOTIFY.pause(); now.playing = false; }
  } catch (e) { warmMusic.state = 'error'; warmMusic.error = e.message; }
  if (run && run.stage === 'warmup') render();
}
function stopWarmMusic() { if (warmMusic.state === 'on') SPOTIFY.pause(); warmMusic.state = ''; }
function warmMusicBlock() {
  const id = warmId();
  if (!id) return '';
  const link = `<a class="btn wide" href="https://open.spotify.com/playlist/${esc(id)}" target="_blank" rel="noopener">Warm-up-Playlist in Spotify öffnen</a>`;
  if (!SPOTIFY.connected()) return (warmMusic.error ? `<p class="note">${esc(warmMusic.error)}</p>${S.settings.clientId ? '<button class="btn wide" data-act="spreconnect">Neu verbinden</button>' : ''}` : '') + link;
  if (warmMusic.state === 'on') return player();
  if (warmMusic.state === 'starting') return '<p class="soft center">♪ Musik wird gestartet …</p>';
  return `${warmMusic.error ? `<p class="note">${esc(warmMusic.error)}</p>${link}` : ''}<button class="btn wide" data-act="warmmusic">♪ Musik starten</button>`;
}
async function keepAwake(on) {
  try { if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } if (!on && lock) { await lock.release(); lock = null; } } catch (e) {}
}

// ---------- Animationen ----------
let clock = 0;
function figure(id, level, cls = '') {
  const ex = byId(id), l = ex && ex.levels[level - 1];
  if (!l || !l.anim) return `<div class="nofig ${cls}">Für diese Übung gibt es keine Animation.</div>`;
  return figButton(l.anim, id, level, cls, ex.name);
}
// Bei „Bewegung reduzieren“ steht das Bild; Antippen startet es
const figButton = (anim, id, level, cls, name) => `<button class="fig ${cls} ${still ? 'paused' : ''}" data-act="pausefig" aria-label="Animation ${esc(name)} ${still ? 'abspielen' : 'anhalten oder fortsetzen'}"><svg viewBox="0 0 240 212" data-ex="${esc(id)}" data-lv="${level}">${FIG.render(anim, still ? 0.45 : (clock / anim.dur) % 1)}</svg></button>`;
let lastFrame = 0;
requestAnimationFrame(function frame(t) {
  const dt = Math.min(0.1, (t - lastFrame) / 1000); lastFrame = t;
  clock += dt;
  document.querySelectorAll('svg[data-ex]').forEach(svg => {
    if (svg.parentNode.classList.contains('paused') || (!$sheet.hidden && !$sheet.contains(svg))) return;
    const w = svg.dataset.lv === '0' ? WARMUP.find(x => x.id === svg.dataset.ex) : null;
    const ex = w ? null : EXERCISES.find(e => e.id === svg.dataset.ex), a = w ? w.anim : ex && ex.levels[svg.dataset.lv - 1].anim;
    if (a) svg.innerHTML = FIG.render(a, (clock / a.dur) % 1);
  });
  requestAnimationFrame(frame);
});
const warmFigure = w => figButton(w.anim, w.id, 0, 'big', w.name);

// ---------- Info-Fenster ----------
const info = (act, id, label, extra = '') => `<button class="i" data-act="${act}" data-id="${esc(id)}" ${extra} aria-label="${esc(label)}">i</button>`;
const exInfo = it => info('ex', it.id, 'Übungsinfo ' + it.name, `data-lv="${it.level}"`);
const modeInfo = k => info('mode', k, 'Info zum Modus ' + modeName(k));
let opener = null;
function openSheet(html, from) {
  if ($sheet.hidden) opener = from || document.activeElement;
  $sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true" tabindex="-1">${html}<button class="btn primary wide" data-act="closesheet">Schließen</button></div>`;
  $sheet.hidden = false; $app.inert = true; $sheet.querySelector('.panel').focus();
}
function closeSheet() {
  if ($sheet.hidden) return;
  $sheet.hidden = true; $sheet.innerHTML = ''; $app.inert = false;
  if (!opener) return;
  const again = opener.isConnected ? opener : opener.dataset && opener.dataset.act ? $app.querySelector(`[data-act="${opener.dataset.act}"][data-id="${opener.dataset.id}"]`) : null;
  if (again) again.focus({ preventScroll: true });
  opener = null;
}
function exerciseBody(it) {
  const note = D.notes[it.id + ':' + it.level], bands = S.settings.bands;
  return `${figure(it.id, it.level, 'big')}<p>${esc(it.text)}</p>${note ? `<p class="note">${esc(note)}</p>` : ''}${bands && (it.gear || []).includes('band') ? `<p class="soft">Deine Bänder: ${esc(bands)}</p>` : ''}`;
}
function showExercise(id, level, from) {
  const ex = byId(id);
  if (!ex) return openSheet('<h2>Nicht mehr im Katalog</h2><p>Diese Übung wurde gelöscht.</p>', from);
  const l = ex.levels[level - 1];
  openSheet(`<h2>${esc(ex.name)}</h2><p class="soft">Stufe ${level}: ${esc(l.label)}</p>${exerciseBody({ id, level, text: ex.text, gear: l.gear })}`, from);
}
function showMode(k, from) {
  const plan = view === 'run' && run && run.plan.mode === k ? run.plan : null;
  const values = Object.assign({ count: plan ? plan.items.length : view === 'preview' ? arg.plan.items.length : D.slots.length }, plan ? plan.params : L.modeParams(S, D, k));
  openSheet(`<h2>${esc(D.modes[k].name)}</h2><ul>${D.modes[k].info.map(t => `<li>${esc(t.replace(/\{(\w+)\}/g, (m, f) => values[f]))}</li>`).join('')}</ul>`, from);
}

// ---------- Hund ----------
const DOG = 'icon-512.png';
const say = text => `<div class="say"><img src="${DOG}" alt=""><p>${esc(text)}</p></div>`;
// Gezeichneter Hund, der nach dem Training herumspringt
const HAPPY_DOG = `<svg viewBox="0 -24 360 224" role="img" aria-label="Ein Hund springt vor Freude herum">
<g class="pup-run"><ellipse class="pup-shadow" cx="172" cy="192" rx="66" ry="7" fill="#221e1c"/><g class="pup-face"><g class="pup-jump">
<path class="pup-tail" d="M124 124C86 112 84 68 120 64c26-3 34 24 14 30" fill="none" stroke="#2b2421" stroke-width="20" stroke-linecap="round"/>
<path d="M140 142l-14 40M200 142l16 38" stroke="#171210" stroke-width="17" stroke-linecap="round" fill="none"/>
<ellipse cx="168" cy="130" rx="60" ry="36" fill="#2b2421"/>
<path d="M192 112c30-2 40 22 26 44-6 9-14 11-22 8l3-9-11 3 3-10-10 1c-4-18 0-32 11-37z" fill="#f0d3a6"/>
<path d="M146 146l-4 36M196 150l6 32" stroke="#2b2421" stroke-width="18" stroke-linecap="round" fill="none"/>
<g fill="#f0d3a6"><ellipse cx="146" cy="184" rx="13" ry="8"/><ellipse cx="206" cy="184" rx="13" ry="8"/></g>
<path d="M204 74L196 32l32 28z" fill="#171210"/>
<circle cx="224" cy="94" r="34" fill="#2b2421"/>
<path d="M248 113q6 24-6 27t-10-24z" fill="#ff7d8a"/>
<ellipse cx="249" cy="106" rx="25" ry="15" fill="#f0d3a6"/>
<path d="M232 116q18 8 38-6" fill="none" stroke="#2b2421" stroke-width="3" stroke-linecap="round"/>
<ellipse cx="270" cy="98" rx="9" ry="7" fill="#171210"/>
<path d="M224 88q8-10 16 0" fill="none" stroke="#f3ede4" stroke-width="4" stroke-linecap="round"/>
<ellipse cx="231" cy="73" rx="6" ry="4" fill="#f0d3a6"/>
<g class="pup-ear"><path d="M220 66l24-40 10 48z" fill="#2b2421"/><path d="M230 62l13-23 5 28z" fill="#c8895a"/></g>
</g></g></g></svg>`;

// ---------- Bildschirme ----------
let view = 'home', arg = null, run = null, flash = '', updateReady = null;
function go(v, a) { view = v; arg = a; run = v === 'run' ? run : null; if (v !== 'run') keepAwake(false); render(); window.scrollTo(0, 0); }
const header = (title, back = 'home') => `<header><button class="back" data-act="go" data-id="${back}" aria-label="Zurück">‹</button><h1>${esc(title)}</h1></header>`;
// Neu zeichnen, ohne an den Anfang zu springen
const redraw = () => { const y = window.scrollY; render(); window.scrollTo(0, y); };

// extra: Zusatzzeilen unter Name und Stufe (nur in der Vorschau)
function itemRow(it, n, extra = '') {
  return `<li><span class="num">${n}</span><span class="grow"><b>${esc(it.name)}</b><small>Stufe ${it.level}: ${esc(it.label)}</small>${extra}</span>${exInfo(it)}</li>`;
}
function previewExtra(it, plan, i) {
  const r = S.recent[it.id];
  const change = r && r.to === it.level ? `<small class="change">Neu: Stufe ${r.to} statt ${r.from}. ${esc(r.why)}</small><button class="mini" data-act="revert" data-id="${esc(it.id)}">Bei Stufe ${r.from} bleiben</button>` : '';
  const goal = goalLine(it, plan);
  return `${goal ? `<small class="goal">${esc(goal)}</small>` : ''}${change}<button class="mini" data-act="swap" data-id="${i}" aria-label="${esc(it.name)} für heute tauschen">Tauschen</button>`;
}
// Je Tabata zwei Übungen, die sich abwechseln
const tabataPairs = items => Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(2 * i, 2 * i + 2));
// AMRAP: zwei etwa gleich große Blöcke
const amrapBlock = (items, block) => { const half = Math.ceil(items.length / 2); return block ? items.slice(half) : items.slice(0, half); };

const materials = items => ['Matte'].concat(Object.keys(L.GEAR).filter(g => items.some(it => (it.gear || []).includes(g)) || (g === 'hoop' && S.gear.hoop !== false))).map(g => L.GEAR[g] || g);

// Fehlt etwas für den gewählten Modus, gibt es hier die passende Korrektur
function problemCard(plan) {
  const problem = L.planProblem(D, plan), missing = [...new Set(plan.missing || [])];
  if (!problem) return missing.length ? `<p class="note">Nur ${plan.items.length} von ${D.slots.length} Übungen, weil in „${missing.map(esc).join('“ und „')}“ zu wenig aktiv oder machbar ist.</p>` : '';
  if (!plan.mode) return `<div class="card warn"><b>${problem}</b><button class="btn wide" data-act="go" data-id="catalog">Modi einschalten</button></div>`;
  const ex = all(), enable = ex.filter(e => S.off[e.id] && missing.includes(e.cat) && L.usableLevel(S, e, L.levelOf(S, D, e))).slice(0, 4);
  const other = L.enabledModes(S, D).filter(k => k !== plan.mode && !L.planProblem(D, Object.assign({}, plan, { mode: k })));
  return `<div class="card warn"><b>${problem}</b>
    ${enable.map(e => `<button class="btn wide" data-act="enableex" data-id="${esc(e.id)}">„${esc(e.name)}“ einschalten</button>`).join('')}
    ${other.map(k => `<button class="btn wide" data-act="setmode" data-id="${k}">Heute als ${modeName(k)} trainieren</button>`).join('')}
    <button class="btn wide" data-act="go" data-id="${Object.values(S.gear).includes(false) ? 'settings' : 'catalog'}">${Object.values(S.gear).includes(false) ? 'Ausrüstung prüfen' : 'Übungen prüfen'}</button></div>`;
}

const FEEL = [['easy', 'Leicht'], ['ok', 'Passt'], ['hard', 'Schwer']];
const STATUS = [['done', 'Geschafft'], ['partial', 'Teilweise'], ['skipped', 'Ausgelassen']];
const label = (list, v) => { const x = list.find(e => e[0] === v); return x ? x[1] : ''; };

const TESTS = [['pushups', 'Liegestütze auf Knien', 'liegestuetz', 2, false], ['wall', 'Wandsitz im rechten Winkel', 'wandsitz', 3, true], ['plank', 'Unterarmstütz', 'unterarmstuetz', 2, true], ['sideL', 'Seitstütz links', 'seitstuetz', 1, true], ['sideR', 'Seitstütz rechts', 'seitstuetz', 1, true]];
const shortDate = iso => iso ? iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' : '';

function levelSelect(e) {
  const lv = L.levelOf(S, D, e);
  return `<select class="grow" data-change="level" data-id="${esc(e.id)}" aria-label="Stufe ${esc(e.name)}">${e.levels.map((l, i) => `<option value="${i + 1}" ${i + 1 === lv ? 'selected' : ''}>Stufe ${i + 1}: ${esc(l.label)}${l.gear.length ? ' (' + l.gear.map(g => L.GEAR[g]).join(', ') + ')' : ''}</option>`).join('')}</select>`;
}
function gearNote(e) {
  const want = L.levelOf(S, D, e), got = L.usableLevel(S, e, want);
  return got === want ? '' : got ? `<small class="change">Dafür fehlt Ausrüstung. Es läuft Stufe ${got}.</small>` : '<small class="change">Fällt weg, weil Ausrüstung fehlt.</small>';
}

// Eine Stufe einer eigenen Übung im Bearbeiten-Formular
const levelForm = (l = {}) => `<div class="card levelrow">
  <label>Name der Stufe<input data-f="label" value="${esc(l.label || '')}"></label>
  <div class="row"><input type="number" inputmode="numeric" min="1" max="600" data-f="n" value="${l.n || 12}" aria-label="Zielwert"><select data-f="unit" aria-label="Einheit"><option value="reps">Wdh.</option><option value="s" ${l.hold ? 'selected' : ''}>Sekunden</option></select></div>
  <div class="row checks"><label class="inline"><input type="checkbox" data-f="side" ${l.side ? 'checked' : ''}> je Seite</label>${['hanteln', 'band', 'stuhl'].map(g => `<label class="inline"><input type="checkbox" data-gear="${g}" ${(l.gear || []).includes(g) ? 'checked' : ''}> ${L.GEAR[g]}</label>`).join('')}</div></div>`;

const errorBox = () => `<div class="card warn" role="alert"><b>Speichern hat nicht geklappt.</b><p>Noch ist nichts gesichert. Schließ die App jetzt nicht.</p><button class="btn wide" data-act="${view === 'test' ? 'savetest' : 'finish'}">Erneut versuchen</button><button class="btn wide" data-act="exportpending">Stand als Datei sichern</button><button class="btn wide" data-act="copypending">Stand als Text kopieren</button><textarea id="f-pending" rows="3" hidden aria-label="Stand als Text"></textarea></div>`;

const screens = {
  home() {
    const n = S.history.length, week = L.weekKey(todayIso());
    const doneNow = S.history.map((h, i) => ({ h, i })).filter(x => L.weekKey(L.isoOf(x.h)) === week);
    const trainedToday = n > 0 && S.history[n - 1].date === today();
    const rows = doneNow.map((x, k) => `<button class="unit done" disabled><span>${k + 1}. ${modeName(x.h.mode)}</span><em>✓ am ${esc(x.h.date)}</em></button>`);
    for (let k = n; rows.length < Math.max(3, doneNow.length + 1); k++) {
      const when = k !== n ? 'an einem anderen Tag' : trainedToday ? 'nächstes Mal' : 'als Nächstes';
      rows.push(`<button class="unit ${k === n ? 'next' : ''}" ${k === n ? 'data-act="preview"' : 'disabled'}><span>${rows.length + 1}. ${modeName(planFor(k).mode)}</span><em>${when}</em></button>`);
    }
    const hello = trainedToday ? ['Stark gemacht!', 'Für heute bist du fertig. Das nächste Training kommt an einem anderen Tag.']
      : ['Lust auf Training?', doneNow.length >= 3 ? `Diese Woche: ${doneNow.length} Trainings, Wochenziel erreicht!` : `Diese Woche: ${doneNow.length} von 3 geschafft. Ein Training pro Tag, die Tage suchst du dir aus.`];
    return `<div class="hero"><img src="${DOG}" alt="Hund, der zur Seite schaut"></div>
      <div class="hello"><h1>${hello[0]}</h1><p>${hello[1]}</p></div>
      ${flash ? `<p class="card ok">${esc(flash)}</p>` : ''}
      ${updateReady ? '<div class="card"><b>Neue Version ist geladen.</b><button class="btn wide" data-act="update">Jetzt neu starten</button></div>' : ''}
      ${storageOk ? '' : '<p class="card warn">Speichern funktioniert hier nicht. Fortschritt geht beim Schließen verloren.</p>'}
      ${S.current ? `<div class="card"><b>Angefangenes Training</b>${S.current.left != null ? `<small>Timer steht bei ${fmt(S.current.left)}</small>` : ''}<div class="row"><button class="btn primary" data-act="resume">Fortsetzen</button><button class="btn" data-act="discard">Verwerfen</button></div></div>` : ''}
      ${testDue() ? '<div class="card accent"><b>Testtag</b><p>Erst Warm-up, dann kurz messen, wo du stehst (ca. 15 Minuten).</p><div class="row"><button class="btn primary" data-act="starttest">Test starten</button><button class="btn" data-act="skiptest">Diesmal auslassen</button></div></div>' : ''}
      <div class="units">${rows.join('')}</div>
      <nav><button class="btn" data-act="go" data-id="catalog">Übungen &amp; Modi</button><button class="btn" data-act="go" data-id="history">Verlauf</button><button class="btn" data-act="go" data-id="settings">Einstellungen</button></nav>`;
  },
  preview() {
    const modes = L.enabledModes(S, D), plan = arg.plan;
    if (!modes.includes(plan.mode)) plan.mode = modes.length ? modes[plan.n % modes.length] : null;
    const p = snap(plan), problem = L.planProblem(D, plan);
    const row = (it, mark) => itemRow(it, mark, previewExtra(it, p, p.items.indexOf(it)));
    let list;
    if (p.mode === 'tabata') list = tabataPairs(p.items).map((pair, n) => `<h3>Tabata ${n + 1}</h3><ol class="list ab">${pair.map((it, k) => row(it, 'AB'[k])).join('')}</ol>`).join('');
    else if (p.mode === 'amrap') list = [0, 1].map(b => `<h3>Block ${b + 1}</h3><ol class="list">${amrapBlock(p.items, b).map((it, k) => row(it, k + 1)).join('')}</ol>`).join('');
    else list = `<ol class="list">${p.items.map((it, k) => row(it, k + 1)).join('')}</ol>`;
    let duration = '';
    if (p.mode) {
      const w = warmSeconds(p.mode), m = L.mainSeconds(p.mode, p.params, p.items.length), c = coolSeconds();
      duration = `<p><b>Dauer ca. ${minutes(w + m + c)} Minuten</b><small>Warm-up ${minutes(w)}, Hauptteil ${minutes(m)}, Dehnen ${minutes(c)}</small></p>`;
    }
    return `${header(`Training ${plan.n + 1}`)}
      ${modes.length ? `<div class="card row between"><label>Modus <select data-change="mode">${modes.map(k => `<option value="${k}" ${k === p.mode ? 'selected' : ''}>${modeName(k)}</option>`).join('')}</select></label>${modeInfo(p.mode)}</div>` : ''}
      ${problemCard(plan)}${duration}<p class="soft">Du brauchst: ${materials(p.items).join(', ')}</p>
      ${list}<button class="btn primary wide sticky" data-act="start" ${problem ? 'disabled' : ''}>Los geht's</button>`;
  },
  run() { return RUN[run.stage](); },
  feedback() {
    const p = arg.plan;
    const seg = (it, key, options, name) => `<div class="seg" role="group" aria-label="${name} ${esc(it.name)}">${options.map(([v, text]) => `<button class="chip" aria-pressed="${arg.result[it.id][key] === v}" data-act="rate" data-id="${esc(it.id)}" data-key="${key}" data-v="${v}">${text}</button>`).join('')}</div>`;
    return `<div class="party"><h1>Geschafft!</h1><p>Wuff! Richtig gut gemacht.</p>${HAPPY_DOG}</div>
      <p>Kurz bestätigen: Was hast du geschafft, und wie hat es sich angefühlt?</p>
      <button class="btn wide" data-act="allok">Alle übrigen: geschafft und passt</button>
      ${p.items.map(it => `<div class="card rate"><b>${esc(it.name)}</b><small>Stufe ${it.level}: ${esc(it.label)}</small>${seg(it, 'status', STATUS, 'Geschafft')}${seg(it, 'feel', FEEL, 'Gefühl')}</div>`).join('')}
      <p class="soft">Gesteigert wird nur, was du bestätigst.</p>
      ${arg.pending ? errorBox() : ''}<button class="btn primary wide" data-act="finish">Speichern</button>`;
  },
  summary() {
    return `${header('Gespeichert')}<p class="soft">Das ändert sich für das nächste Mal:</p>
      <ul class="list">${arg.lines.map(l => `<li><span class="grow"><b>${esc(l.name)}</b><small>${esc(l.text)}</small>${l.from ? (S.recent[l.id] ? `<button class="mini" data-act="revert" data-id="${esc(l.id)}">Bei Stufe ${l.from} bleiben</button>` : `<small class="goal">Du bleibst bei Stufe ${l.from}.</small>`) : ''}</span></li>`).join('')}</ul>
      <button class="btn primary wide" data-act="go" data-id="home">Fertig</button>`;
  },
  test() {
    const last = k => { const t = S.tests.slice().reverse().find(x => x[k]); return t ? { v: t[k], date: t.date } : null; };
    return `${header('Testtag')}<p class="soft">Jeweils so lange oder so oft, wie es sauber geht.</p>
      ${TESTS.map(([k, name, ex, lv, time]) => { const b = last(k); return `<div class="card"><div class="row between"><b>${name}</b>${info('ex', ex, 'Übungsinfo ' + name, `data-lv="${lv}"`)}</div>
        <div class="row"><input type="number" inputmode="numeric" min="0" max="3600" id="t-${k}" data-test="${k}" value="${esc(arg.values[k] || '')}" placeholder="${time ? 'Sekunden' : 'Anzahl'}" aria-label="${name}">${time ? `<button class="btn" data-act="stopwatch" data-id="${k}">Stoppuhr starten</button>` : ''}</div>
        ${b ? `<small class="soft">Letztes Mal: ${esc(b.v)}${time ? ' s' : ''} am ${esc(b.date)}</small>` : ''}</div>`; }).join('')}
      ${arg.pending ? errorBox() : ''}<button class="btn primary wide" data-act="savetest">Test speichern</button>`;
  },
  testresult() {
    const now = arg.test, before = S.tests.slice(0, S.tests.indexOf(now)).reverse(), ex = all(), focus = L.focusOf(S, D);
    const rows = TESTS.filter(([k]) => now[k]).map(([k, name, id, , time]) => {
      const b = before.find(t => t[k]), e = ex.find(x => x.id === id), diff = b ? Number(now[k]) - Number(b[k]) : 0, unit = time ? ' s' : '';
      return `<div class="card"><b>${name}: ${esc(now[k])}${unit}</b><small>${b ? `Vergleich: ${esc(b[k])}${unit} am ${esc(b.date)} (${diff > 0 ? '+' : ''}${diff}${unit})` : 'Erster Messwert'}</small>
        ${e ? `<div class="row">${levelSelect(e)}</div>${focus.id === id ? '<small class="goal">Ist dein Schwerpunkt</small>' : `<button class="mini" data-act="setfocus" data-id="${id}">Als Schwerpunkt setzen</button>`}` : ''}</div>`;
    }).join('');
    return `${header('Testergebnis')}<p class="soft">Wenn ein Wert dafür spricht, kannst du hier die Stufe oder den Schwerpunkt anpassen.</p>${rows}<button class="btn primary wide" data-act="go" data-id="home">Fertig</button>`;
  },
  history() {
    const h = S.history.map((s, i) => ({ s, i })).reverse(), ex = all();
    let week = null;
    const entries = h.map(({ s, i }) => {
      const key = L.weekKey(L.isoOf(s)), head = key !== week ? `<h3>Woche ab ${esc(shortDate(key)) || 'unbekannt'}</h3>` : '';
      week = key;
      const rows = (s.items || []).map(x => {
        const e = ex.find(y => y.id === x.id), name = x.name || (e && e.name) || x.id, lv = x.label || (e && e.levels[x.level - 1] && e.levels[x.level - 1].label) || '';
        const feel = x.feel || ((s.easy || []).includes(x.id) ? 'easy' : (s.hard || []).includes(x.id) ? 'hard' : '');
        const note = [label(STATUS, x.status), label(FEEL, feel)].filter(Boolean).join(', ');
        return `<li><b>${esc(name)}</b><small>Stufe ${esc(x.level)}: ${esc(lv)}${x.target ? ', Ziel ' + esc(x.target) : ''}</small><small>${note || 'ohne Angabe'}</small></li>`;
      }).join('');
      const counted = (s.items || []).some(x => x.status != null), done = (s.items || []).filter(x => x.status === 'done').length;
      return `${head}<details class="card"><summary><b>Training ${i + 1}: ${modeName(s.mode)}</b><small>${esc(s.date)}${counted ? `, ${done} von ${s.items.length} geschafft` : ''}${s.rounds ? `, Runden: ${esc(s.rounds[0])} und ${esc(s.rounds[1])}` : ''}</small></summary><ul>${rows}</ul></details>`;
    }).join('');
    return `${header('Verlauf')}
      ${S.tests.length ? `<div class="card scroll"><table><tr><th>Datum</th><th>Liege&shy;stütz</th><th>Wandsitz</th><th>Stütz</th><th>Seite l/r</th></tr>${S.tests.map(t => `<tr><td>${esc(t.date)}</td><td>${esc(t.pushups || '–')}</td><td>${esc(t.wall || '–')}</td><td>${esc(t.plank || '–')}</td><td>${esc(t.sideL || '–')} / ${esc(t.sideR || '–')}</td></tr>`).join('')}</table></div>` : ''}
      ${h.length ? entries : '<p class="soft">Noch kein Training abgeschlossen.</p>'}`;
  },
  catalog() {
    const ex = all(), focus = L.focusOf(S, D);
    return `${header('Übungen & Modi')}
      <div class="card"><h3>Schwerpunkt</h3><p class="soft">Diese Übung kommt besonders oft dran.</p>
        <label>Übung<select data-change="focusid"><option value="">Keiner</option>${ex.map(e => `<option value="${esc(e.id)}" ${e.id === focus.id ? 'selected' : ''}>${esc(e.name)}</option>`).join('')}</select></label>
        <label>Wie oft<select data-change="focusevery">${[[1, 'in jedem Training'], [2, 'in jedem zweiten'], [3, 'in jedem dritten']].map(([v, t]) => `<option value="${v}" ${v === focus.every ? 'selected' : ''}>${t}</option>`).join('')}</select></label></div>
      <h2>Modi</h2>${L.enabledModes(S, D).length ? '' : '<p class="card warn">Wähle mindestens einen Trainingsmodus.</p>'}${D.modeOrder.map(k => { const par = L.modeParams(S, D, k); return `<div class="card"><div class="row between"><label><input type="checkbox" data-change="modeon" data-id="${k}" ${S.modeOff[k] ? '' : 'checked'}> <b>${modeName(k)}</b></label>${modeInfo(k)}</div>
        <div class="row">${Object.entries(D.modes[k].fields).map(([f, [text, , min, max]]) => `<label class="small">${text}<input type="number" inputmode="numeric" min="${min}" max="${max}" data-change="modeparam" data-id="${k}" data-f="${f}" value="${par[f]}"></label>`).join('')}</div>
        <small>Hauptteil ca. ${minutes(L.mainSeconds(k, par, D.slots.length))} Minuten</small></div>`; }).join('')}
      ${D.categories.map(c => `<h2>${esc(c)}</h2>${ex.filter(e => e.cat === c).map(e => `<div class="card ${S.off[e.id] ? 'off' : ''}">
          <div class="row between"><label class="grow"><input type="checkbox" data-change="exon" data-id="${esc(e.id)}" ${S.off[e.id] ? '' : 'checked'}> <b>${esc(e.name)}</b></label>${info('ex', e.id, 'Übungsinfo ' + e.name, `data-lv="${L.levelOf(S, D, e)}"`)}</div>
          <div class="row">${levelSelect(e)}<button class="btn" data-act="go" data-id="edit" data-ex="${esc(e.id)}">Ändern</button></div>${gearNote(e)}</div>`).join('')}`).join('')}
      <button class="btn primary wide" data-act="go" data-id="edit">Eigene Übung hinzufügen</button>`;
  },
  edit() {
    const e = arg ? byId(arg) : null, own = !e || e.custom;
    return `${header(e ? 'Übung ändern' : 'Neue Übung', 'catalog')}
      <label>Name<input id="f-name" value="${esc(e ? e.name : '')}"></label>
      ${e ? '' : `<label>Kategorie<select id="f-cat">${D.categories.map(c => `<option>${esc(c)}</option>`).join('')}</select></label>`}
      <label>Beschreibung<textarea id="f-text" rows="5">${esc(e ? e.text : '')}</textarea></label>
      ${own ? `<h3>Stufen, leichteste zuerst</h3><div id="levelrows">${(e ? e.levels : [{ label: 'Leicht' }, { label: 'Mittel' }, { label: 'Schwer' }]).map(levelForm).join('')}</div>
        <div class="row"><button class="btn grow" data-act="addlevel">Stufe hinzufügen</button><button class="btn grow" data-act="droplevel">Letzte entfernen</button></div>`
    : `<label>Stufen (eine je Zeile, leicht zuerst)<textarea id="f-levels" rows="6">${esc(e.levels.map(l => l.label).join('\n'))}</textarea></label><p class="soft">Bei mitgelieferten Übungen bleibt die Zahl der Stufen gleich, weil zu jeder eine Animation gehört.</p>`}
      <button class="btn primary wide" data-act="saveex" data-id="${esc(e ? e.id : '')}">Speichern</button>
      ${e && e.custom ? `<button class="btn wide danger" data-act="delex" data-id="${esc(e.id)}">Übung löschen</button>` : ''}
      ${e && !e.custom && S.edits[e.id] ? `<button class="btn wide" data-act="resetex" data-id="${esc(e.id)}">Ursprüngliche Texte wiederherstellen</button>` : ''}`;
  },
  settings() {
    const st = S.settings, on = SPOTIFY.connected();
    let undo = false;
    try { undo = !!localStorage.getItem(KEY + '-vorher'); } catch (e) {}
    return `${header('Einstellungen')}${flash ? `<p class="card ok">${esc(flash)}</p>` : ''}
      <div class="card"><h3>Meine Ausrüstung</h3><p class="soft">Ohne ein Gerät wählt die App eine Stufe, die ohne geht.</p>
        ${Object.entries(L.GEAR).map(([k, name]) => `<label class="inline"><input type="checkbox" data-change="gear" data-id="${k}" ${S.gear[k] === false ? '' : 'checked'}> ${name}</label>`).join('')}
        <label>Meine Bänder<input data-change="bands" value="${esc(st.bands)}" placeholder="z. B. gelb = leicht, rot = stärker"></label></div>
      <div class="card"><label class="inline"><input type="checkbox" data-change="sound" ${st.sound ? 'checked' : ''}> Signaltöne</label>
        <button class="btn wide" data-act="testbeep">Signaltöne anhören</button></div>
      <div class="card"><h3>Spotify</h3>
        <label>Warm-up-Playlist (läuft im Shuffle)<input data-change="warmPlaylist" value="${esc(st.warmPlaylist)}" placeholder="https://open.spotify.com/playlist/…"></label>
        <label>Tabata-Playlist<input data-change="playlist" value="${esc(st.playlist)}" placeholder="https://open.spotify.com/playlist/…"></label>
        <label>Client-ID<input data-change="clientId" value="${esc(st.clientId)}" autocapitalize="off" autocorrect="off"></label>
        <p class="soft">Diese Adresse im Spotify-Dashboard als „Redirect URI“ eintragen:</p><p class="code">${esc(SPOTIFY.redirectUri())}</p>
        <div class="row">${on ? '<span class="grow">✓ verbunden</span><button class="btn" data-act="splogout">Trennen</button>' : '<button class="btn primary" data-act="splogin">Mit Spotify verbinden</button>'}</div>
        <p class="soft">Ohne Verbindung zeigt die App nur Links zu den Playlists.</p></div>
      <div class="card"><h3>Sicherung</h3><p class="soft">Die Daten liegen nur auf diesem Gerät. Sichere sie ab und zu.</p>
        <div class="row"><button class="btn" data-act="export">Sicherung speichern</button><button class="btn" data-act="copybackup">Als Text kopieren</button></div>
        <label>Wiederherstellen: Datei wählen<input type="file" accept=".json,application/json" data-change="importfile"></label>
        <label>oder Text einfügen<textarea id="f-import" rows="3"></textarea></label><button class="btn" data-act="import">Text einlesen</button>
        ${undo ? '<button class="btn wide" data-act="undoimport">Letztes Einlesen rückgängig machen</button>' : ''}</div>
      <div class="card"><h3>Neu anfangen</h3><button class="btn danger" data-act="reset">${arg === 'reset' ? 'Wirklich alles löschen' : 'Alle Daten löschen'}</button></div>`;
  }
};

function render() { $app.innerHTML = screens[view](); flash = ''; }

// ---------- Ablauf einer Einheit ----------
const ORDER = ['warmup', 'main', 'cool'];
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const remaining = () => run.paused != null ? run.paused : (run.end - Date.now()) / 1000;
function setTimer(sec) { run.total = sec; run.end = Date.now() + sec * 1000; run.paused = null; run.mark = {}; run.away = false; }
let lastSave = 0;
function persist() {
  if (!run || view !== 'run') return;
  lastSave = Date.now();
  S.current = { plan: run.plan, stage: run.stage, m: run.m, log: run.log, left: run.total ? Math.max(0, remaining()) : null, total: run.total };
  save();
}
// c = gespeicherter Stand eines angefangenen Trainings; ein laufender Timer kommt pausiert zurück
function startRun(plan, c) {
  run = { plan, stage: c ? c.stage : 'warmup', m: null, log: (c && c.log) || {}, total: 0, mark: {} };
  unlockAudio(); keepAwake(true); view = 'run';
  const restore = c && c.left != null && c.total;
  const saved = restore ? { left: c.left, total: c.total } : null;
  enterStage(run.stage, c && c.m);
  if (saved) { run.total = saved.total; run.paused = Math.max(0, saved.left); run.mark = { half: saved.left <= saved.total / 2 }; persist(); render(); }
  else if (run.stage === 'warmup') { startWarmMusic(); render(); }
}
function enterStage(stage, m) {
  run.stage = stage; run.m = m; run.musicError = '';
  if (stage === 'warmup') { run.m = m && m.k != null ? m : { k: 0 }; setTimer(warmSec(run.m.k)); }
  if (stage === 'main') initMain(m);
  if (stage === 'cool') { run.m = m || { i: 0 }; setTimer(D.stretches[run.m.i][2]); }
  persist(); render(); window.scrollTo(0, 0);
}
function nextStage() {
  if (run.stage === 'warmup') stopWarmMusic();
  if (run.plan.mode === 'test') { S.current = null; save(); return go('test', { values: {} }); }
  if (run.stage === 'main' && run.plan.mode === 'amrap') run.plan.rounds = run.m.rounds.slice();
  const i = ORDER.indexOf(run.stage);
  if (i < ORDER.length - 1) return enterStage(ORDER[i + 1], null);
  const plan = run.plan, result = feedbackStart(plan, run.log);
  S.current = { plan, stage: 'feedback', result }; save();
  go('feedback', { plan, result });
}
function feedbackStart(plan, log) {
  const sets = ['zirkel', 'emom', 'wuerfel'].includes(plan.mode) ? plan.params.rounds : 0;
  const list = L.statusFromLog(log, plan.items.length, sets);
  return Object.fromEntries(plan.items.map((it, i) => [it.id, list[i]]));
}
// Warm-up: Schritt 0 ist die Vorbereitung, danach die Übungen
const warmList = () => (run.plan.warm || warmIds(run.plan.mode)).map(id => WARMUP.find(w => w.id === id)).filter(Boolean);
const warmSec = k => k ? warmList()[k - 1].sec : D.warmup.prep;
function warmStep(step) {
  const k = run.m.k + step;
  if (k > warmList().length) { beep(TONE.done, 0.6); return nextStage(); }
  run.m = { k: Math.max(0, k) }; setTimer(warmSec(run.m.k)); persist(); render(); window.scrollTo(0, 0);
  beep(TONE.work, 0.45);
}
const item = i => run.plan.items[i];
const stepHead = (title, sub) => `<header class="run"><button class="back" data-act="quit" aria-label="Unterbrechen">✕</button><div><h1>${esc(title)}</h1><small>${esc(sub || '')}</small></div>${D.modes[run.plan.mode] ? modeInfo(run.plan.mode) : ''}</header>`;
const timerBlock = () => `<div class="timer" id="timer">${fmt(remaining())}</div><div class="bar"><i id="bar" style="width:${run.total ? Math.max(0, Math.min(100, 100 * remaining() / run.total)) : 100}%"></i></div>${run.away && run.paused != null ? '<p class="note center">Pausiert, weil die App im Hintergrund war.</p>' : ''}`;
const resumeTimer = () => run.paused != null ? '<button class="btn wide" data-act="pause">Timer fortsetzen</button>' : '';
const pauseButton = () => `<button class="btn" data-act="pause">${run.paused != null ? 'Fortsetzen' : 'Pause'}</button>`;
const controls = (extra, lead) => `<div class="controls ${lead ? 'lead' : ''}">${pauseButton()}${extra}</div>`;
const nameLine = (it, sub, shown) => `<div class="now"><div class="row between"><h2>${esc(it.name)}</h2>${shown ? '' : exInfo(it)}</div><p class="soft">Stufe ${it.level}: ${esc(it.label)}</p>${sub || ''}</div>`;
const preview = it => `${nameLine(it, '', true)}${exerciseBody(it)}`;
const stationPreview = it => `${nameLine(it, `<p class="goal">${esc(goalLine(it, run.plan))}</p>`, true)}${exerciseBody(it)}`;

function initMain(m) {
  const mode = run.plan.mode, par = run.plan.params;
  if (mode === 'zirkel' || mode === 'emom') { run.m = m || { k: 0 }; setTimer(L.phases(run.plan)[run.m.k].sec); }
  if (mode === 'amrap') { run.m = m || { phase: 'intro', block: 0, rounds: [0, 0] }; run.total = 0; run.paused = null; if (run.m.phase === 'work') setTimer(par.minutes * 60); if (run.m.phase === 'rest') setTimer(60); }
  if (mode === 'wuerfel') { run.m = m || { done: 0, left: run.plan.items.map((_, i) => i), phase: 'roll', cur: null, die: 0 }; if (run.m.phase === 'rest') setTimer(par.rest); else { run.end = 0; run.paused = null; run.total = 0; } }
  if (mode === 'tabata') { run.m = m || { t: 0, playing: false, song: '' }; run.end = 0; run.total = 0; run.paused = null; loadTracks(); }
}
const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
let tracks = null, trackError = '';
async function loadTracks() {
  const id = SPOTIFY.playlistId(S.settings.playlist);
  if (!SPOTIFY.connected() || !id || tracks) return;
  try { tracks = await SPOTIFY.tracks(id); trackError = tracks.length ? '' : 'Die Playlist ist leer.'; } catch (e) { trackError = e.message; }
  if (run && run.stage === 'main' && run.plan.mode === 'tabata') render();
}

const RUN = {
  warmup() {
    const list = warmList(), k = run.m.k, w = list[Math.max(0, k - 1)], nxt = list[k];
    const hoop = list.some(x => x.gear === 'hoop');
    return `${stepHead('Warm-up', k ? `${k} von ${list.length}` : 'Gleich geht es los')}<button class="link skipall" data-act="next">Warm-up überspringen</button>${k ? '' : say(hoop ? 'Hol Matte und Hula-Hoop, ich warte.' : 'Hol deine Matte, ich warte.')}${warmMusicBlock()}${timerBlock()}
      <div class="card"><h2>${esc(w.name)}</h2>${k && w.half ? `<p class="soft">Zur Halbzeit: ${esc(w.half)}</p>` : ''}${warmFigure(w)}<p>${esc(w.text)}</p></div>
      ${k ? `<p class="soft center">${nxt ? 'Danach: ' + esc(nxt.name) : run.plan.mode === 'test' ? 'Danach kommt der Test' : 'Danach beginnt der Hauptteil'}</p>` : ''}
      ${controls(`<button class="btn" data-act="warmprev">Zurück</button><button class="btn primary" data-act="warmnext">${!k ? 'Starten' : nxt ? 'Nächste Übung' : 'Weiter'}</button>`, true)}`;
  },
  cool: () => { const [name, text] = D.stretches[run.m.i]; return `${stepHead('Dehnen', `${run.m.i + 1} von ${D.stretches.length}`)}${timerBlock()}<div class="card"><h2>${esc(name)}</h2>${D.stretches[run.m.i][3] ? '<p class="soft">Zur Halbzeit: Seite wechseln</p>' : ''}<p>${esc(text)}</p></div>${controls(`<button class="btn primary" data-act="stretchnext">${run.m.i === D.stretches.length - 1 ? 'Fertig' : 'Nächste Dehnung'}</button>`, true)}`; },
  main: () => MAIN[run.plan.mode]()
};

const phaseButtons = () => controls('<button class="btn" data-act="prevphase">Zurück</button><button class="btn" data-act="skipphase">Überspringen</button>');
const itemNote = it => D.notes[it.id + ':' + it.level] ? `<p class="note">${esc(D.notes[it.id + ':' + it.level])}</p>` : '';

const MAIN = {
  zirkel() {
    const list = L.phases(run.plan), ph = list[run.m.k], it = item(ph.i), n = run.plan.items.length;
    const sub = `Runde ${(ph.r || 0) + 1} von ${run.plan.params.rounds}, Station ${ph.type === 'rest' ? (ph.i || n) : ph.i + 1} von ${n}`;
    const side = it.t.side;
    const body = ph.type === 'work'
      ? nameLine(it, `<p class="goal">${esc(goalLine(it, run.plan))}</p>${side ? '<p class="note">Zur Halbzeit die Seite wechseln.</p>' : ''}${itemNote(it)}`)
      : stationPreview(it);
    const top = ph.type === 'work' ? `<div class="phase" id="phase" aria-live="assertive">${side && run.mark.half ? 'Seite wechseln!' : 'Los!'}</div>`
      : say(`${ph.type === 'rest' ? 'Kurz verschnaufen' : 'Mach dich bereit'}. Gleich: ${it.name}.`);
    return `${stepHead('Zirkel', sub)}${top}${timerBlock()}${body}${phaseButtons()}`;
  },
  emom() {
    const list = L.phases(run.plan), ph = list[run.m.k], it = item(ph.i), nextPh = list[run.m.k + 1];
    let body, top = '';
    if (ph.type === 'prep') { top = say(`Mach dich bereit. Gleich: ${it.name}.`); body = stationPreview(it); }
    else if (run.m.done && nextPh) { top = say(`Pause bis zur nächsten Minute. Dann: ${item(nextPh.i).name}.`); body = stationPreview(item(nextPh.i)); }
    else body = `<div class="big-target">${esc(L.targetText(doseFor(it, run.plan)))}</div>${nameLine(it, itemNote(it))}${run.m.done ? '' : '<button class="btn primary wide" data-act="emomdone">Satz fertig</button>'}`;
    return `${stepHead('EMOM', ph.type === 'prep' ? '' : `Minute ${run.m.k} von ${list.length - 1}, Runde ${ph.r + 1} von ${run.plan.params.rounds}`)}${top}${timerBlock()}${body}${phaseButtons()}`;
  },
  amrap() {
    const m = run.m, items = amrapBlock(run.plan.items, m.block), min = run.plan.params.minutes;
    const rows = items.map(it => `<li><span class="grow"><b>${esc(L.targetText(it.t))} ${esc(it.name)}</b><small>Stufe ${it.level}: ${esc(it.label)}</small></span>${exInfo(it)}</li>`).join('');
    const head = stepHead('AMRAP', `Block ${m.block + 1} von 2`);
    if (m.phase === 'intro') return `${head}<p>So viele Runden wie möglich in ${min} Minuten.</p><ol class="list">${rows}</ol><button class="btn primary wide" data-act="amrapstart">Block starten</button>`;
    if (m.phase === 'rest') return `${head}${say(`Pause. In Block 1 hast du ${m.rounds[0]} ${m.rounds[0] === 1 ? 'Runde' : 'Runden'} geschafft.`)}${timerBlock()}<ol class="list">${rows}</ol><h3>Damit geht es los</h3>${preview(items[0])}${controls('<button class="btn primary" data-act="amrapstart">Block 2 starten</button>', true)}`;
    return `${head}${timerBlock()}<button class="counter" data-act="round">Runde geschafft<b>${m.rounds[m.block]}</b></button>${m.rounds[m.block] ? '<button class="link" data-act="unround">Letzte Runde zurücknehmen</button>' : ''}<ol class="list">${rows}</ol>${controls('<button class="btn" data-act="amrapend">Block beenden</button>')}`;
  },
  wuerfel() {
    const m = run.m, total = run.plan.items.length * run.plan.params.rounds;
    const head = stepHead('Würfel', `Satz ${Math.min(m.done + 1, total)} von ${total}`);
    const pot = () => `<h3>Noch im Topf</h3><ul class="pot">${(m.left.length ? m.left : run.plan.items.map((_, i) => i)).map(i => `<li><span>${esc(item(i).name)}</span><em>${esc(L.diceRange(item(i).t))}</em></li>`).join('')}</ul>`;
    if (m.phase === 'roll') return `${head}<button class="die" data-act="roll">⚄<span>Würfeln</span></button>${pot()}`;
    if (m.phase === 'rest') return `${head}${say('Kurz verschnaufen. Dann wieder würfeln.')}${timerBlock()}${resumeTimer()}<button class="die small" data-act="roll">⚄<span>Würfeln</span></button>${pot()}`;
    const it = item(m.cur), t = L.diceTarget(it.t, m.die), side = m.side || 1;
    let timer = '';
    if (t.hold) {
      const name = t.side ? (side === 2 ? 'Timer Seite 2 starten' : side === 3 ? 'Beide Seiten noch einmal' : 'Timer Seite 1 starten') : (run.total ? 'Timer neu starten' : 'Timer starten');
      timer = `${t.side && side === 2 && !run.total ? '<div class="phase">Seite wechseln!</div>' : ''}${t.side && side === 3 ? '<div class="phase">Beide Seiten geschafft</div>' : ''}
        ${run.total ? `${t.side ? `<p class="center soft">Seite ${Math.min(side, 2)} von 2</p>` : ''}${timerBlock()}${resumeTimer()}` : ''}<button class="btn wide" data-act="holdtimer" data-id="${t.n}">${name} (${t.n} s)</button>`;
    }
    return `${head}<div class="rolled">${DIE[m.die]}</div><div class="big-target">${esc(L.targetText(t))}</div>${timer}
      ${nameLine(it, '', true)}${exerciseBody(it)}<button class="link" data-act="setskip">Satz überspringen</button><button class="btn primary wide sticky" data-act="setdone">Satz fertig</button>`;
  },
  tabata() {
    const m = run.m, pairs = tabataPairs(run.plan.items), items = pairs[m.t];
    const head = stepHead(`Tabata ${m.t + 1} von ${pairs.length}`, 'Übung A und B im Wechsel');
    const rows = `<ol class="list ab ${m.playing ? 'huge' : ''}">${items.map((it, k) => itemRow(it, 'AB'[k])).join('')}</ol>`;
    if (m.playing) return `${head}<p class="headline">20 Sekunden Gas,<br>10 Sekunden Pause.</p>${m.song && SPOTIFY.connected() ? player() : ''}${rows}<p class="soft">A und B immer im Wechsel, jede viermal.</p><button class="btn primary wide sticky" data-act="tabatadone">Tabata fertig</button>`;
    const id = SPOTIFY.playlistId(S.settings.playlist);
    let music;
    if (SPOTIFY.connected() && id) {
      music = trackError ? `<p class="note">${esc(trackError)}</p><a class="btn wide" href="https://open.spotify.com/playlist/${esc(id)}" target="_blank" rel="noopener">Playlist in Spotify öffnen</a><button class="btn wide" data-act="tabatago">Mein Song läuft, los</button>`
        : !tracks ? '<p class="soft">Playlist wird geladen …</p><button class="btn wide" data-act="tabatago">Ohne Auswahl starten</button>'
        : `<ul class="songs">${tracks.map((s, k) => `<li><button data-act="song" data-id="${k}"><b>${esc(s.name)}</b><small>${esc(s.artist)}</small></button></li>`).join('')}</ul>`;
    } else {
      music = `${trackError ? `<p class="note">${esc(trackError)}</p>` : ''}${id ? `<a class="btn wide" href="https://open.spotify.com/playlist/${esc(id)}" target="_blank" rel="noopener">Playlist in Spotify öffnen</a>` : '<p class="soft">Noch keine Playlist hinterlegt (Einstellungen). Starte deinen Tabata-Song selbst.</p>'}<button class="btn primary wide" data-act="tabatago">Mein Song läuft, los</button>`;
    }
    return `${head}${say(m.t ? 'Etwa eine Minute Pause. Trink etwas!' : 'Such dir einen Song aus, dann geht es los.')}${rows}<div class="card"><h3>Song für dieses Tabata</h3>${music}</div><h3>Damit geht es los</h3>${preview(items[0])}`;
  }
};

// Satz im Protokoll festhalten; ein bestätigter Satz bleibt bestätigt
function logSet(key, i, r, rest) { if (!run.log[key] || run.log[key].r !== 'done' || r === 'done') run.log[key] = rest == null ? { i, r } : { i, r, rest }; }
// skipped: per Knopf übersprungen statt abgelaufen
function advance(step, skipped) {
  const list = L.phases(run.plan), k = run.m.k + step, ph = list[run.m.k];
  if (step > 0 && (ph.type === 'work' || ph.type === 'minute')) logSet(run.m.k, ph.i, skipped ? 'skip' : 'ran');
  if (k >= list.length) { beep(TONE.done, 0.6); return nextStage(); }
  run.m = { k: Math.max(0, k) }; setTimer(list[run.m.k].sec); persist(); render();
  beep(list[run.m.k].type === 'rest' ? TONE.rest : TONE.work, 0.45);
}
function expired() {
  const mode = run.plan.mode;
  if (run.stage === 'warmup') return warmStep(1);
  if (run.stage === 'cool') { beep(TONE.work, 0.45); return ACT.stretchnext(); }
  if (mode === 'zirkel' || mode === 'emom') return advance(1);
  if (mode === 'amrap') {
    beep(TONE.done, 0.6);
    if (run.m.phase === 'work') return amrapEnd();
    run.total = 0; return;
  }
  beep(TONE.done, 0.45); run.total = 0;
  if (mode === 'wuerfel' && run.m.phase === 'set') { run.m.side = Math.min(3, (run.m.side || 1) + 1); persist(); redraw(); }
}
function amrapEnd() {
  if (run.m.block === 0) { run.m = Object.assign({}, run.m, { phase: 'rest', block: 1 }); setTimer(60); persist(); render(); }
  else nextStage();
}
function finishSet(r) {
  const m = run.m;
  logSet(m.done, m.cur, r); m.done++;
  if (m.done >= run.plan.items.length * run.plan.params.rounds) return nextStage();
  m.phase = 'rest'; setTimer(run.plan.params.rest); persist(); render(); window.scrollTo(0, 0);
}
setInterval(() => {
  if (playerShown()) { if (Date.now() - polled > 4000 || (songPos() >= 1 && Date.now() - polled > 1500)) pollSong(); paintPlayer(); }
  if (sw.t0 && view === 'test') { const el = document.getElementById('t-' + sw.key); if (el) el.value = arg.values[sw.key] = Math.floor((Date.now() - sw.t0) / 1000); }
  if (!run || view !== 'run' || !run.total || run.paused != null) return;
  const left = remaining(), t = document.getElementById('timer'), bar = document.getElementById('bar');
  if (t) t.textContent = fmt(left);
  if (bar) bar.style.width = Math.max(0, Math.min(100, 100 * left / run.total)) + '%';
  const sec = Math.ceil(left);
  if (sec <= 3 && sec > 0 && !run.mark[sec]) { run.mark[sec] = 1; beep(TONE.tick, 0.18); }
  if (run.stage === 'warmup' && run.m.k && warmList()[run.m.k - 1].half && !run.mark.half && left <= run.total / 2) { run.mark.half = 1; halfTone(); }
  if (run.stage === 'cool' && D.stretches[run.m.i][3] && !run.mark.half && left <= run.total / 2) { run.mark.half = 1; halfTone(); }
  if (run.stage === 'main' && run.plan.mode === 'zirkel') {
    const ph = L.phases(run.plan)[run.m.k];
    if (ph.type === 'work' && !run.mark.half && left <= run.total / 2) {
      run.mark.half = 1;
      if (item(ph.i).t.side) { halfTone(); const el = document.getElementById('phase'); if (el) el.textContent = 'Seite wechseln!'; }
    }
  }
  if (left <= 0) return expired();
  if (Date.now() - lastSave > 1000) persist();
}, 200);
// Im Hintergrund hält der Timer an: Töne wären dort ohnehin nicht zu hören
document.addEventListener('visibilitychange', () => {
  if (!run || view !== 'run') return;
  if (document.hidden) { if (run.total && run.paused == null) { run.paused = Math.max(0, remaining()); run.away = true; } persist(); }
  else { keepAwake(true); if (run.away) redraw(); }
});
window.addEventListener('pagehide', persist);

// ---------- Aktionen ----------
const sw = { t0: 0, key: '' };
const backup = state => JSON.stringify(Object.assign({}, state || S, { current: null }));
let pendingImport = null;
function restore(text) {
  let o;
  try { o = JSON.parse(text); } catch (e) { return openSheet('<h2>Sicherung abgelehnt</h2><p>Der Text ist nicht lesbar. Deine Daten bleiben unverändert.</p>'); }
  const errors = L.checkBackup(o, D, EXERCISES);
  if (errors.length) return openSheet(`<h2>Sicherung abgelehnt</h2><p>Deine Daten bleiben unverändert.</p><ul>${errors.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`);
  pendingImport = o;
  openSheet(`<h2>Sicherung einlesen?</h2><p>Sie enthält ${o.history.length} Trainings und ${(o.tests || []).length} Tests. Auf diesem Gerät sind es gerade ${S.history.length} Trainings und ${S.tests.length} Tests.</p><p class="soft">Den jetzigen Stand kannst du danach zurückholen.</p><button class="btn wide" data-act="doimport">Ersetzen</button>`);
}
function download(text) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = 'fitness-sicherung.json';
  document.body.appendChild(a); a.click(); a.remove();
}
function applyRevert(id) {
  const r = S.recent[id];
  if (!r) return;
  S.levels[id] = r.from; S.prog[id] = r.fromPlus || 0; delete S.recent[id]; save();
  if (view === 'preview') arg.plan.items.forEach(it => { if (it.id === id) { it.level = r.from; it.plus = S.prog[id]; } });
}
const ACT = {
  go(id, b) {
    sw.t0 = 0;
    if (id === 'test') return go('test', { values: {} });
    if (id === 'edit') return go('edit', b.dataset.ex || null);
    go(id);
  },
  preview() { go('preview', { plan: planFor(S.history.length) }); },
  start() { if (!L.planProblem(D, arg.plan)) startRun(snap(arg.plan)); },
  swap(i) {
    const next = L.swapItem(S, D, all(), arg.plan, Number(i));
    if (!next) return openSheet('<h2>Kein Ersatz</h2><p>In dieser Kategorie ist keine weitere Übung aktiv und machbar.</p>');
    arg.plan.items[Number(i)] = next; redraw();
  },
  setmode(id) { arg.plan.mode = id; redraw(); },
  enableex(id) { delete S.off[id]; save(); const mode = arg.plan.mode; arg.plan = Object.assign(planFor(S.history.length), { mode }); redraw(); },
  revert(id) { applyRevert(id); redraw(); },
  setfocus(id) { S.focus = { id, every: L.focusOf(S, D).every }; save(); redraw(); },
  starttest() { startRun({ mode: 'test', n: S.history.length, items: [], params: {}, warm: warmIds('test') }); },
  warmmusic() { startWarmMusic(); render(); },
  mprev() { musicStep(-1); },
  mtoggle() { musicStep(0); },
  mnext() { musicStep(1); },
  spreconnect() {
    persist();
    SPOTIFY.login(S.settings.clientId.trim()).catch(e => openSheet(`<h2>Das hat nicht geklappt</h2><p>${esc(e.message)}</p>`));
  },
  testbeep() { unlockAudio(); [0, 1, 2].forEach(i => beep(TONE.tick, 0.18, i)); beep(TONE.work, 0.45, 3); },
  resume() {
    const c = S.current;
    // Stände aus der früheren Version nachträglich festhalten
    const plan = c.plan.params ? c.plan : snap(c.plan);
    if (c.stage === 'feedback') return go('feedback', { plan, result: c.result || feedbackStart(plan, {}) });
    startRun(plan, c);
  },
  discard() { S.current = null; save(); render(); },
  skiptest() { S.testSkip = S.history.length; save(); render(); },
  quit() { stopWarmMusic(); persist(); go('home'); },
  next() { nextStage(); },
  stretchnext() { if (run.m.i >= D.stretches.length - 1) return nextStage(); enterStage('cool', { i: run.m.i + 1 }); },
  pause() {
    if (run.paused == null) run.paused = remaining(); else { run.end = Date.now() + run.paused * 1000; run.paused = null; run.away = false; }
    if (run.stage === 'warmup') {
      if (warmMusic.state === 'on' && !warmMusic.paused) {
        run.paused == null ? SPOTIFY.resume() : SPOTIFY.pause();
        now = Object.assign(now, { pos: songPos() * now.dur, at: Date.now(), playing: run.paused == null });
      } else if (!warmMusic.state && run.paused == null) startWarmMusic();
    }
    persist(); redraw();
  },
  warmnext() { warmStep(1); },
  warmprev() { warmStep(-1); },
  skipphase() { advance(1, true); },
  prevphase() { advance(-1); },
  emomdone() { logSet(run.m.k, L.phases(run.plan)[run.m.k].i, 'done', Math.round(remaining())); run.m.done = true; persist(); render(); },
  amrapstart() { run.m.phase = 'work'; setTimer(run.plan.params.minutes * 60); beep(TONE.work, 0.45); persist(); render(); },
  amrapend() { amrapEnd(); },
  round() { run.m.rounds[run.m.block]++; persist(); redraw(); },
  unround() { if (run.m.rounds[run.m.block] > 0) run.m.rounds[run.m.block]--; persist(); redraw(); },
  roll() {
    const m = run.m; if (!m.left.length) m.left = run.plan.items.map((_, i) => i);
    const k = Math.floor(Math.random() * m.left.length); m.cur = m.left.splice(k, 1)[0]; m.die = 1 + Math.floor(Math.random() * 6); m.phase = 'set'; m.side = 1; run.total = 0; run.paused = null;
    persist(); render(); window.scrollTo(0, 0);
  },
  holdtimer(id) { if (run.m.side === 3) run.m.side = 1; setTimer(Number(id)); beep(TONE.work, 0.45); persist(); redraw(); },
  setdone() { finishSet('done'); },
  setskip() { finishSet('skip'); },
  async song(id) {
    const s = tracks[id];
    try { await SPOTIFY.play(s.uri); run.m.playing = true; run.m.song = s.name; run.m.idx = Number(id); run.musicError = ''; resetSong(s.name); persist(); render(); window.scrollTo(0, 0); }
    catch (e) { openSheet(`<h2>Song startet nicht</h2><p>${esc(e.message)}</p><a class="btn wide" href="https://open.spotify.com/track/${esc(s.id)}" target="_blank" rel="noopener">Song in Spotify öffnen</a><button class="btn wide" data-act="tabatago">Mein Song läuft, los</button>`); }
  },
  tabatago() { closeSheet(); run.m.playing = true; run.m.song = ''; persist(); render(); window.scrollTo(0, 0); },
  tabatadone() { if (SPOTIFY.connected()) SPOTIFY.pause(); if (run.m.t >= tabataPairs(run.plan.items).length - 1) return nextStage(); run.m = { t: run.m.t + 1, playing: false, song: '' }; run.musicError = ''; persist(); render(); window.scrollTo(0, 0); },
  rate(id, b) {
    const r = arg.result[id], key = b.dataset.key;
    r[key] = r[key] === b.dataset.v ? '' : b.dataset.v;
    if (key === 'status' && r.status === 'skipped') r.feel = '';
    if (key === 'feel' && r.feel && (!r.status || r.status === 'skipped')) r.status = 'done';
    paintRating();
  },
  allok() { Object.values(arg.result).forEach(r => { if (!r.status) r.status = 'done'; if (r.status === 'done' && !r.feel) r.feel = 'ok'; }); paintRating(); },
  finish() {
    const p = arg.plan, ex = all(), pr = L.progress(S, D, ex, p, arg.result), next = L.copy(S);
    const ids = feel => p.items.filter(it => arg.result[it.id].feel === feel).map(it => it.id);
    next.levels = pr.levels; next.prog = pr.prog; next.recent = pr.recent; next.current = null;
    next.history.push({ date: today(), iso: todayIso(), mode: p.mode, rounds: p.rounds, easy: ids('easy'), hard: ids('hard'),
      items: p.items.map(it => ({ id: it.id, level: it.level, name: it.name, label: it.label, target: goalText(it, p), status: arg.result[it.id].status, feel: arg.result[it.id].feel })) });
    if (!write(next)) { arg.pending = next; redraw(); return; }
    S = next; go('summary', { lines: pr.lines });
  },
  exportpending() { download(backup(arg.pending)); },
  copypending(id, b) {
    const text = backup(arg.pending), box = document.getElementById('f-pending');
    const show = () => { box.hidden = false; box.value = text; box.select(); b.textContent = 'Text steht unten'; };
    navigator.clipboard ? navigator.clipboard.writeText(text).then(() => b.textContent = 'Kopiert', show) : show();
  },
  stopwatch(id, b) {
    if (sw.t0 && sw.key === id) { sw.t0 = 0; b.textContent = 'Stoppuhr starten'; return; }
    unlockAudio(); keepAwake(true); sw.t0 = Date.now(); sw.key = id;
    document.querySelectorAll('[data-act="stopwatch"]').forEach(x => x.textContent = 'Stoppuhr starten'); b.textContent = 'Stopp';
  },
  savetest() {
    sw.t0 = 0;
    if (!Object.values(arg.values).some(v => v !== '')) return openSheet('<h2>Noch nichts eingetragen</h2><p>Trag mindestens einen Wert ein.</p>');
    const test = Object.assign({ date: today(), iso: todayIso(), after: S.history.length }, arg.values), next = L.copy(S);
    next.tests.push(test);
    if (!write(next)) { arg.pending = next; redraw(); return; }
    S = next; go('testresult', { test: S.tests[S.tests.length - 1] });
  },
  addlevel() { document.getElementById('levelrows').insertAdjacentHTML('beforeend', levelForm()); },
  droplevel() { const rows = document.querySelectorAll('.levelrow'); if (rows.length > 1) rows[rows.length - 1].remove(); },
  saveex(id) {
    const v = n => document.getElementById(n), name = v('f-name').value.trim(), text = v('f-text').value.trim();
    const own = S.custom.find(c => c.id === id);
    let levels;
    if (!id || own) levels = [...document.querySelectorAll('.levelrow')].map(row => {
      const f = k => row.querySelector(`[data-f="${k}"]`);
      return { label: f('label').value.trim(), n: Math.min(600, Math.max(1, Math.round(Number(f('n').value)) || 12)), hold: f('unit').value === 's', side: f('side').checked,
        gear: [...row.querySelectorAll('[data-gear]:checked')].map(x => x.dataset.gear) };
    }).filter(l => l.label);
    else levels = v('f-levels').value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!name || !levels.length) return openSheet('<h2>Es fehlt etwas</h2><p>Name und mindestens eine Stufe eintragen.</p>');
    if (own) { Object.assign(own, { name, text, levels }); delete own.labels; delete own.hold; }
    else if (id) S.edits[id] = { name, text, labels: levels.slice(0, byId(id).levels.length) };
    else S.custom.push({ id: 'eigen_' + Date.now(), name, text, levels, cat: v('f-cat').value });
    save(); go('catalog');
  },
  delex(id) { S.custom = S.custom.filter(c => c.id !== id); delete S.levels[id]; delete S.off[id]; delete S.recent[id]; if (S.focus && S.focus.id === id) S.focus.id = ''; save(); go('catalog'); },
  resetex(id) { delete S.edits[id]; save(); go('catalog'); },
  splogin() {
    if (!S.settings.clientId.trim()) { openSheet('<h2>Client-ID fehlt</h2><p>Erst die Client-ID aus dem Spotify-Dashboard eintragen.</p>'); return; }
    SPOTIFY.login(S.settings.clientId.trim()).catch(e => openSheet(`<h2>Das hat nicht geklappt</h2><p>${esc(e.message)}</p>`));
  },
  splogout() { SPOTIFY.logout(); tracks = null; render(); },
  export() { download(backup()); },
  copybackup(id, b) { navigator.clipboard.writeText(backup()).then(() => b.textContent = 'Kopiert', () => { document.getElementById('f-import').value = backup(); b.textContent = 'Text steht unten'; }); },
  import() { restore(document.getElementById('f-import').value); },
  doimport() {
    closeSheet();
    try { localStorage.setItem(KEY + '-vorher', backup()); } catch (e) { return openSheet('<h2>Nicht eingelesen</h2><p>Der jetzige Stand ließ sich nicht zwischenspeichern. Deine Daten bleiben unverändert.</p>'); }
    const next = L.migrate(pendingImport); next.current = null;
    if (!write(next)) return openSheet('<h2>Nicht eingelesen</h2><p>Speichern hat nicht geklappt. Deine Daten bleiben unverändert.</p>');
    S = next; tracks = null; flash = 'Sicherung eingelesen.'; redraw();
  },
  undoimport() {
    try {
      const next = L.migrate(JSON.parse(localStorage.getItem(KEY + '-vorher')));
      if (!write(next)) throw 0;
      S = next; localStorage.removeItem(KEY + '-vorher'); flash = 'Der Stand von vor dem Einlesen ist wieder da.';
    } catch (e) { flash = 'Zurückholen hat nicht geklappt.'; }
    redraw();
  },
  reset() { if (arg !== 'reset') { arg = 'reset'; return render(); } S = L.fresh(); save(); try { localStorage.removeItem(KEY + '-vorher'); } catch (e) {} SPOTIFY.logout(); flash = 'Alle Daten gelöscht.'; go('home'); },
  update() {
    navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
    updateReady.postMessage('skipWaiting');
  },
  ex(id, b) { showExercise(id, Number(b.dataset.lv), b); },
  mode(id, b) { showMode(id, b); },
  pausefig(id, b) { b.classList.toggle('paused'); },
  closesheet() { closeSheet(); }
};
function paintRating() {
  document.querySelectorAll('[data-act="rate"]').forEach(c => c.setAttribute('aria-pressed', arg.result[c.dataset.id][c.dataset.key] === c.dataset.v));
  if (S.current && S.current.stage === 'feedback') { S.current.result = arg.result; save(); }
}
document.addEventListener('click', e => {
  if (e.target === $sheet) return closeSheet();
  const b = e.target.closest('[data-act]');
  if (b && !b.disabled && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id, b);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeSheet(); });
document.addEventListener('input', e => { if (e.target.dataset.test) arg.values[e.target.dataset.test] = e.target.value; });
const CHANGE = {
  mode: el => { arg.plan.mode = el.value; },
  modeon: el => { S.modeOff[el.dataset.id] = !el.checked; },
  modeparam: el => {
    const k = el.dataset.id, [, def, min, max] = D.modes[k].fields[el.dataset.f], v = Math.round(Number(el.value));
    S.modes[k] = Object.assign({}, S.modes[k], { [el.dataset.f]: v ? Math.min(max, Math.max(min, v)) : def });
  },
  exon: el => { S.off[el.dataset.id] = !el.checked; },
  level: el => { S.levels[el.dataset.id] = Number(el.value); delete S.prog[el.dataset.id]; delete S.recent[el.dataset.id]; },
  focusid: el => { S.focus = { id: el.value, every: L.focusOf(S, D).every }; },
  focusevery: el => { S.focus = { id: L.focusOf(S, D).id, every: Number(el.value) }; },
  gear: el => { S.gear[el.dataset.id] = el.checked; },
  sound: el => { S.settings.sound = el.checked; },
  bands: el => { S.settings.bands = el.value.trim(); },
  playlist: el => { S.settings.playlist = el.value.trim(); tracks = null; trackError = ''; },
  warmPlaylist: el => { S.settings.warmPlaylist = el.value.trim(); },
  clientId: el => { S.settings.clientId = el.value.trim(); }
};
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.change;
  if (!k) return;
  if (k === 'importfile') { const f = el.files[0]; if (f) f.text().then(restore); el.value = ''; return; }
  CHANGE[k](el); save();
  if (['mode', 'modeon', 'modeparam', 'exon', 'level'].includes(k)) redraw();
});

render();
SPOTIFY.handleRedirect().then(msg => { if (msg) { flash = msg; go('settings'); } });
// Neue Fassungen werden im Hintergrund geladen und beim nächsten Start aktiv
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').then(reg => {
  const ready = worker => setTimeout(() => { if (worker.state === 'installed' && navigator.serviceWorker.controller) { updateReady = worker; if (view === 'home') render(); } }, 800);
  if (reg.waiting) ready(reg.waiting);
  reg.addEventListener('updatefound', () => { const w = reg.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
}).catch(() => {});
})();
