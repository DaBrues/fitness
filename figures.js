// Animationsbibliothek: Strichfiguren für alle Übungen. Wird später von der Trainings-App mitbenutzt.
(function (root) {
const LEN = { arm: [28, 28], leg: [42, 42], torso: 52, neck: 19 };
const R = Math.PI / 180;
const lerp = (a, b, u) => a + (b - a) * u;
function mix(a, b, u) {
  if (typeof a === 'number') return lerp(a, b, u);
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], u));
  if (a && typeof a === 'object') { const o = {}; for (const k in a) o[k] = k === 's' ? a[k] : mix(a[k], b[k] === undefined ? a[k] : b[k], u); return o; }
  return a;
}
function limb(root, spec, len) {
  const [l1, l2] = len;
  if (spec.a) { const [a1, a2] = spec.a; const m = [root[0] + l1 * Math.sin(a1 * R), root[1] + l1 * Math.cos(a1 * R)];
    return [root, m, [m[0] + l2 * Math.sin(a2 * R), m[1] + l2 * Math.cos(a2 * R)]]; }
  if (spec.m) return [root, spec.m, spec.t];
  const dx = spec.t[0] - root[0], dy = spec.t[1] - root[1], ang = Math.atan2(dy, dx);
  const d = Math.max(0.5, Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01));
  const A = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))));
  const th = ang + spec.s * A;
  return [root, [root[0] + l1 * Math.cos(th), root[1] + l1 * Math.sin(th)], [root[0] + d * Math.cos(ang), root[1] + d * Math.sin(ang)]];
}
const pair = p => Array.isArray(p[0]) ? p : [p, p];
function solve(p) {
  const hips = pair(p.hip);
  const sh = p.sh ? pair(p.sh) : (() => { const h = hips[0], t = (p.torso || 0) * R; const s = [h[0] + LEN.torso * Math.sin(t), h[1] - LEN.torso * Math.cos(t)]; return [s, s]; })();
  const mid = (a) => [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2];
  const ms = mid(sh), mh = mid(hips);
  let head = p.head;
  if (!head) { const dx = ms[0] - mh[0], dy = ms[1] - mh[1], d = Math.hypot(dx, dy) || 1; head = [ms[0] + dx / d * LEN.neck, ms[1] + dy / d * LEN.neck]; }
  const j = { sh, hips, ms, mh, head };
  j.armA = limb(sh[0], p.armA, LEN.arm); j.armB = limb(sh[1], p.armB, LEN.arm);
  j.legA = limb(hips[0], p.legA, LEN.leg); j.legB = limb(hips[1], p.legB, LEN.leg);
  return j;
}
function poseAt(spec, u) {
  const k = spec._keys || (spec._keys = spec.keys.reduce((acc, cur) => { acc.push(Object.assign({}, acc[acc.length - 1] || spec.base, cur)); return acc; }, []));
  let i = 0; while (i < k.length - 2 && u > k[i + 1].at) i++;
  const a = k[i], b = k[i + 1];
  let v = Math.max(0, Math.min(1, (u - a.at) / ((b.at - a.at) || 1)));
  if (!spec.linear) v = v * v * (3 - 2 * v);
  const out = {};
  for (const key in a) out[key] = key === 'at' ? v : mix(a[key], b[key] === undefined ? a[key] : b[key], v);
  return out;
}
const f = n => Math.round(n * 10) / 10;
const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map(p => f(p[0]) + ',' + f(p[1])).join(' ')}"/>`;
function bell(p, view) {
  if (view === 'front') return `<line class="bar" x1="${f(p[0] - 9)}" y1="${f(p[1])}" x2="${f(p[0] + 9)}" y2="${f(p[1])}"/><line class="plate" x1="${f(p[0] - 9)}" y1="${f(p[1] - 6)}" x2="${f(p[0] - 9)}" y2="${f(p[1] + 6)}"/><line class="plate" x1="${f(p[0] + 9)}" y1="${f(p[1] - 6)}" x2="${f(p[0] + 9)}" y2="${f(p[1] + 6)}"/>`;
  return `<circle class="weight" cx="${f(p[0])}" cy="${f(p[1])}" r="7"/>`;
}
function point(j, ref) {
  if (Array.isArray(ref)) return ref;
  const map = { handA: j.armA[2], handB: j.armB[2], footA: j.legA[2], footB: j.legB[2], kneeA: j.legA[1], kneeB: j.legB[1], sh: j.ms, hip: j.mh, head: j.head };
  const [name, dx, dy] = ref.split(':');
  return [map[name][0] + (+dx || 0), map[name][1] + (+dy || 0)];
}
function render(spec, u) {
  if (spec.views) {
    // zusammengesetzte Darstellung: oben Draufsicht, unten Seitenansicht, Kopf jeweils links
    const o = ['<rect class="mat" x="44" y="6" width="152" height="94" rx="10"/><line class="floor" x1="6" y1="200" x2="234" y2="200"/>'];
    spec.views.forEach(v => o.push(`<g transform="${v.transform}">${render(v.spec, u)}</g><text class="note" x="6" y="${v.y}">${v.label}</text>`));
    (spec.cap || []).forEach(c => { if (u >= c[0] && u <= c[1]) o.push(`<text class="cap" x="236" y="14" text-anchor="end">${c[2]}</text>`); });
    return o.join('');
  }
  const p = poseAt(spec, u), j = solve(p), side = spec.view === 'side', out = [];
  (spec.boxes || []).forEach(b => out.push(`<rect class="box" x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${b[3]}" rx="4"/>`));
  if (spec.mat) out.push(`<rect class="mat" x="60" y="14" width="120" height="196" rx="10"/>`);
  if (spec.floor !== false && !spec.mat) out.push(`<line class="floor" x1="6" y1="200" x2="234" y2="200"/>`);
  if (spec.wall) out.push(`<line class="floor" x1="${spec.wall}" y1="20" x2="${spec.wall}" y2="200"/>`);
  const toes = p.toe ? pair(p.toe) : [[13, 2], [13, 2]];
  const leg = (l, t, cls) => line(spec.view === 'side' ? l.concat([[l[2][0] + t[0], l[2][1] + t[1]]]) : l, cls);
  const head = `<circle class="head" cx="${f(j.head[0])}" cy="${f(j.head[1])}" r="11"/>`;
  // Rücken rund (bend > 0) oder hohl (bend < 0)
  const torso = () => { if (!p.bend) return line([j.mh, j.ms], 'body');
    const dx = j.ms[0] - j.mh[0], dy = j.ms[1] - j.mh[1], d = Math.hypot(dx, dy) || 1;
    const c = [(j.mh[0] + j.ms[0]) / 2 + dy / d * 2 * p.bend, (j.mh[1] + j.ms[1]) / 2 - dx / d * 2 * p.bend];
    return `<path class="body" d="M${f(j.mh[0])},${f(j.mh[1])} Q${f(c[0])},${f(c[1])} ${f(j.ms[0])},${f(j.ms[1])}"/>`; };
  // Hula-Hoop: hintere Hälfte vor der Figur zeichnen, vordere danach
  const hoop = front => { const cx = j.mh[0] + 9 * Math.cos(2 * Math.PI * u), cy = j.mh[1] - 5 + 3 * Math.sin(2 * Math.PI * u);
    return `<path class="hoop" d="M${f(cx - 38)},${f(cy)} A38,11 0 0 ${front ? 0 : 1} ${f(cx + 38)},${f(cy)}"/>`; };
  if (spec.hoop) out.push(hoop(false));
  const bands = () => (spec.bands || []).forEach(b => out.push(line(b.map(r => point(j, r)), spec.thick ? 'band thick' : 'band')));
  if (spec.bandsBehind) bands();
  if (side) {
    out.push(leg(j.legB, toes[1], 'far'), line(j.armB, spec.markArms ? 'arm faded' : 'far'));
    if (spec.bells === 2 || spec.bells === 'B') out.push(bell(j.armB[2], 'side'));
    out.push(torso(), head, leg(j.legA, toes[0], 'body'), line(j.armA, spec.markArms ? 'arm' : 'body'));
  } else {
    out.push(torso(), line(j.sh, 'body'), line(j.hips, 'body'), head,
      line(j.legA, 'body'), line(j.legB, 'body'), line(j.armA, spec.markArms ? 'arm' : 'body'), line(j.armB, spec.markArms ? 'arm' : 'body'));
  }
  if (!spec.bandsBehind) bands();
  if (spec.hoop) out.push(hoop(true));
  if (spec.bells) {
    if (spec.bells === 'both') out.push(bell([(j.armA[2][0] + j.armB[2][0]) / 2, (j.armA[2][1] + j.armB[2][1]) / 2], spec.view === 'top' ? 'front' : spec.view));
    else if (spec.bells !== 'B') { out.push(bell(j.armA[2], spec.view)); if (!side) out.push(bell(j.armB[2], spec.view)); }
  }
  (spec.dots || []).forEach(d => { const q = point(j, d); out.push(`<circle class="heel" cx="${f(q[0])}" cy="${f(q[1])}" r="5"/>`); });
  (spec.cap || []).forEach(c => { if (u >= c[0] && u <= c[1]) out.push(`<text class="cap" x="232" y="16" text-anchor="end">${c[2]}</text>`); });
  return out.join('');
}
root.FIG = { render };
if (typeof module !== 'undefined') module.exports = root.FIG;
})(typeof window !== 'undefined' ? window : globalThis);
