// Fitness zu Hause: Oberfläche und Ablauf. Alle Daten bleiben auf diesem Gerät (localStorage).
(function () {
const D = window.DATA, KEY = 'fitness-app-v1';
const $app = document.getElementById('app'), $sheet = document.getElementById('sheet');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// ---------- Speicher ----------
const fresh = () => ({ v: 1, history: [], levels: {}, off: {}, edits: {}, custom: [], modes: {}, modeOff: {}, tests: [], prog: {}, testSkip: -1, current: null, settings: { sound: true, bands: '', clientId: '', playlist: '', warmPlaylist: '' } });
let S = fresh(), storageOk = true;
try { const raw = localStorage.getItem(KEY); if (raw) S = Object.assign(fresh(), JSON.parse(raw)); } catch (e) { storageOk = false; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); storageOk = true; } catch (e) { storageOk = false; } };

// ---------- Übungen ----------
function allExercises() {
  const built = EXERCISES.map(e => {
    const ed = S.edits[e.id] || {};
    return { id: e.id, cat: e.cat, name: ed.name || e.name, text: ed.text || e.text, levels: e.levels.map((l, i) => ({ label: (ed.labels && ed.labels[i]) || l.label, anim: l.anim })) };
  });
  return built.concat(S.custom.map(c => ({ id: c.id, cat: c.cat, name: c.name, text: c.text, custom: true, hold: c.hold, levels: c.labels.map(label => ({ label, anim: null })) })));
}
const byId = id => allExercises().find(e => e.id === id);
const levelOf = ex => Math.min(Math.max(S.levels[ex.id] || D.start[ex.id] || 1, 1), ex.levels.length);
function target(ex, level, plus) {
  const raw = (D.targets[ex.id] && (D.targets[ex.id][level - 1] || D.targets[ex.id].slice(-1)[0])) || (ex.hold ? '30s' : '12');
  const side = /x2$/.test(raw), hold = /s(x2)?$/.test(raw), n = parseInt(raw, 10);
  const p = D.progression, step = hold ? p.seconds : side || n <= 8 ? p.repsSmall : p.reps;
  return { n: n + (plus || 0) * step, base: n, side, hold };
}
const targetText = t => (t.hold ? t.n + ' s halten' : t.n + ' Wdh.') + (t.side ? ' je Seite' : '');

// ---------- Planung ----------
function rng(seed) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function shuffled(list, seed) { const r = rng(seed), a = list.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
const enabledModes = () => { const m = D.modeOrder.filter(k => !S.modeOff[k]); return m.length ? m : ['zirkel']; };
const modeParams = k => { const o = {}; for (const f in D.modes[k].fields) o[f] = (S.modes[k] && S.modes[k][f]) || D.modes[k].fields[f][1]; return o; };
// Jede Kategorie wird reihum durchlaufen; nach jedem Durchgang neu gemischt.
function planFor(n) {
  const ex = allExercises().filter(e => !S.off[e.id]);
  const used = new Set(), items = [];
  D.slots.forEach(slot => {
    let pool = ex.filter(e => e.cat === slot.cat).map(e => e.id), pos = n, id, tries = 0;
    if (slot.pick) { const part = pool.filter(x => D.squat.includes(x) === (slot.pick === 'squat')); if (part.length) pool = part; }
    if (!pool.length) return;
    if (pool.length > 1 && pool.includes(D.focus.id)) {
      if (n % D.focus.every === 0) id = D.focus.id;
      else { pool = pool.filter(x => x !== D.focus.id); pos = n - Math.floor(n / D.focus.every) - 1; }
    }
    if (!id || used.has(id)) do { id = shuffled(pool, slot.cat + (slot.pick || '') + Math.floor(pos / pool.length))[pos % pool.length]; pos++; } while (used.has(id) && ++tries < pool.length * 2);
    if (used.has(id)) return;
    used.add(id);
    const e = ex.find(x => x.id === id);
    items.push({ id, level: levelOf(e), plus: S.prog[id] || 0 });
  });
  const modes = enabledModes();
  return { n, mode: modes[n % modes.length], items };
}
const weekOf = n => Math.floor(n / 3) + 1, unitOf = n => (n % 3) + 1;
const testDue = () => { const n = S.history.length; return n % 12 === 0 && S.testSkip !== n && !S.tests.some(t => t.after === n); };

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
  return `<div class="player"><img src="${DOG}" alt=""><div class="grow"><p id="np-title">${esc(now.name || (run.stage === 'warmup' ? 'Warm-up-Playlist (Shuffle)' : run.m.song))}</p>
    <div class="songbar" aria-hidden="true"><i id="songbar" style="width:${100 * songPos()}%"></i></div></div>
    <div class="music"><button data-act="mprev" aria-label="Voriger Titel">${ICON.prev}</button><button data-act="mtoggle" id="np-toggle" aria-label="${now.playing ? 'Musik anhalten' : 'Musik fortsetzen'}">${now.playing ? ICON.pause : ICON.play}</button><button data-act="mnext" aria-label="Nächster Titel">${ICON.next}</button></div></div>`;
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
  } catch (e) { openSheet(`<h2>Spotify</h2><p>${esc(e.message)}</p>`); }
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
  if (!SPOTIFY.connected()) return (warmMusic.error ? `<p class="note">${esc(warmMusic.error)}</p>` : '') + link;
  if (warmMusic.state === 'on') return player();
  if (warmMusic.state === 'starting') return '<p class="soft center">♪ Musik wird gestartet …</p>';
  return `${warmMusic.error ? `<p class="note">${esc(warmMusic.error)}</p>${link}` : ''}<button class="btn wide" data-act="warmmusic">♪ Musik starten</button>`;
}
async function keepAwake(on) {
  try { if (on && !lock && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => lock = null); } if (!on && lock) { await lock.release(); lock = null; } } catch (e) {}
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && run) keepAwake(true); });

// ---------- Animationen ----------
let clock = 0, halfSpeed = false;
function figure(ex, level, cls = '') {
  const l = ex.levels[level - 1];
  if (!l || !l.anim) return `<div class="nofig ${cls}">Für diese Übung gibt es keine Animation.</div>`;
  return `<button class="fig ${cls}" data-act="pausefig" aria-label="Animation anhalten oder fortsetzen"><svg viewBox="0 0 240 212" data-ex="${esc(ex.id)}" data-lv="${level}">${FIG.render(l.anim, (clock / l.anim.dur) % 1)}</svg></button>`;
}
let lastFrame = 0;
requestAnimationFrame(function frame(now) {
  const dt = Math.min(0.1, (now - lastFrame) / 1000); lastFrame = now;
  clock += dt;
  document.querySelectorAll('svg[data-ex]').forEach(svg => {
    if (svg.parentNode.classList.contains('paused') || (!$sheet.hidden && !$sheet.contains(svg))) return;
    const w = svg.dataset.lv === '0' ? WARMUP.find(x => x.id === svg.dataset.ex) : null;
    const ex = w ? null : EXERCISES.find(e => e.id === svg.dataset.ex), a = w ? w.anim : ex && ex.levels[svg.dataset.lv - 1].anim;
    if (a) svg.innerHTML = FIG.render(a, (clock / a.dur) % 1);
  });
  requestAnimationFrame(frame);
});

const warmFigure = w => `<button class="fig big" data-act="pausefig" aria-label="Animation anhalten oder fortsetzen"><svg viewBox="0 0 240 212" data-ex="${w.id}" data-lv="0">${FIG.render(w.anim, (clock / w.anim.dur) % 1)}</svg></button>`;

// ---------- Info-Fenster ----------
const info = (act, id, extra = '') => `<button class="i" data-act="${act}" data-id="${esc(id)}" ${extra} aria-label="Info">i</button>`;
function openSheet(html) { $sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${html}<button class="btn primary wide" data-act="closesheet">Schließen</button></div>`; $sheet.hidden = false; }
function exerciseBody(ex, level) {
  const note = D.notes[ex.id + ':' + level], bands = S.settings.bands;
  return `${figure(ex, level, 'big')}<p>${esc(ex.text)}</p>${note ? `<p class="note">${esc(note)}</p>` : ''}${bands && /band/i.test(ex.name + ex.levels[level - 1].label) ? `<p class="soft">Deine Bänder: ${esc(bands)}</p>` : ''}`;
}
function showExercise(id, level) { const ex = byId(id); openSheet(`<h2>${esc(ex.name)}</h2><p class="soft">Stufe ${level}: ${esc(ex.levels[level - 1].label)}</p>${exerciseBody(ex, level)}`); }
function showMode(k) { openSheet(`<h2>${esc(D.modes[k].name)}</h2><ul>${D.modes[k].info.map(t => `<li>${esc(t)}</li>`).join('')}</ul>`); }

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
let view = 'home', arg = null, run = null, flash = '';
function go(v, a) { view = v; arg = a; run = v === 'run' ? run : null; if (v !== 'run') keepAwake(false); render(); window.scrollTo(0, 0); }
const header = (title, back = 'home') => `<header><button class="back" data-act="go" data-id="${back}" aria-label="Zurück">‹</button><h1>${esc(title)}</h1></header>`;

function itemRow(it, n) {
  const ex = byId(it.id);
  if (!ex) return '';
  return `<li><span class="num">${n}</span><span class="grow"><b>${esc(ex.name)}</b><small>Stufe ${it.level}: ${esc(ex.levels[it.level - 1].label)}</small></span>${info('ex', it.id, `data-lv="${it.level}"`)}</li>`;
}

// Je Tabata zwei Übungen, die sich abwechseln
const tabataPairs = items => Array.from({ length: Math.ceil(items.length / 2) }, (_, i) => items.slice(2 * i, 2 * i + 2));

const screens = {
  home() {
    const n = S.history.length, w = weekOf(n), first = (w - 1) * 3;
    const trainedToday = n > 0 && S.history[n - 1].date === today();
    const units = [0, 1, 2].map(i => {
      const k = first + i, done = k < n;
      const mode = done ? S.history[k].mode : planFor(k).mode;
      const when = done ? '✓ am ' + S.history[k].date : k !== n ? 'an einem anderen Tag' : trainedToday ? 'nächstes Mal' : 'als Nächstes';
      return `<button class="unit ${done ? 'done' : k === n ? 'next' : ''}" ${k === n ? 'data-act="preview"' : 'disabled'}><span>${i + 1}. ${D.modes[mode].name}</span><em>${esc(when)}</em></button>`;
    }).join('');
    const done = n - first;
    const hello = trainedToday ? ['Stark gemacht!', 'Für heute bist du fertig. Das nächste Training kommt an einem anderen Tag.']
      : ['Lust auf Training?', `Woche ${w}: ${done} von 3 geschafft. Ein Training pro Tag, die Tage suchst du dir aus.`];
    return `<div class="hero"><img src="${DOG}" alt="Hund, der zur Seite schaut"></div>
      <div class="hello"><h1>${hello[0]}</h1><p>${hello[1]}</p></div>
      ${flash ? `<p class="card ok">${esc(flash)}</p>` : ''}
      ${storageOk ? '' : '<p class="card warn">Speichern funktioniert hier nicht. Fortschritt geht beim Schließen verloren.</p>'}
      ${S.current ? '<div class="card"><b>Angefangenes Training</b><div class="row"><button class="btn primary" data-act="resume">Fortsetzen</button><button class="btn" data-act="discard">Verwerfen</button></div></div>' : ''}
      ${testDue() ? '<div class="card accent"><b>Testtag</b><p>Erst Warm-up, dann kurz messen, wo du stehst (ca. 15 Minuten).</p><div class="row"><button class="btn primary" data-act="starttest">Test starten</button><button class="btn" data-act="skiptest">Diesmal auslassen</button></div></div>' : ''}
      <div class="units">${units}</div>
      <nav><button class="btn" data-act="go" data-id="catalog">Übungen &amp; Modi</button><button class="btn" data-act="go" data-id="history">Verlauf</button><button class="btn" data-act="go" data-id="settings">Einstellungen</button></nav>`;
  },
  preview() {
    const p = arg;
    const list = p.mode === 'tabata'
      ? tabataPairs(p.items).map((pair, n) => `<h3>Tabata ${n + 1}</h3><ol class="list ab">${pair.map((it, k) => itemRow(it, 'AB'[k])).join('')}</ol>`).join('')
      : `<ol class="list">${p.items.map((it, k) => itemRow(it, k + 1)).join('')}</ol>`;
    return `${header(`Woche ${weekOf(p.n)}, Training ${unitOf(p.n)}`)}
      <div class="card row between"><label>Modus <select data-change="mode">${enabledModes().map(k => `<option value="${k}" ${k === p.mode ? 'selected' : ''}>${D.modes[k].name}</option>`).join('')}</select></label>${info('mode', p.mode)}</div>
      ${list}<button class="btn primary wide sticky" data-act="start">Los geht's</button>`;
  },
  run() { return RUN[run.stage](); },
  feedback() {
    const p = arg.plan;
    const chips = kind => p.items.map(it => { const ex = byId(it.id); return `<button class="chip" aria-pressed="${arg[kind].includes(it.id)}" data-act="rate" data-id="${esc(it.id)}" data-kind="${kind}">${esc(ex.name)}</button>`; }).join('');
    return `<div class="party"><h1>Geschafft!</h1><p>Wuff! Richtig gut gemacht.</p>${HAPPY_DOG}</div>
      <p>Markiere nur, was dir wirklich aufgefallen ist. Dann speichern.</p>
      <div class="card"><h3>Extrem leicht</h3><p class="soft">Nächstes Mal eine Stufe höher.</p><div class="chips">${chips('easy')}</div></div>
      <div class="card"><h3>Extrem schwer</h3><p class="soft">Nächstes Mal eine Stufe niedriger.</p><div class="chips">${chips('hard')}</div></div>
      <button class="btn primary wide" data-act="finish">Speichern</button>`;
  },
  test() {
    const prev = S.tests.slice(-1)[0] || {};
    const rows = [['pushups', 'Liegestütze auf Knien', 'liegestuetz', 2, false], ['wall', 'Wandsitz im rechten Winkel', 'wandsitz', 3, true], ['plank', 'Unterarmstütz', 'unterarmstuetz', 2, true], ['sideL', 'Seitstütz links', 'seitstuetz', 1, true], ['sideR', 'Seitstütz rechts', 'seitstuetz', 1, true]];
    return `${header('Testtag')}<p class="soft">Jeweils so lange oder so oft, wie es sauber geht.</p>
      ${rows.map(([k, label, ex, lv, time]) => `<div class="card"><div class="row between"><b>${label}</b>${info('ex', ex, `data-lv="${lv}"`)}</div>
        <div class="row"><input type="number" inputmode="numeric" min="0" id="t-${k}" data-test="${k}" value="${esc(arg[k] || '')}" placeholder="${time ? 'Sekunden' : 'Anzahl'}">${time ? `<button class="btn" data-act="stopwatch" data-id="${k}">Stoppuhr starten</button>` : ''}</div>
        ${prev[k] ? `<small class="soft">Letztes Mal: ${esc(prev[k])}${time ? ' s' : ''}</small>` : ''}</div>`).join('')}
      <button class="btn primary wide" data-act="savetest">Test speichern</button>`;
  },
  history() {
    const h = S.history.slice().reverse();
    return `${header('Verlauf')}
      ${S.tests.length ? `<div class="card scroll"><table><tr><th>Datum</th><th>Liege&shy;stütz</th><th>Wandsitz</th><th>Stütz</th><th>Seite l/r</th></tr>${S.tests.map(t => `<tr><td>${esc(t.date)}</td><td>${esc(t.pushups || '–')}</td><td>${esc(t.wall || '–')}</td><td>${esc(t.plank || '–')}</td><td>${esc(t.sideL || '–')} / ${esc(t.sideR || '–')}</td></tr>`).join('')}</table></div>` : ''}
      ${h.length ? `<ol class="list">${h.map((s, i) => `<li><span class="grow"><b>Woche ${weekOf(h.length - 1 - i)}, Training ${unitOf(h.length - 1 - i)}</b><small>${esc(s.date)} · ${esc(D.modes[s.mode].name)}${s.easy.length ? ' · ' + s.easy.length + '× leicht' : ''}${s.hard.length ? ' · ' + s.hard.length + '× schwer' : ''}${s.rounds ? ` · Runden: ${s.rounds[0]} + ${s.rounds[1]}` : ''}</small></span></li>`).join('')}</ol>` : '<p class="soft">Noch kein Training abgeschlossen.</p>'}`;
  },
  catalog() {
    const ex = allExercises();
    return `${header('Übungen & Modi')}
      <h2>Modi</h2>${D.modeOrder.map(k => `<div class="card"><div class="row between"><label><input type="checkbox" data-change="modeon" data-id="${k}" ${S.modeOff[k] ? '' : 'checked'}> <b>${D.modes[k].name}</b></label>${info('mode', k)}</div>
        <div class="row">${Object.entries(D.modes[k].fields).map(([f, [label]]) => `<label class="small">${label}<input type="number" min="1" data-change="modeparam" data-id="${k}" data-f="${f}" value="${modeParams(k)[f]}"></label>`).join('')}</div></div>`).join('')}
      ${D.categories.map(c => `<h2>${esc(c)}</h2>${ex.filter(e => e.cat === c).map(e => { const lv = levelOf(e); return `<div class="card ${S.off[e.id] ? 'off' : ''}">
          <div class="row between"><label class="grow"><input type="checkbox" data-change="exon" data-id="${esc(e.id)}" ${S.off[e.id] ? '' : 'checked'}> <b>${esc(e.name)}</b></label>${info('ex', e.id, `data-lv="${lv}"`)}</div>
          <div class="row"><select class="grow" data-change="level" data-id="${esc(e.id)}" aria-label="Stufe">${e.levels.map((l, i) => `<option value="${i + 1}" ${i + 1 === lv ? 'selected' : ''}>Stufe ${i + 1}: ${esc(l.label)}</option>`).join('')}</select><button class="btn" data-act="go" data-id="edit" data-ex="${esc(e.id)}">Ändern</button></div></div>`; }).join('')}`).join('')}
      <button class="btn primary wide" data-act="go" data-id="edit">Eigene Übung hinzufügen</button>`;
  },
  edit() {
    const e = arg ? byId(arg) : null;
    return `${header(e ? 'Übung ändern' : 'Neue Übung', 'catalog')}
      <label>Name<input id="f-name" value="${esc(e ? e.name : '')}"></label>
      ${e ? '' : `<label>Kategorie<select id="f-cat">${D.categories.map(c => `<option>${esc(c)}</option>`).join('')}</select></label><label class="inline"><input type="checkbox" id="f-hold"> Halteübung (Sekunden statt Wiederholungen)</label>`}
      <label>Beschreibung<textarea id="f-text" rows="5">${esc(e ? e.text : '')}</textarea></label>
      <label>Stufen (eine je Zeile, leicht zuerst)<textarea id="f-levels" rows="6">${esc(e ? e.levels.map(l => l.label).join('\n') : 'Leicht\nMittel\nSchwer')}</textarea></label>
      ${e && !e.custom ? '<p class="soft">Bei mitgelieferten Übungen bleibt die Zahl der Stufen gleich, weil zu jeder eine Animation gehört.</p>' : ''}
      <button class="btn primary wide" data-act="saveex" data-id="${esc(e ? e.id : '')}">Speichern</button>
      ${e && e.custom ? `<button class="btn wide danger" data-act="delex" data-id="${esc(e.id)}">Übung löschen</button>` : ''}
      ${e && !e.custom && S.edits[e.id] ? `<button class="btn wide" data-act="resetex" data-id="${esc(e.id)}">Ursprüngliche Texte wiederherstellen</button>` : ''}`;
  },
  settings() {
    const st = S.settings, on = SPOTIFY.connected();
    return `${header('Einstellungen')}${flash ? `<p class="card ok">${esc(flash)}</p>` : ''}
      <div class="card"><label class="inline"><input type="checkbox" data-change="sound" ${st.sound ? 'checked' : ''}> Signaltöne</label>
        <button class="btn wide" data-act="testbeep">Signaltöne anhören</button>
        <label>Meine Bänder<input data-change="bands" value="${esc(st.bands)}" placeholder="z. B. gelb = leicht, rot = stärker"></label></div>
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
        <label>oder Text einfügen<textarea id="f-import" rows="3"></textarea></label><button class="btn" data-act="import">Text einlesen</button></div>
      <div class="card"><h3>Neu anfangen</h3><button class="btn danger" data-act="reset">${arg === 'reset' ? 'Wirklich alles löschen' : 'Alle Daten löschen'}</button></div>`;
  }
};

function render() { $app.innerHTML = screens[view](); flash = ''; }

// ---------- Ablauf einer Einheit ----------
const ORDER = ['warmup', 'main', 'cool'];
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const remaining = () => run.paused != null ? run.paused : (run.end - Date.now()) / 1000;
function setTimer(sec) { run.total = sec; run.end = Date.now() + sec * 1000; run.paused = null; run.mark = {}; }
const persist = () => { S.current = { plan: run.plan, stage: run.stage, m: run.m }; save(); };
function startRun(plan, stage = 'warmup', m = null) {
  run = { plan, stage, m }; unlockAudio(); keepAwake(true); view = 'run';
  enterStage(stage, m);
  if (stage === 'warmup') { startWarmMusic(); render(); }
}
function enterStage(stage, m) {
  run.stage = stage; run.m = m;
  if (stage === 'warmup') { run.m = m && m.k != null ? m : { k: 0 }; setTimer(warmSec(run.m.k)); }
  if (stage === 'main') initMain(m);
  if (stage === 'cool') { run.m = m || { i: 0 }; setTimer(D.stretches[run.m.i][2]); }
  persist(); render(); window.scrollTo(0, 0);
}
function nextStage() {
  if (run.stage === 'warmup') stopWarmMusic();
  if (run.plan.mode === 'test') { S.current = null; save(); return go('test', {}); }
  if (run.stage === 'main' && run.plan.mode === 'amrap') run.plan.rounds = run.m.rounds.slice();
  const i = ORDER.indexOf(run.stage);
  if (i < ORDER.length - 1) return enterStage(ORDER[i + 1], null);
  const plan = run.plan; S.current = { plan, stage: 'feedback' }; save();
  go('feedback', { plan, easy: [], hard: [] });
}
// Warm-up: Schritt 0 ist die Vorbereitung, danach die Übungen
const warmList = () => WARMUP.filter(w => run.plan.mode !== 'tabata' || !w.skipTabata);
const warmSec = k => k ? warmList()[k - 1].sec : D.warmup.prep;
function warmStep(step) {
  const k = run.m.k + step;
  if (k > warmList().length) { beep(TONE.done, 0.6); return nextStage(); }
  run.m = { k: Math.max(0, k) }; setTimer(warmSec(run.m.k)); persist(); render(); window.scrollTo(0, 0);
  beep(TONE.work, 0.45);
}
const item = i => run.plan.items[i];
const exOf = it => byId(it.id);
const stepHead = (title, sub) => `<header class="run"><button class="back" data-act="quit" aria-label="Unterbrechen">✕</button><div><h1>${esc(title)}</h1><small>${esc(sub || '')}</small></div>${D.modes[run.plan.mode] ? info('mode', run.plan.mode) : ''}</header>`;
const timerBlock = () => `<div class="timer" id="timer">${fmt(remaining())}</div><div class="bar"><i id="bar"></i></div>`;
const controls = extra => `<div class="controls"><button class="btn" data-act="pause">${run.paused != null ? 'Fortsetzen' : 'Pause'}</button>${extra}</div>`;
const nameLine = (it, sub, shown) => { const ex = exOf(it); return `<div class="now"><div class="row between"><h2>${esc(ex.name)}</h2>${shown ? '' : info('ex', it.id, `data-lv="${it.level}"`)}</div><p class="soft">Stufe ${it.level}: ${esc(ex.levels[it.level - 1].label)}</p>${sub || ''}</div>`; };
const preview = it => `${nameLine(it, '', true)}${exerciseBody(exOf(it), it.level)}`;

// Phasenliste für Zirkel und EMOM
function phases() {
  const p = run.plan, par = modeParams(p.mode), list = [{ type: 'prep', sec: 10, i: 0 }];
  for (let r = 0; r < par.rounds; r++) p.items.forEach((it, i) => {
    if (p.mode === 'zirkel') { list.push({ type: 'work', sec: par.work, i, r }); if (!(r === par.rounds - 1 && i === p.items.length - 1)) list.push({ type: 'rest', sec: par.rest, i: (i + 1) % p.items.length, r }); }
    else list.push({ type: 'minute', sec: 60, i, r });
  });
  return list;
}
function initMain(m) {
  const mode = run.plan.mode;
  if (mode === 'zirkel' || mode === 'emom') { run.m = m || { k: 0 }; setTimer(phases()[run.m.k].sec); }
  if (mode === 'amrap') { run.m = m || { phase: 'intro', block: 0, rounds: [0, 0] }; if (run.m.phase === 'work') setTimer(modeParams('amrap').minutes * 60); if (run.m.phase === 'rest') setTimer(60); }
  if (mode === 'wuerfel') { run.m = m || { done: 0, left: run.plan.items.map((_, i) => i), phase: 'roll', cur: null, die: 0 }; if (run.m.phase === 'rest') setTimer(modeParams('wuerfel').rest); else { run.end = 0; run.paused = null; run.total = 0; } }
  if (mode === 'tabata') { run.m = m || { t: 0, playing: false, song: '' }; run.end = 0; run.total = 0; run.paused = null; loadTracks(); }
}
function diceTarget(base, die) {
  if (base.hold) return Object.assign({}, base, { n: Math.round(base.n * (0.7 + die * 0.1) / 5) * 5 });
  return Object.assign({}, base, { n: base.base >= 12 && !base.side ? die * 2 + 10 + base.n - base.base : Math.max(2, Math.round(base.n * (0.7 + die * 0.1))) });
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
    return `${stepHead('Warm-up', k ? `${k} von ${list.length}` : 'Gleich geht es los')}${k ? '' : say('Hol Matte und Hula-Hoop, ich warte.')}${warmMusicBlock()}${timerBlock()}
      <div class="card"><h2>${esc(w.name)}</h2>${k && w.half ? `<p class="soft">Zur Halbzeit: ${esc(w.half)}</p>` : ''}${warmFigure(w)}<p>${esc(w.text)}</p></div>
      ${k ? `<p class="soft center">${nxt ? 'Danach: ' + esc(nxt.name) : run.plan.mode === 'test' ? 'Danach kommt der Test' : 'Danach beginnt der Hauptteil'}</p>` : ''}<button class="link" data-act="next">Warm-up überspringen</button>
      ${controls('<button class="btn" data-act="warmprev">Zurück</button><button class="btn" data-act="warmnext">Überspringen</button>')}`;
  },
  cool: () => { const [name, text] = D.stretches[run.m.i]; return `${stepHead('Dehnen', `${run.m.i + 1} von ${D.stretches.length}`)}${timerBlock()}<div class="card"><h2>${esc(name)}</h2>${D.stretches[run.m.i][3] ? '<p class="soft">Zur Halbzeit: Seite wechseln</p>' : ''}<p>${esc(text)}</p></div>${controls(`<button class="btn primary" data-act="stretchnext">${run.m.i === D.stretches.length - 1 ? 'Fertig' : 'Nächste Dehnung'}</button>`)}`; },
  main: () => MAIN[run.plan.mode]()
};

const MAIN = {
  zirkel() {
    const list = phases(), ph = list[run.m.k], it = item(ph.i), t = target(exOf(it), it.level, it.plus), rounds = modeParams('zirkel').rounds;
    const sub = `Runde ${(ph.r || 0) + 1} von ${rounds} · Station ${ph.type === 'rest' ? (ph.i || run.plan.items.length) : ph.i + 1} von ${run.plan.items.length}`;
    const body = ph.type === 'work'
      ? nameLine(it, `${t.side ? '<p class="note">Zur Halbzeit die Seite wechseln.</p>' : ''}${D.notes[it.id + ':' + it.level] ? `<p class="note">${esc(D.notes[it.id + ':' + it.level])}</p>` : ''}`)
      : preview(it);
    const top = ph.type === 'work' ? '<div class="phase">Los!</div>' : say(`${ph.type === 'rest' ? 'Kurz verschnaufen' : 'Mach dich bereit'}. Gleich: ${exOf(it).name}.`);
    return `${stepHead('Zirkel', sub)}${top}${timerBlock()}${body}${controls('<button class="btn" data-act="prevphase">Zurück</button><button class="btn" data-act="skipphase">Überspringen</button>')}`;
  },
  emom() {
    const list = phases(), ph = list[run.m.k], it = item(ph.i), ex = exOf(it), t = target(ex, it.level, it.plus), rounds = modeParams('emom').rounds;
    const nextPh = list[run.m.k + 1];
    let body, top = '';
    if (ph.type === 'prep') { top = say(`Mach dich bereit. Gleich: ${ex.name}.`); body = preview(it); }
    else if (run.m.done && nextPh) { top = say(`Pause bis zur nächsten Minute. Dann: ${exOf(item(nextPh.i)).name}.`); body = preview(item(nextPh.i)); }
    else body = `<div class="big-target">${esc(targetText(t))}</div>${nameLine(it, D.notes[it.id + ':' + it.level] ? `<p class="note">${esc(D.notes[it.id + ':' + it.level])}</p>` : '')}${run.m.done ? '' : '<button class="btn primary wide" data-act="emomdone">Satz fertig</button>'}`;
    return `${stepHead('EMOM', ph.type === 'prep' ? '' : `Minute ${run.m.k} von ${list.length - 1} · Runde ${ph.r + 1} von ${rounds}`)}${top}${timerBlock()}${body}${controls('<button class="btn" data-act="prevphase">Zurück</button><button class="btn" data-act="skipphase">Überspringen</button>')}`;
  },
  amrap() {
    const m = run.m, items = run.plan.items.slice(m.block * 4, m.block * 4 + 4), min = modeParams('amrap').minutes;
    const rows = items.map(it => { const ex = exOf(it); return `<li><span class="grow"><b>${esc(targetText(target(ex, it.level, it.plus)))} ${esc(ex.name)}</b><small>Stufe ${it.level}: ${esc(ex.levels[it.level - 1].label)}</small></span>${info('ex', it.id, `data-lv="${it.level}"`)}</li>`; }).join('');
    const head = stepHead('AMRAP', `Block ${m.block + 1} von 2`);
    if (m.phase === 'intro') return `${head}<p>So viele Runden wie möglich in ${min} Minuten.</p><ol class="list">${rows}</ol><button class="btn primary wide" data-act="amrapstart">Block starten</button>`;
    if (m.phase === 'rest') return `${head}${say(`Pause. In Block 1 hast du ${m.rounds[0]} ${m.rounds[0] === 1 ? 'Runde' : 'Runden'} geschafft.`)}${timerBlock()}<ol class="list">${rows}</ol><h3>Damit geht es los</h3>${preview(items[0])}${controls('<button class="btn primary" data-act="amrapstart">Block 2 starten</button>')}`;
    return `${head}${timerBlock()}<button class="counter" data-act="round">Runde geschafft<b>${m.rounds[m.block]}</b></button><ol class="list">${rows}</ol>${controls('<button class="btn" data-act="amrapend">Block beenden</button>')}`;
  },
  wuerfel() {
    const m = run.m, rounds = modeParams('wuerfel').rounds, total = run.plan.items.length * rounds;
    const head = stepHead('Würfel', `Satz ${Math.min(m.done + 1, total)} von ${total}`);
    if (m.phase === 'roll') return `${head}<button class="die" data-act="roll">⚄<span>Würfeln</span></button>`;
    if (m.phase === 'rest') return `${head}${say('Kurz verschnaufen. Dann wieder würfeln.')}${timerBlock()}<button class="die small" data-act="roll">⚄<span>Würfeln</span></button>`;
    const it = item(m.cur), ex = exOf(it), t = diceTarget(target(ex, it.level, it.plus), m.die);
    return `${head}<div class="rolled">${DIE[m.die]}</div><div class="big-target">${esc(targetText(t))}</div>
      ${t.hold ? `${run.total ? timerBlock() : ''}<button class="btn wide" data-act="holdtimer" data-id="${t.n}">${run.total ? 'Timer neu starten' : 'Timer starten (' + t.n + ' s)'}</button>` : ''}
      ${nameLine(it, '', true)}${exerciseBody(ex, it.level)}<button class="btn primary wide sticky" data-act="setdone">Satz fertig</button>`;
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

function advance(step) {
  const list = phases(), k = run.m.k + step;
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
}
function amrapEnd() {
  if (run.m.block === 0) { run.m = Object.assign({}, run.m, { phase: 'rest', block: 1 }); setTimer(60); persist(); render(); }
  else nextStage();
}
setInterval(() => {
  if (playerShown()) { if (Date.now() - polled > 4000 || (songPos() >= 1 && Date.now() - polled > 1500)) pollSong(); paintPlayer(); }
  if (sw.t0) { const el = document.getElementById('t-' + sw.key); if (el) el.value = arg[sw.key] = Math.floor((Date.now() - sw.t0) / 1000); }
  if (!run || view !== 'run' || !run.total || run.paused != null) return;
  const left = remaining(), t = document.getElementById('timer'), bar = document.getElementById('bar');
  if (t) t.textContent = fmt(left);
  if (bar) bar.style.width = Math.max(0, Math.min(100, 100 * left / run.total)) + '%';
  const sec = Math.ceil(left);
  if (sec <= 3 && sec > 0 && !run.mark[sec]) { run.mark[sec] = 1; beep(TONE.tick, 0.18); }
  if (run.stage === 'warmup' && run.m.k && warmList()[run.m.k - 1].half && !run.mark.half && left <= run.total / 2) { run.mark.half = 1; halfTone(); }
  if (run.stage === 'cool' && D.stretches[run.m.i][3] && !run.mark.half && left <= run.total / 2) { run.mark.half = 1; halfTone(); }
  if (run.stage === 'main' && run.plan.mode === 'zirkel') {
    const ph = phases()[run.m.k];
    if (ph.type === 'work' && !run.mark.half && left <= run.total / 2) { run.mark.half = 1; const it = item(ph.i); if (target(exOf(it), it.level).side) halfTone(); }
  }
  if (left <= 0) expired();
}, 200);

// ---------- Aktionen ----------
const sw = { t0: 0, key: '' };
const today = () => new Date().toLocaleDateString('de-DE');
const backup = () => JSON.stringify(Object.assign({}, S, { current: null }));
function restore(text) {
  try { const o = JSON.parse(text); if (!o || o.v !== 1 || !Array.isArray(o.history)) throw 0; S = Object.assign(fresh(), o); save(); flash = 'Sicherung eingelesen.'; }
  catch (e) { flash = 'Das ist keine gültige Sicherung.'; }
  render();
}
const ACT = {
  go(id, b) { sw.t0 = 0; if (id === 'test') return go('test', {}); if (id === 'edit') return go('edit', b.dataset.ex || null); go(id); },
  preview() { go('preview', planFor(S.history.length)); },
  start() { startRun(arg); },
  starttest() { startRun({ mode: 'test', n: S.history.length, items: [] }); },
  warmmusic() { startWarmMusic(); render(); },
  mprev() { musicStep(-1); },
  mtoggle() { musicStep(0); },
  mnext() { musicStep(1); },
  testbeep() { unlockAudio(); [0, 1, 2].forEach(i => beep(TONE.tick, 0.18, i)); beep(TONE.work, 0.45, 3); },
  resume() { const c = S.current; if (c.stage === 'feedback') return go('feedback', { plan: c.plan, easy: [], hard: [] }); startRun(c.plan, c.stage, c.m); },
  discard() { S.current = null; save(); render(); },
  skiptest() { S.testSkip = S.history.length; save(); render(); },
  quit() { stopWarmMusic(); persist(); go('home'); },
  next() { nextStage(); },
  stretchnext() { if (run.m.i >= D.stretches.length - 1) return nextStage(); enterStage('cool', { i: run.m.i + 1 }); },
  pause() {
    if (run.paused == null) run.paused = remaining(); else { run.end = Date.now() + run.paused * 1000; run.paused = null; }
    if (run.stage === 'warmup' && warmMusic.state === 'on' && !warmMusic.paused) {
      run.paused == null ? SPOTIFY.resume() : SPOTIFY.pause();
      now = Object.assign(now, { pos: songPos() * now.dur, at: Date.now(), playing: run.paused == null });
    }
    render();
  },
  warmnext() { warmStep(1); },
  warmprev() { warmStep(-1); },
  skipphase() { advance(1); },
  prevphase() { advance(-1); },
  emomdone() { run.m.done = true; persist(); render(); },
  amrapstart() { run.m.phase = 'work'; setTimer(modeParams('amrap').minutes * 60); beep(TONE.work, 0.45); persist(); render(); },
  amrapend() { amrapEnd(); },
  round() { run.m.rounds[run.m.block]++; persist(); render(); },
  roll() {
    const m = run.m; if (!m.left.length) m.left = run.plan.items.map((_, i) => i);
    const k = Math.floor(Math.random() * m.left.length); m.cur = m.left.splice(k, 1)[0]; m.die = 1 + Math.floor(Math.random() * 6); m.phase = 'set'; run.total = 0; run.paused = null;
    persist(); render(); window.scrollTo(0, 0);
  },
  holdtimer(id) { setTimer(Number(id)); beep(TONE.work, 0.45); render(); },
  setdone() {
    const m = run.m; m.done++;
    if (m.done >= run.plan.items.length * modeParams('wuerfel').rounds) return nextStage();
    m.phase = 'rest'; setTimer(modeParams('wuerfel').rest); persist(); render(); window.scrollTo(0, 0);
  },
  async song(id) {
    const s = tracks[id];
    try { await SPOTIFY.play(s.uri); run.m.playing = true; run.m.song = s.name; run.m.idx = Number(id); resetSong(s.name); persist(); render(); window.scrollTo(0, 0); }
    catch (e) { openSheet(`<h2>Song startet nicht</h2><p>${esc(e.message)}</p><a class="btn wide" href="https://open.spotify.com/track/${esc(s.id)}" target="_blank" rel="noopener">Song in Spotify öffnen</a><button class="btn wide" data-act="tabatago">Mein Song läuft, los</button>`); }
  },
  tabatago() { $sheet.hidden = true; run.m.playing = true; run.m.song = ''; persist(); render(); window.scrollTo(0, 0); },
  tabatadone() { if (SPOTIFY.connected()) SPOTIFY.pause(); if (run.m.t >= tabataPairs(run.plan.items).length - 1) return nextStage(); run.m = { t: run.m.t + 1, playing: false, song: '' }; persist(); render(); window.scrollTo(0, 0); },
  rate(id, b) {
    const kind = b.dataset.kind, other = kind === 'easy' ? 'hard' : 'easy', a = arg[kind];
    if (a.includes(id)) a.splice(a.indexOf(id), 1); else { a.push(id); arg[other] = arg[other].filter(x => x !== id); }
    document.querySelectorAll('[data-act="rate"]').forEach(c => c.setAttribute('aria-pressed', arg[c.dataset.kind].includes(c.dataset.id)));
  },
  finish() {
    const p = arg.plan, changes = [];
    p.items.forEach(it => {
      const ex = byId(it.id), max = ex.levels.length;
      let delta = arg.easy.includes(it.id) ? 1 : arg.hard.includes(it.id) ? -1 : 0, plus = 0;
      if (!delta) {
        plus = (S.prog[it.id] || 0) + 1;
        if (plus >= D.progression.sessions) { if (it.level < max) { delta = 1; plus = 0; } else plus = D.progression.sessions; }
      }
      S.prog[it.id] = plus;
      const lv = Math.min(Math.max(it.level + delta, 1), max);
      if (lv !== it.level) { S.levels[it.id] = lv; changes.push(`${ex.name}: Stufe ${it.level} → ${lv}`); }
    });
    S.history.push({ date: today(), mode: p.mode, items: p.items.map(i => ({ id: i.id, level: i.level })), easy: arg.easy, hard: arg.hard, rounds: p.rounds });
    S.current = null; save();
    flash = 'Training gespeichert.' + (changes.length ? ' ' + changes.join(', ') : '');
    go('home');
  },
  stopwatch(id, b) {
    if (sw.t0 && sw.key === id) { sw.t0 = 0; b.textContent = 'Stoppuhr starten'; return; }
    unlockAudio(); keepAwake(true); sw.t0 = Date.now(); sw.key = id;
    document.querySelectorAll('[data-act="stopwatch"]').forEach(x => x.textContent = 'Stoppuhr starten'); b.textContent = 'Stopp';
  },
  savetest() {
    sw.t0 = 0;
    if (!Object.values(arg).some(v => v !== '')) { openSheet('<h2>Noch nichts eingetragen</h2><p>Trag mindestens einen Wert ein.</p>'); return; }
    S.tests.push(Object.assign({ date: today(), after: S.history.length }, arg)); save(); flash = 'Test gespeichert.'; go('home');
  },
  saveex(id) {
    const v = n => document.getElementById(n), name = v('f-name').value.trim(), text = v('f-text').value.trim(), labels = v('f-levels').value.split('\n').map(x => x.trim()).filter(Boolean);
    if (!name || !labels.length) { openSheet('<h2>Es fehlt etwas</h2><p>Name und mindestens eine Stufe eintragen.</p>'); return; }
    const own = S.custom.find(c => c.id === id);
    if (own) Object.assign(own, { name, text, labels });
    else if (id) S.edits[id] = { name, text, labels: labels.slice(0, byId(id).levels.length) };
    else S.custom.push({ id: 'eigen_' + Date.now(), name, text, labels, cat: v('f-cat').value, hold: v('f-hold').checked });
    save(); go('catalog');
  },
  delex(id) { S.custom = S.custom.filter(c => c.id !== id); delete S.levels[id]; delete S.off[id]; save(); go('catalog'); },
  resetex(id) { delete S.edits[id]; save(); go('catalog'); },
  splogin() {
    if (!S.settings.clientId.trim()) { openSheet('<h2>Client-ID fehlt</h2><p>Erst die Client-ID aus dem Spotify-Dashboard eintragen.</p>'); return; }
    SPOTIFY.login(S.settings.clientId.trim()).catch(e => openSheet(`<h2>Das hat nicht geklappt</h2><p>${esc(e.message)}</p>`));
  },
  splogout() { SPOTIFY.logout(); tracks = null; render(); },
  export() {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' })); a.download = 'fitness-sicherung.json';
    document.body.appendChild(a); a.click(); a.remove();
  },
  copybackup(id, b) { navigator.clipboard.writeText(backup()).then(() => b.textContent = 'Kopiert', () => { document.getElementById('f-import').value = backup(); b.textContent = 'Text steht unten'; }); },
  import() { restore(document.getElementById('f-import').value); },
  reset() { if (arg !== 'reset') { arg = 'reset'; return render(); } S = fresh(); save(); SPOTIFY.logout(); flash = 'Alle Daten gelöscht.'; go('home'); },
  ex(id, b) { showExercise(id, Number(b.dataset.lv)); },
  mode(id) { showMode(id); },
  pausefig(id, b) { b.classList.toggle('paused'); },
  closesheet() { $sheet.hidden = true; $sheet.innerHTML = ''; }
};
document.addEventListener('click', e => {
  if (e.target === $sheet) return ACT.closesheet();
  const b = e.target.closest('[data-act]');
  if (b && ACT[b.dataset.act]) ACT[b.dataset.act](b.dataset.id, b);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$sheet.hidden) ACT.closesheet(); });
document.addEventListener('input', e => { if (e.target.dataset.test) arg[e.target.dataset.test] = e.target.value; });
const CHANGE = {
  mode: el => { arg.mode = el.value; },
  modeon: el => { S.modeOff[el.dataset.id] = !el.checked; },
  modeparam: el => { const k = el.dataset.id; S.modes[k] = Object.assign({}, S.modes[k], { [el.dataset.f]: Math.max(1, Math.round(Number(el.value)) || D.modes[k].fields[el.dataset.f][1]) }); },
  exon: el => { S.off[el.dataset.id] = !el.checked; el.closest('.card').classList.toggle('off', !el.checked); },
  level: el => { S.levels[el.dataset.id] = Number(el.value); delete S.prog[el.dataset.id]; },
  sound: el => { S.settings.sound = el.checked; },
  bands: el => { S.settings.bands = el.value.trim(); },
  playlist: el => { S.settings.playlist = el.value.trim(); tracks = null; trackError = ''; },
  warmPlaylist: el => { S.settings.warmPlaylist = el.value.trim(); },
  clientId: el => { S.settings.clientId = el.value.trim(); }
};
document.addEventListener('change', e => {
  const el = e.target, k = el.dataset.change;
  if (!k) return;
  if (k === 'importfile') { const f = el.files[0]; if (f) f.text().then(restore); return; }
  CHANGE[k](el); save();
  if (k === 'mode') render();
});

render();
SPOTIFY.handleRedirect().then(msg => { if (msg) { flash = msg; go('settings'); } });
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
