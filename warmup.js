// Warm-up: Hula-Hoop, Yoga und Beweglichkeit. Alles leise, ein Fuß bleibt immer am Boden.
// sec = Dauer in Sekunden, half = Ansage zur Halbzeit, skipTabata = entfällt in der Tabata-Einheit (9 statt 10 min), gear = braucht dieses Gerät
(function (root) {
const ik = (x, y, s) => ({ t: [x, y], s });
const ex = (m, t) => ({ m, t });
const an = (a1, a2) => ({ a: [a1, a2] });
const L = (x, y) => ik(x, y, -1);
const K = (at, o) => Object.assign({ at }, o || {});
const cycle = (view, base, keys, dur, o = {}) => Object.assign({ view, base, keys, dur }, o);
// Start -> Ziel, halten, zurück
const flow = (base, end, dur, o = {}) => { const back = {}; for (const k in end) back[k] = base[k]; return cycle('side', base, [K(0), K(0.35, end), K(0.65, end), K(0.95, back), K(1, back)], dur, o); };

// ---------- Ansicht von vorn ----------
const front = { hip: [[112, 112], [128, 112]], sh: [[105, 60], [135, 60]], head: [120, 41], bend: 0,
  armA: ex([96, 86], [94, 112]), armB: ex([144, 86], [146, 112]), legA: ex([109, 154], [106, 196]), legB: ex([131, 154], [134, 196]) };
// Hüfte um dx/dy verschieben, Schultern halten gegen
const sway = (pose, dx, dy = 0) => ({ hip: [[112 + dx, 112 + dy], [128 + dx, 112 + dy]],
  legA: ex([109 + dx / 2, 154], [106, 196]), legB: ex([131 + dx / 2, 154], [134, 196]),
  sh: pose.sh.map(p => [p[0] - dx * 0.3, p[1]]), head: [120 - dx * 0.3, 41] });
const hoopBase = Object.assign({}, front, { armA: ex([80, 74], [70, 50]), armB: ex([160, 74], [170, 50]) });
const hoopAnim = cycle('front', Object.assign({}, hoopBase, sway(hoopBase, 5)),
  [K(0), K(0.25, sway(hoopBase, 0, 2)), K(0.5, sway(hoopBase, -5)), K(0.75, sway(hoopBase, 0, -1)), K(1, sway(hoopBase, 5))], 1.4, { linear: true, hoop: true });
const hips = Object.assign({}, front, { armA: ex([83, 88], [108, 110]), armB: ex([157, 88], [132, 110]) });
const hipAt = (dx, dy) => Object.assign(sway(hips, dx, dy), { armA: ex([83 + dx * 0.4, 88], [108 + dx, 110 + dy]), armB: ex([157 + dx * 0.4, 88], [132 + dx, 110 + dy]) });
const hipAnim = cycle('front', Object.assign({}, hips, hipAt(11, 0)), [K(0), K(0.25, hipAt(0, 5)), K(0.5, hipAt(-11, 0)), K(0.75, hipAt(0, -4)), K(1, hipAt(11, 0))], 3.6, { linear: true });

// Oberkörper um die Hüfte zur Seite neigen
const tilt = deg => { const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
  const p = ([x, y]) => [120 + (x - 120) * c - (y - 112) * s, 112 + (x - 120) * s + (y - 112) * c];
  return { sh: [p([105, 60]), p([135, 60])], head: p([120, 41]), bend: -deg * 0.22, armA: ex(p([101, 32]), p([114, 9])), armB: ex(p([139, 32]), p([126, 9])) }; };
const sideBase = Object.assign({}, front, tilt(0));
const sideAnim = cycle('front', sideBase, [K(0), K(0.22, tilt(-28)), K(0.34), K(0.5, tilt(0)), K(0.72, tilt(28)), K(0.84), K(1, tilt(0))], 8);

const twistMid = { sh: [[105, 60], [135, 60]], armA: ex([84, 82], [112, 78]), armB: ex([156, 82], [128, 78]), head: [120, 41] };
const twistL = { sh: [[113, 62], [127, 58]], armA: ex([92, 74], [68, 68]), armB: ex([98, 84], [76, 78]), head: [117, 41] };
const twistR = { sh: [[113, 58], [127, 62]], armA: ex([142, 84], [164, 78]), armB: ex([148, 74], [172, 68]), head: [123, 41] };
const twistAnim = cycle('front', Object.assign({}, front, twistMid), [K(0), K(0.25, twistL), K(0.5, twistMid), K(0.75, twistR), K(1, twistMid)], 3.6);

// ---------- Ansicht von der Seite ----------
const stand = { hip: [104, 112], torso: 0, sh: [104, 60], head: [104, 41], bend: 0, armA: an(5, 5), armB: an(-3, -3), legA: L(110, 196), legB: L(102, 196) };
const circleAnim = cycle('side', stand, [K(0, { armA: an(0, 0), armB: an(0, 0) }), K(0.25, { armA: an(90, 90), armB: an(90, 90) }),
  K(0.5, { armA: an(180, 180), armB: an(180, 180) }), K(0.75, { armA: an(270, 270), armB: an(270, 270) }), K(1, { armA: an(360, 360), armB: an(360, 360) })], 3, { linear: true });

const upright = Object.assign({}, stand, { armA: ex([106, 88], [108, 116]), armB: ex([103, 88], [102, 116]) });
const halfDown = { hip: [97, 114], sh: [137, 81], head: [151, 96], bend: 13, armA: ex([141, 109], [143, 136]), armB: ex([137, 109], [138, 136]) };
const down = { hip: [94, 118], sh: [129, 156], head: [141, 174], bend: 15, armA: ex([138, 175], [137, 196]), armB: ex([132, 176], [129, 196]), legA: L(110, 196), legB: L(102, 196) };
const rollAnim = cycle('side', upright, [K(0), K(0.22, halfDown), K(0.45, down), K(0.6), K(0.76, halfDown), K(0.95, upright), K(1)], 10, { cap: [[0, 0.45, 'Wirbel für Wirbel'], [0.6, 0.95, 'langsam hoch']] });

// Vierfüßlerstand
const quad = { hip: [88, 154], sh: [140, 150], head: [158, 144], bend: 0, armA: L(144, 196), armB: L(136, 196), legA: ex([92, 196], [50, 196]), legB: ex([86, 196], [44, 196]), toe: [[-8, 3], [-8, 3]] };
const cat = { bend: 16, head: [155, 170] }, cow = { bend: -12, head: [157, 128] };
const catAnim = cycle('side', quad, [K(0), K(0.2, cat), K(0.4), K(0.65, cow), K(0.85), K(1, { bend: 0, head: [158, 144] })], 8, { cap: [[0.05, 0.45, 'ausatmen: Katze'], [0.5, 0.95, 'einatmen: Kuh']] });

const open = { sh: [139, 148], armA: ex([140, 120], [141, 93]), head: [156, 132] };
const thread = { sh: [134, 174], armA: ex([112, 190], [86, 194]), armB: ex([158, 188], [178, 196]), head: [153, 184], bend: 4 };
const quadArms = { armA: ex([148, 173], [144, 196]), armB: ex([140, 173], [136, 196]) };
const threadAnim = cycle('side', Object.assign({}, quad, quadArms), [K(0), K(0.22, open), K(0.34), K(0.62, thread), K(0.8), K(1, Object.assign({ sh: [140, 150], head: [158, 144], bend: 0 }, quadArms))], 9, { cap: [[0.15, 0.36, 'aufdrehen'], [0.55, 0.82, 'durchfädeln']] });

const child = { hip: [80, 174], sh: [130, 184], head: [149, 189], bend: 9, armA: ex([156, 194], [184, 196]), armB: ex([152, 194], [178, 196]), legA: ex([122, 196], [80, 196]), legB: ex([116, 196], [74, 196]), toe: [[-8, 3], [-8, 3]] };
const childAnim = cycle('side', child, [K(0), K(0.5, { bend: 14, hip: [82, 172] }), K(1, { bend: 9, hip: [80, 174] })], 6, { cap: [[0, 1, 'ruhig atmen']] });

const prone = { hip: [108, 190], sh: [159, 183], head: [178, 178], bend: 0, armA: ex([146, 196], [172, 196]), armB: ex([142, 196], [168, 196]), legA: ex([66, 193], [26, 196]), legB: ex([62, 193], [22, 196]), toe: [[-9, 3], [-9, 3]] };
const sphinx = { sh: [153, 167], head: [169, 153], bend: -8, armA: ex([155, 194], [183, 196]), armB: ex([151, 194], [179, 196]) };
const sphinxAnim = flow(prone, sphinx, 7, { cap: [[0.35, 0.65, 'halten, atmen']] });

// Herabschauender Hund, Fersen im Wechsel
const dogA = { hip: [102, 122], sh: [140, 158], head: [149, 177], bend: 0, armA: ex([160, 177], [180, 196]), armB: ex([154, 177], [173, 196]) };
const dogBase = Object.assign({}, dogA, { legA: ex([83, 159], [64, 196]), legB: ex([77, 159], [58, 196]), toe: [[13, 2], [13, 2]] });
const bentA = { legA: ex([97, 160], [67, 188]), toe: [[10, 9], [13, 2]] };
const bentB = { legB: ex([91, 160], [61, 188]), toe: [[13, 2], [10, 9]] };
const flat = { legA: ex([83, 159], [64, 196]), legB: ex([77, 159], [58, 196]), toe: [[13, 2], [13, 2]] };
const dogAnim = cycle('side', dogBase, [K(0), K(0.22, bentA), K(0.32), K(0.5, flat), K(0.72, bentB), K(0.82), K(1, flat)], 5);

// Tiefer Ausfallschritt mit Aufdrehen
const lunge = { hip: [103, 160], sh: [150, 143], head: [168, 136], bend: 0, armA: ex([153, 170], [156, 196]), armB: ex([147, 170], [150, 196]),
  legA: ex([144, 158], [146, 196]), legB: ex([66, 178], [28, 192]), toe: [[13, 2], [5, 8]] };
const up = { armA: ex([148, 115], [146, 88]), head: [166, 127] };
const lungeAnim = cycle('side', lunge, [K(0), K(0.15), K(0.4, up), K(0.75), K(0.95, { armA: ex([153, 170], [156, 196]), head: [168, 136] }), K(1)], 8, { cap: [[0.4, 0.75, 'Brust öffnen']] });

// Beinpendel mit Hand an der Wand
const wallStand = Object.assign({}, stand, { armA: ex([128, 80], [152, 70]), armB: an(0, 0), legB: L(106, 196) });
const front1 = { legA: an(48, 40) }, back1 = { legA: an(-28, -52) };
const pendAnim = cycle('side', Object.assign({}, wallStand, front1), [K(0), K(0.5, back1), K(1, front1)], 2.6, { wall: 154 });

// Marschieren mit Kniehub
const straightA = ex([107, 154], [110, 196]), straightB = ex([103, 154], [102, 196]);
const marchA = { legA: ex([145, 115], [143, 157]), legB: straightB, armA: an(-35, 10), armB: an(45, 100), hip: [104, 111] };
const marchB = { legB: ex([145, 115], [143, 157]), legA: straightA, armB: an(-35, 10), armA: an(45, 100), hip: [104, 111] };
const down2 = { legA: straightA, legB: straightB, armA: an(5, 20), armB: an(-3, 12), hip: [104, 112] };
const marchAnim = cycle('side', Object.assign({}, stand, down2), [K(0), K(0.25, marchA), K(0.5, down2), K(0.75, marchB), K(1, down2)], 1.6);

const w = (id, name, sec, text, anim, o = {}) => Object.assign({ id, name, sec, text, anim }, o);
const list = [
  w('hoop_links', 'Hula-Hoop linksherum', 60, 'Reifen an die Taille, ein Fuß leicht vorn. Kleine, gleichmäßige Hüftbewegung, Bauch angespannt. Auf der Matte stehen, falls er fällt.', hoopAnim, { gear: 'hoop' }),
  w('hoop_rechts', 'Hula-Hoop rechtsherum', 60, 'Jetzt die andere Richtung. Ruhig bleiben, das Tempo kommt von allein.', hoopAnim, { gear: 'hoop' }),
  w('armkreisen', 'Armkreisen', 30, 'Gestreckte Arme groß kreisen, Schultern weg von den Ohren.', circleAnim, { half: 'Richtung wechseln' }),
  w('hueftkreisen', 'Hüftkreisen', 30, 'Hände an die Hüfte, große ruhige Kreise mit dem Becken.', hipAnim, { half: 'Richtung wechseln' }),
  w('seitneige', 'Seitneige im Stand', 30, 'Arme über den Kopf, lang machen und im Wechsel zur Seite neigen. Nicht nach vorn kippen.', sideAnim),
  w('rumpfdrehen', 'Rumpfdrehen im Stand', 30, 'Arme vor der Brust, locker nach links und rechts drehen. Die Hüfte bleibt ruhig.', twistAnim),
  w('abrollen', 'Rückenabrollen', 30, 'Kinn zur Brust und Wirbel für Wirbel nach unten rollen, Knie leicht gebeugt. Langsam wieder aufrollen.', rollAnim, { skipTabata: true }),
  w('katzekuh', 'Katze-Kuh', 30, 'Vierfüßlerstand. Rücken rund machen und ausatmen, dann sanft durchhängen lassen und einatmen.', catAnim),
  w('nadeloehr', 'Nadelöhr', 60, 'Vierfüßlerstand. Einen Arm nach oben aufdrehen, dann unter dem Körper durchschieben und die Schulter ablegen.', threadAnim, { half: 'Seite wechseln' }),
  w('kind', 'Kindhaltung', 30, 'Gesäß zu den Fersen, Arme lang nach vorn, Stirn ablegen.', childAnim, { skipTabata: true }),
  w('sphinx', 'Sphinx', 30, 'Bauchlage, auf die Unterarme stützen, Brust nach vorn oben. Schultern locker, Becken bleibt liegen.', sphinxAnim),
  w('hund', 'Herabschauender Hund', 30, 'Gesäß hoch, Rücken lang. Im Wechsel ein Knie beugen und die andere Ferse Richtung Boden schieben.', dogAnim),
  w('ausfall_dreh', 'Tiefer Ausfallschritt mit Aufdrehen', 60, 'Großer Schritt, Hände neben den vorderen Fuß. Den Arm auf der Seite des vorderen Beins nach oben öffnen. Hinteres Knie darf am Boden sein.', lungeAnim, { half: 'Seite wechseln' }),
  w('beinpendel', 'Beinpendel', 60, 'Eine Hand an die Wand, freies Bein locker vor und zurück schwingen. Oberkörper bleibt aufrecht.', pendAnim, { half: 'Seite wechseln' }),
  w('marsch', 'Marschieren mit Kniehub', 30, 'Auf der Stelle gehen, Knie hoch, Arme mitnehmen. Leise aufsetzen.', marchAnim)
];
root.WARMUP = list;
if (typeof module !== 'undefined') module.exports = list;
})(typeof window !== 'undefined' ? window : globalThis);
