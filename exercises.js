// Alle Übungen mit Stufen: Bewegungsdaten und Kurzbeschreibungen.
(function (root) {
const ik = (x, y, s) => ({ t: [x, y], s });
const ex = (m, t) => ({ m, t });
const an = (a1, a2) => ({ a: [a1, a2] });
const L = (x, y) => ik(x, y, -1), A = (x, y) => ik(x, y, 1);
const K = (at, o) => Object.assign({ at }, o || {});
// rep: Start, Bewegung (bis t1), halten (bis t2), zurück (bis t3)
function rep(base, end, t1 = 0.4, t2 = 0.52, t3 = 0.9) {
  const back = {}; for (const k in end) back[k] = base[k];
  return [K(0), K(t1, end), K(t2, end), K(t3, back), K(1, back)];
}
// Bewegungs-Spezifikation aus Grundpose und Endpose
const mv = (base, end, o = {}) => Object.assign({ view: 'side', dur: 4, base, keys: rep(base, end, ...(o.t || [])) }, o);
const ky = (base, keys, o = {}) => Object.assign({ view: 'side', dur: 4, base, keys }, o);
// Variante einer Spezifikation
const v = (spec, o) => Object.assign({}, spec, o);
// Haltephase anzeigen: längere Dauer, Einblendung
const hold = (base, end, text, o = {}) => mv(base, end, Object.assign({ dur: 7, t: [0.22, 0.8, 0.96], cap: [[0.22, 0.8, text]] }, o));
const slowDown = (base, end, text, o = {}) => mv(base, end, Object.assign({ dur: 6, t: [0.55, 0.66, 0.9], cap: [[0.02, 0.55, text]] }, o));
const list = [];
const lv = (label, anim) => ({ label, anim });
function add(id, cat, name, text, levels) { list.push({ id, cat, name, text, levels }); }

const front = { hip: [[112, 112], [128, 112]], sh: [[105, 60], [135, 60]], head: [120, 41],
  armA: ex([96, 86], [94, 112]), armB: ex([144, 86], [146, 112]), legA: ex([109, 154], [106, 196]), legB: ex([131, 154], [134, 196]) };
const stand = { hip: [104, 112], torso: 0, armA: A(108, 114), armB: A(104, 114), legA: L(110, 196), legB: L(102, 196) };

// ================= Knie & Waden
const sqEnd = { hip: [78, 162], torso: 35, armA: A(163, 120), armB: A(160, 118) };
const sqHalf = { hip: [89, 137], torso: 26, armA: A(166, 100), armB: A(163, 98) };
const sqDbEnd = { hip: [78, 162], torso: 35, armA: A(112, 166), armB: A(106, 165) };
add('kniebeuge', 'Knie & Waden', 'Kniebeuge', 'Füße schulterbreit, Gesäß nach hinten unten führen. Fersen bleiben am Boden, Knie zeigen Richtung Zehen.', [
  lv('Halbe Tiefe', mv(stand, sqHalf, { dur: 3.5 })),
  lv('Volle Tiefe', mv(stand, sqEnd)),
  lv('Mit Hanteln, 3 s absenken', slowDown(stand, sqDbEnd, '3 s ab', { bells: 2 })),
  lv('Hanteln, 3 s ab + 3 s unten halten', mv(stand, sqDbEnd, { bells: 2, dur: 8, t: [0.4, 0.8, 0.96], cap: [[0.02, 0.4, '3 s ab'], [0.4, 0.8, '3 s halten']] }))
]);

const lg0 = { hip: [128, 112], torso: 0, armA: A(134, 112), armB: A(128, 112), legA: L(132, 196), legB: L(124, 196), toe: [[13, 2], [13, 2]] };
const lunge = (aT, aM, aB, aS) => [K(0, { armA: aS }), K(0.18, { hip: [114, 122], legB: L(84, 184), toe: [[13, 2], [11, 8]], armA: aM }),
  K(0.42, { hip: [94, 152], torso: 4, legB: L(52, 186), toe: [[13, 2], [9, 11]], armA: aB }), K(0.58),
  K(0.8, { hip: [114, 122], torso: 0, legB: L(84, 184), toe: [[13, 2], [11, 8]], armA: aM }), K(0.95, { hip: [128, 112], legB: L(124, 196), toe: [[13, 2], [13, 2]], armA: aS }), K(1)];
const lgFree = ky(lg0, lunge(0, lg0.armA, lg0.armA, lg0.armA), { dur: 4.5 });
const lgWall = ky(Object.assign({}, lg0, { armA: A(149, 76) }), lunge(0, A(149, 86), A(148, 110), A(149, 76)), { dur: 4.5, wall: 151 });
const lgDbBase = Object.assign({}, lg0, { armA: A(132, 114), armB: A(126, 114) });
const lgDb = ky(lgDbBase, [K(0), K(0.18, { hip: [114, 122], legB: L(84, 184), toe: [[13, 2], [11, 8]], armA: A(118, 124), armB: A(112, 124) }),
  K(0.42, { hip: [94, 152], torso: 4, legB: L(52, 186), toe: [[13, 2], [9, 11]], armA: A(102, 154), armB: A(96, 154) }), K(0.58),
  K(0.8, { hip: [114, 122], torso: 0, legB: L(84, 184), toe: [[13, 2], [11, 8]], armA: A(118, 124), armB: A(112, 124) }), K(0.95, { hip: [128, 112], legB: L(124, 196), toe: [[13, 2], [13, 2]], armA: A(132, 114), armB: A(126, 114) }), K(1)], { dur: 4.5, bells: 2 });
// Bulgarischer Split Squat: hinterer Fuß liegt auf Stuhl oder Sofa
const bss = { hip: [103, 118], torso: 6, armA: A(110, 120), armB: A(104, 120), legA: L(134, 196), legB: L(52, 160), toe: [[13, 2], [-10, 4]] };
add('ausfallschritt', 'Knie & Waden', 'Ausfallschritt rückwärts', 'Großer Schritt leise nach hinten, hinteres Knie Richtung Boden. Oberkörper aufrecht, über die vordere Ferse zurückdrücken, Seite wechseln.', [
  lv('Mit Halt an Wand oder Möbel', lgWall),
  lv('Frei', lgFree),
  lv('Mit Hanteln', lgDb),
  lv('Bulgarisch: hinterer Fuß erhöht', mv(bss, { hip: [92, 152], torso: 14, armA: A(110, 154), armB: A(104, 154) }, { bells: 2, boxes: [[28, 166, 38, 34]] }))
]);

const ws0 = { hip: [68, 125], head: [74, 54], torso: 0, armA: A(84, 123), armB: A(80, 121), legA: L(110, 196), legB: L(104, 196) };
const wsAt = (y, o) => Object.assign({ hip: [68, y], head: [74, y - 71], armA: A(86, y - 2), armB: A(82, y - 4) }, o);
const wsHigh = wsAt(137), wsDeep = wsAt(154);
const wsW = { wall: 63, dur: 7 };
const wsMarch = ky(Object.assign({}, ws0, wsDeep, { legA: ex([110, 154], [110, 196]), legB: ex([106, 154], [104, 196]) }),
  [K(0), K(0.12), K(0.3, { legA: ex([110, 154], [150, 162]) }), K(0.42), K(0.55, { legA: ex([110, 154], [110, 196]) }), K(0.73, { legB: ex([106, 154], [146, 162]) }), K(0.85), K(1, { legB: ex([106, 154], [104, 196]) })], { wall: 63, dur: 6 });
add('wandsitz', 'Knie & Waden', 'Wandsitz', 'Rücken flach an die Wand, Knie über den Fersen, ruhig weiteratmen.', [
  lv('Hoch halten', mv(ws0, wsHigh, Object.assign({ t: [0.2, 0.8, 0.96], cap: [[0.2, 0.8, 'halten']] }, wsW))),
  lv('Tief (90°), dann höher', ky(ws0, [K(0), K(0.15, wsDeep), K(0.55, wsDeep), K(0.65, wsHigh), K(0.9, wsHigh), K(1, wsAt(125, { head: [74, 54], armA: A(84, 123), armB: A(80, 121) }))], { wall: 63, dur: 9, cap: [[0.15, 0.55, '20 s tief'], [0.65, 0.9, 'höher weiter']] })),
  lv('Durchgehend 90°', mv(ws0, wsDeep, Object.assign({ t: [0.15, 0.85, 0.97], cap: [[0.15, 0.85, 'halten']] }, wsW))),
  lv('90°, Beine abwechselnd strecken', wsMarch)
]);

const calfS = { hip: [108, 113], torso: 0, armA: A(161, 78), armB: A(104, 114), legA: L(110, 196), legB: L(104, 196), toe: [13, 2] };
const calfE = { hip: [113, 103], armA: A(161, 75), legA: L(114, 186), legB: L(108, 186), toe: [9, 12] };
const calfF = Object.assign({}, calfS, { armA: A(116, 110), armB: A(110, 110) });
const calfFE = { hip: [113, 103], armA: A(121, 100), armB: A(115, 100), legA: L(114, 186), legB: L(108, 186), toe: [9, 12] };
const calf1 = Object.assign({}, calfS, { legB: ex([109, 154], [76, 172]), toe: [[13, 2], [-4, 11]] });
const calf1D = { armB: A(94, 112) };
const calf1E = { hip: [113, 103], armA: A(161, 75), legA: L(114, 186), legB: ex([115, 145], [82, 162]), toe: [[9, 12], [-4, 11]] };
add('wadenheben', 'Knie & Waden', 'Wadenheben', 'Langsam auf die Ballen hochdrücken und leise absenken, ohne die Fersen aufzuschlagen.', [
  lv('Beidbeinig mit Wandhalt', mv(calfS, calfE, { wall: 166, dur: 3 })),
  lv('Beidbeinig frei, 2 s oben', hold(calfF, calfFE, '2 s halten', { dur: 5, t: [0.25, 0.7, 0.95], cap: [[0.25, 0.7, '2 s halten']] })),
  lv('Einbeinig mit Wandhalt', mv(calf1, calf1E, { wall: 166, dur: 3.5 })),
  lv('Einbeinig mit Hantel, 3 s absenken', ky(Object.assign({}, calf1, calf1D), [K(0), K(0.2, Object.assign({}, calf1E, { armB: A(98, 103) })), K(0.35), K(0.9, { hip: [108, 113], armA: A(161, 78), armB: A(104, 114), legA: L(110, 196), legB: ex([109, 154], [76, 172]), toe: [[13, 2], [-4, 11]], armB: calf1D.armB }), K(1)], { wall: 166, dur: 5, bells: 'B', cap: [[0.35, 0.9, '3 s ab']] }))
]);

// ================= Hüfte
const br = { hip: [120, 188], sh: [68, 188], head: [49, 186], armA: ex([93, 196], [118, 195]), armB: ex([90, 194], [114, 193]), legA: L(160, 196), legB: L(152, 196) };
const brUp = { hip: [113, 163] };
const br1 = Object.assign({}, br, { legA: ex([152, 161], [184, 134]), legB: L(158, 196) });
const br1Up = { hip: [113, 163], legA: ex([150, 142], [186, 121]) };
// Schultern auf Sofakante
const brS = { hip: [113, 186], sh: [70, 152], head: [52, 145], armA: ex([92, 168], [112, 180]), armB: ex([89, 166], [109, 178]), legA: ex([148, 163], [180, 140]), legB: L(160, 196), toe: [[6, -11], [13, 2]] };
const brSUp = { hip: [121, 154], legA: ex([163, 153], [205, 152]), armA: ex([94, 158], [118, 154]), armB: ex([91, 156], [115, 152]) };
add('bridge', 'Hüfte', 'Glute Bridge', 'Rückenlage, Füße hüftbreit nah am Gesäß. Hüfte heben, bis Knie, Hüfte und Schultern eine Linie bilden, langsam senken.', [
  lv('Beidbeinig', mv(br, brUp)),
  lv('Mit Band über der Hüfte', mv(br, brUp, { bands: [['handA', 'hip:0:-7', 'handB']] })),
  lv('Einbeinig', mv(br1, br1Up)),
  lv('Einbeinig, Schultern auf Sofakante', mv(brS, brSUp, { boxes: [[30, 158, 46, 42]] }))
]);

const gm0 = { hip: [108, 112], torso: 0, armA: A(118, 74), armB: A(114, 74), legA: L(112, 196), legB: L(104, 196) };
const gmE = { hip: [89, 118], torso: 72, armA: A(150, 118), armB: A(146, 118) };
const rdl = { hip: [104, 112], torso: 0, armA: A(107, 115), armB: A(103, 114), legA: L(108, 196), legB: an(0, 0), toe: [[13, 2], [12, 3]] };
const rdlE = { hip: [100, 115], torso: 78, armA: A(151, 158), armB: A(147, 157), legB: an(-84, -84), toe: [[13, 2], [-2, 13]] };
add('hueftbeuge', 'Hüfte', 'Hüftbeuge', 'Knie leicht gebeugt, Gesäß weit nach hinten schieben, Rücken bleibt gerade. Über die Hüfte wieder aufrichten.', [
  lv('Good Morning ohne Gewicht', mv(gm0, gmE)),
  lv('Good Morning mit Band', mv(gm0, gmE, { bands: [['footA:6:3', 'handA', 'sh:-6:-6']] })),
  lv('Einbeiniges Kreuzheben mit Hantel', mv(rdl, rdlE, { bells: 1 })),
  lv('Einbeinig, 2 Hanteln, 3 s absenken', slowDown(rdl, rdlE, '3 s ab', { bells: 2 }))
]);

const lie = { hip: [[122, 187], [122, 185]], sh: [[70, 182], [70, 180]], head: [49, 175], armA: ex([44, 195], [50, 182]), armB: ex([82, 196], [104, 196]), legA: ex([163, 190], [204, 193]), legB: ex([163, 185], [204, 184]) };
const lieE = { legB: ex([159, 163], [196, 142]) };
const abS = v(front, { armA: ex([92, 90], [110, 108]), armB: ex([148, 90], [130, 108]) });
const abE = { legB: ex([151, 147], [174, 180]), head: [114, 42], sh: [[99, 61], [129, 61]], armA: ex([87, 90], [110, 108]), armB: ex([143, 90], [130, 108]) };
const ankle = [['footA', 'footB']];
add('abspreizen', 'Hüfte', 'Beinabspreizen', 'Das obere bzw. freie Bein gestreckt zur Seite führen, Fußspitze zeigt nach vorn, ohne dass der Oberkörper stark kippt.', [
  lv('Liegend', mv(lie, lieE, { view: 'front', dur: 3.5 })),
  lv('Liegend mit Band', mv(lie, lieE, { view: 'front', dur: 3.5, bands: ankle })),
  lv('Stehend mit Band', mv(abS, abE, { view: 'front', dur: 3.5, bands: ankle })),
  lv('Stehend mit Band, 3 s außen halten', hold(abS, abE, '3 s halten', { view: 'front', bands: ankle }))
]);

// ================= Drücken
const wp = { hip: [121, 116], sh: [140, 68], armA: A(195, 74), armB: A(195, 78), legA: L(90, 196), legB: L(84, 196) };
const knTop = { hip: [112, 169], sh: [154, 140], armA: A(154, 196), armB: A(148, 196), legA: ex([78, 193], [44, 170]), legB: ex([74, 193], [40, 172]), toe: [-9, -5] };
const knBot = { hip: [120, 188], sh: [170, 180] };
const zTop = { hip: [119, 158], sh: [168, 140], armA: A(168, 196), armB: A(162, 196), legA: ex([80, 172], [40, 187]), legB: ex([76, 172], [36, 187]), toe: [8, 10] };
const zBot = { hip: [126, 184], sh: [176, 181], legA: ex([83, 186], [41, 189]), legB: ex([79, 186], [37, 189]) };
const nLegs = { armA: A(168, 196), armB: A(162, 196), legA: ex([92, 193], [58, 170]), legB: ex([88, 193], [54, 172]), toe: [-9, -5] };
const nTop = Object.assign({ hip: [126, 169], sh: [168, 140] }, nLegs);
const nBot = Object.assign({ hip: [134, 188], sh: [183, 180] }, nLegs);
const neg = ky(zTop, [K(0), K(0.08), K(0.52, zBot), K(0.64, nBot), K(0.8, nTop), K(0.9, zTop), K(1)], { dur: 6.5, cap: [[0.08, 0.52, '3–4 s ab']] });
// Füße erhöht auf Stuhl
const dTop = { hip: [122, 143], sh: [174, 142], armA: A(174, 196), armB: A(168, 196), legA: ex([81, 147], [39, 151]), legB: ex([77, 148], [35, 153]), toe: [5, 11] };
const dBot = { hip: [128, 166], sh: [179, 178], legA: ex([87, 158], [45, 151]), legB: ex([83, 159], [41, 153]) };
add('liegestuetz', 'Drücken', 'Liegestütz', 'Hände etwas weiter als schulterbreit, Körper in einer geraden Linie. Brust absenken, Ellbogen schräg nach hinten, kraftvoll hochdrücken.', [
  lv('An der Wand', mv(wp, { hip: [136, 124], sh: [166, 82] }, { wall: 200, dur: 3.5 })),
  lv('Auf Knien', mv(knTop, knBot, { dur: 3.5 })),
  lv('Auf Zehen ab, auf Knien hoch', neg),
  lv('Ganz auf Zehen', mv(zTop, zBot, { dur: 3.5 })),
  lv('Füße erhöht (Stuhl oder Sofa)', mv(dTop, dBot, { dur: 3.5, boxes: [[18, 160, 34, 40]] }))
]);

const sit = { hip: [[112, 184], [128, 184]], sh: [[105, 132], [135, 132]], head: [120, 113], legA: ex([78, 188], [132, 196]), legB: ex([162, 188], [108, 196]), armA: ex([86, 152], [88, 124]), armB: ex([154, 152], [152, 124]) };
const sitE = { armA: ex([98, 105], [106, 81]), armB: ex([142, 105], [134, 81]) };
const opS = v(front, { armA: ex([86, 80], [88, 52]), armB: ex([154, 80], [152, 52]) });
const opE = { armA: ex([98, 33], [106, 9]), armB: ex([142, 33], [134, 9]) };
// Pike-Liegestütz
const pk = { hip: [118, 126], sh: [158, 160], head: [176, 172], armA: A(178, 196), armB: A(172, 196), legA: L(72, 196), legB: L(66, 196) };
const pkE = { hip: [124, 130], sh: [166, 176], head: [184, 185] };
add('schulterdruecken', 'Drücken', 'Schulterdrücken', 'Nach oben drücken, bis die Arme fast gestreckt sind, kontrolliert senken. Bauch fest, kein Hohlkreuz.', [
  lv('Hanteln im Sitzen', mv(sit, sitE, { view: 'front', dur: 3.5, bells: 2, mat: false })),
  lv('Hanteln im Stehen', mv(opS, opE, { view: 'front', dur: 3.5, bells: 2 })),
  lv('Auf dem Band stehend', mv(opS, opE, { view: 'front', dur: 3.5, bands: [['footA', 'handA'], ['footB', 'handB']] })),
  lv('Pike-Liegestütz (Hüfte hoch)', mv(pk, pkE, { dur: 3.5 }))
]);

const cp = { hip: [106, 112], torso: 0, armA: A(124, 76), armB: A(120, 74), legA: L(112, 196), legB: L(102, 196) };
const cpS = Object.assign({}, cp, { hip: [106, 115], torso: 8, armA: A(131, 78), armB: A(127, 76), legA: L(134, 196), legB: L(78, 196) });
const cpB = [['sh:-7:12', 'handA:0:4']];
add('brustdruecken', 'Drücken', 'Brustdrücken mit Band', 'Band hinter dem Rücken unter den Achseln entlang, Enden in die Hände. Aus Brusthöhe gerade nach vorn drücken, langsam zurück.', [
  lv('Beidarmig', mv(cp, { armA: A(163, 66), armB: A(159, 63) }, { dur: 3.2, bands: cpB })),
  lv('Schrittstellung, stärkeres Band', mv(cpS, { armA: A(168, 68), armB: A(164, 65) }, { dur: 3.2, bands: cpB, thick: true })),
  lv('Einarmig', mv(cpS, { armA: A(168, 68) }, { dur: 3.2, bands: cpB, thick: true, cap: [[0, 1, 'ein Arm']] }))
]);

// ================= Ziehen
const bo = { hip: [88, 119], torso: 62, armA: A(134, 149), armB: A(130, 148), legA: L(108, 196), legB: L(100, 196) };
const rw = { hip: [80, 190], torso: 2, armA: A(134, 154), armB: A(130, 152), legA: L(159, 190), legB: L(155, 188), toe: [5, -12] };
const rwE = { armA: A(95, 165), armB: A(91, 163), torso: -3 };
const rwB = [['handA', 'footA:5:-9']];
add('rudern', 'Ziehen', 'Rudern', 'Ellbogen eng am Körper nach hinten ziehen, Schulterblätter zusammen, Rücken bleibt gerade.', [
  lv('Vorgebeugt mit Hanteln', mv(bo, { armA: A(108, 118), armB: A(104, 117) }, { dur: 3.5, bells: 2 })),
  lv('Sitzend mit Band', mv(rw, rwE, { dur: 3.5, bands: rwB })),
  lv('Sitzend, 3 s hinten halten', hold(rw, rwE, '3 s halten', { bands: rwB }))
]);

const pa = v(front, { armA: ex([96, 72], [110, 68]), armB: ex([144, 72], [130, 68]) });
const paE = { armA: ex([77, 63], [49, 64]), armB: ex([163, 63], [191, 64]) };
const hands = [['handA', 'handB']];
const d1 = { armA: ex([81, 47], [60, 30]), armB: ex([159, 73], [180, 90]) };
const d2 = { armA: ex([81, 73], [60, 90]), armB: ex([159, 47], [180, 30]) };
add('pullapart', 'Ziehen', 'Pull-Apart', 'Arme fast gestreckt, Band in beiden Händen. Hände weit auseinanderziehen, Schultern unten lassen, langsam zurück.', [
  lv('Leichtes Band', mv(pa, paE, { view: 'front', dur: 3.2, bands: hands })),
  lv('Stärkeres Band', mv(pa, paE, { view: 'front', dur: 3.2, bands: hands, thick: true })),
  lv('Diagonal, abwechselnd', ky(pa, [K(0), K(0.2, d1), K(0.32), K(0.5, { armA: pa.armA, armB: pa.armB }), K(0.7, d2), K(0.82), K(1, { armA: pa.armA, armB: pa.armB })], { view: 'front', dur: 6, bands: hands, thick: true }))
]);

const lt = v(front, { armA: ex([94, 34], [88, 8]), armB: ex([146, 34], [152, 8]) });
const ltE = { armA: ex([80, 74], [70, 48]), armB: ex([160, 74], [170, 48]) };
const kneel = { hip: [[112, 154], [128, 154]], sh: [[105, 102], [135, 102]], head: [120, 83], legA: ex([110, 194], [106, 197]), legB: ex([130, 194], [134, 197]), armA: ex([94, 76], [88, 50]), armB: ex([146, 76], [152, 50]) };
const kneelE = { armA: ex([80, 116], [70, 90]), armB: ex([160, 116], [170, 90]) };
const ltO = { view: 'front', dur: 3.5, bands: hands, bandsBehind: true };
add('latzug', 'Ziehen', 'Latzug über Kopf', 'Band mit gestreckten Armen über dem Kopf. Ellbogen Richtung Rippen ziehen und das Band auseinanderziehen, es läuft hinter dem Kopf.', [
  lv('Leichtes Band', mv(lt, ltE, ltO)),
  lv('Stärkeres Band', mv(lt, ltE, v(ltO, { thick: true }))),
  lv('Kniend, unten halten', hold(kneel, kneelE, '', v(ltO, { thick: true, dur: 6, boxes: [[90, 198, 60, 5]], cap: [[0, 0.22, 'kniend'], [0.22, 0.8, 'kniend, 2 s halten'], [0.8, 1, 'kniend']] })))
]);

// ================= Rumpf
const fpK = { hip: [108, 184], sh: [158, 168], head: [177, 167], armA: ex([158, 196], [186, 197]), armB: ex([154, 195], [182, 196]), legA: ex([69, 196], [38, 174]), legB: ex([65, 196], [34, 175]), toe: [-9, -5] };
const fp = { hip: [108, 174], sh: [158, 168], head: [177, 167], armA: ex([158, 196], [186, 197]), armB: ex([154, 195], [182, 196]), legA: ex([66, 179], [24, 185]), legB: ex([62, 179], [20, 185]), toe: [6, 11] };
const tapA = { armA: A(158, 148) }, tapB = { armB: A(154, 148) };
const legUp = { legA: ex([67, 165], [27, 154]) }, legUpB = { legB: ex([63, 165], [23, 154]) };
add('unterarmstuetz', 'Rumpf', 'Unterarmstütz', 'Bauch und Gesäß fest anspannen, Körper bildet eine Linie, Blick zum Boden, ruhig weiteratmen.', [
  lv('Auf Knien', mv(fpK, { sh: [158, 166], hip: [108, 182], head: [177, 165] }, { cap: [[0, 1, 'halten']] })),
  lv('Auf Zehen', mv(fp, { sh: [158, 166], hip: [108, 172], head: [177, 165] }, { cap: [[0, 1, 'halten']] })),
  lv('Hoher Stütz mit Schulterantippen', ky(zTop, [K(0), K(0.2, tapA), K(0.3), K(0.48, { armA: zTop.armA }), K(0.68, tapB), K(0.78), K(0.96, { armB: zTop.armB }), K(1)], { dur: 4 })),
  lv('Unterarmstütz, Beine abwechselnd heben', ky(fp, [K(0), K(0.2, legUp), K(0.3), K(0.48, { legA: fp.legA }), K(0.68, legUpB), K(0.78), K(0.96, { legB: fp.legB }), K(1)], { dur: 5 }))
]);

const db = { hip: [128, 188], sh: [78, 188], head: [59, 185], armA: an(180, 180), armB: an(177, 177), legA: an(180, 90), legB: an(176, 90) };
const dbKeys = (arms) => [K(0), K(0.22, Object.assign({ legB: an(101, 99) }, arms ? { armA: an(264, 264) } : {})), K(0.3), K(0.48, Object.assign({ legB: an(176, 90) }, arms ? { armA: an(180, 180) } : {})),
  K(0.72, Object.assign({ legA: an(103, 101) }, arms ? { armB: an(262, 262) } : {})), K(0.8), K(0.98, Object.assign({ legA: an(180, 90) }, arms ? { armB: an(177, 177) } : {})), K(1)];
// Hollow Hold: Rücken am Boden, Schultern und Beine angehoben
const hh0 = { hip: [128, 188], sh: [78, 186], head: [59, 182], armA: an(262, 262), armB: an(260, 260), legA: an(96, 96), legB: an(94, 94) };
const hhE = { sh: [80, 172], head: [63, 163], armA: an(252, 252), armB: an(250, 250), legA: an(108, 108), legB: an(106, 106) };
add('deadbug', 'Rumpf', 'Dead Bug', 'Rückenlage, Knie über der Hüfte. Langsam strecken und zurück, der untere Rücken bleibt am Boden.', [
  lv('Nur Beine', ky(db, dbKeys(false), { dur: 6.5 })),
  lv('Arm und Bein gegengleich', ky(db, dbKeys(true), { dur: 6.5 })),
  lv('Mit Hanteln', ky(db, dbKeys(true), { dur: 6.5, bells: 2 })),
  lv('Hollow Hold (alles gestreckt halten)', hold(hh0, hhE, 'halten'))
]);

const bd = { hip: [100, 150], sh: [152, 144], head: [171, 140], armA: an(1, 1), armB: an(-4, -4), legA: an(0, -90), legB: an(-4, -90), toe: [-9, 3] };
const aOut = { armA: an(96, 96) }, aIn = { armA: an(1, 1) }, bOut = { armB: an(94, 94) }, bIn = { armB: an(-4, -4) };
const lAo = { legA: an(-93, -91) }, lAi = { legA: an(0, -90) }, lBo = { legB: an(-95, -93) }, lBi = { legB: an(-4, -90) };
const m = Object.assign;
const seq = list4 => { const keys = [K(0)]; list4.forEach(([o, i], n) => { const s = n / list4.length, d = 1 / list4.length; keys.push(K(s + d * 0.4, o), K(s + d * 0.65), K(s + d, i)); }); return keys; };
const crunch = (arm, leg, armIn, legIn, t0) => [K(t0 + 0.12, m({}, arm[0], leg[0])), K(t0 + 0.18), K(t0 + 0.28, m({}, armIn, legIn)), K(t0 + 0.34), K(t0 + 0.42, m({}, arm[0], leg[0])), K(t0 + 0.5, m({}, arm[1], leg[1]))];
add('birddog', 'Rumpf', 'Bird Dog', 'Vierfüßlerstand. Langsam strecken, kurz halten, wechseln. Das Becken kippt nicht zur Seite.', [
  lv('Nur Arm oder Bein einzeln', ky(bd, seq([[aOut, aIn], [lBo, lBi], [bOut, bIn], [lAo, lAi]]), { dur: 9 })),
  lv('Arm und Bein diagonal', ky(bd, seq([[m({}, aOut, lBo), m({}, aIn, lBi)], [m({}, bOut, lAo), m({}, bIn, lAi)]]), { dur: 7 })),
  lv('Ellbogen und Knie zusammenführen', ky(bd, [K(0)].concat(
    crunch([aOut, aIn], [lBo, lBi], { armA: an(-48, -92) }, { legB: an(52, -80) }, 0),
    crunch([bOut, bIn], [lAo, lAi], { armB: an(-50, -94) }, { legA: an(54, -78) }, 0.5)), { dur: 9 }))
]);

// ================= Rumpf seitlich
const tw = { hip: [[112, 186], [128, 186]], sh: [[106, 142], [134, 142]], head: [120, 123], armA: ex([104, 168], [114, 164]), armB: ex([136, 168], [126, 164]), legA: ex([98, 157], [103, 197]), legB: ex([142, 157], [137, 197]) };
const twL = { sh: [[109, 141], [131, 147]], head: [114, 123], armA: ex([86, 164], [72, 178]), armB: ex([110, 172], [82, 178]) };
const twR = { sh: [[109, 147], [131, 141]], head: [126, 123], armA: ex([130, 172], [158, 178]), armB: ex([154, 164], [168, 178]) };
const twKeys = [K(0, twL), K(0.25, tw), K(0.5, twR), K(0.75, tw), K(1, twL)];
const twO = { view: 'front', dur: 3.2, linear: true };
add('twist', 'Rumpf seitlich', 'Russian Twist', 'Sitzen, Knie gebeugt, Oberkörper leicht zurückgelehnt. Hände abwechselnd neben die linke und rechte Hüfte führen, die Drehung kommt aus dem Rumpf.', [
  lv('Füße am Boden', ky(tw, twKeys, twO)),
  lv('Mit Hantel', ky(tw, twKeys, v(twO, { bells: 'both' }))),
  lv('Mit Hantel, Füße angehoben', ky(v(tw, { legA: ex([95, 156], [108, 178]), legB: ex([145, 156], [132, 178]) }), twKeys.map(k => v(k, { legA: ex([95, 156], [108, 178]), legB: ex([145, 156], [132, 178]) })), v(twO, { bells: 'both', cap: [[0, 1, 'Füße in der Luft']] })))
]);

const bk = { hip: [128, 186], sh: [84, 166], head: [69, 153] };
const fc1 = { armA: ex([112, 148], [76, 148]), armB: ex([88, 138], [66, 150]), legA: an(104, 100), legB: an(205, 95) };
const fc2 = { armA: ex([90, 140], [66, 150]), armB: ex([112, 148], [76, 148]), legA: an(205, 95), legB: an(104, 100) };
const ff0 = { armA: ex([92, 142], [68, 152]), armB: ex([90, 140], [66, 150]), legA: an(140, 25), legB: an(136, 27), sh: [86, 168], head: [71, 156] };
const ff1 = { armA: ex([116, 150], [80, 145]), armB: ex([92, 142], [68, 150]), legA: an(140, 25), legB: an(188, 55), sh: [90, 158], head: [76, 144] };
const ff2 = { armA: ex([94, 144], [70, 152]), armB: ex([114, 148], [78, 143]), legA: an(188, 55), legB: an(136, 27), sh: [90, 158], head: [76, 144] };
add('fahrrad', 'Rumpf seitlich', 'Fahrrad-Crunch', 'Rückenlage, Hände an die Schläfen, Schultern angehoben. Abwechselnd den Ellbogen zum gegenüberliegenden Knie drehen, ohne am Kopf zu ziehen.', [
  lv('Füße aufgestellt', ky(v(bk, ff0), [K(0, ff0), K(0.22, ff1), K(0.3, ff1), K(0.5, ff0), K(0.72, ff2), K(0.8, ff2), K(1, ff0)], { dur: 4.5 })),
  lv('Beine angehoben', ky(v(bk, fc1), [K(0, fc1), K(0.4, fc2), K(0.5, fc2), K(0.9, fc1), K(1, fc1)], { dur: 3.4 })),
  lv('Jede Seite 2 s halten', ky(v(bk, fc1), [K(0, fc1), K(0.14, fc2), K(0.5, fc2), K(0.64, fc1), K(1, fc1)], { dur: 6, cap: [[0.14, 0.5, '2 s halten'], [0.64, 1, '2 s halten']] }))
]);

// Draufsicht (Kopf oben, wird beim Zeichnen gedreht)
const heel = { hip: [[112, 112], [128, 112]], sh: [[105, 60], [135, 60]], head: [120, 40], armA: ex([97, 87], [94, 114]), armB: ex([143, 87], [146, 114]), legA: ex([105, 152], [97, 130]), legB: ex([135, 152], [143, 130]) };
const heelR = { sh: [[121, 59], [149, 70]], head: [144, 44], armA: ex([108, 84], [100, 108]), armB: ex([156, 98], [146, 126]) };
const heelL = { sh: [[91, 70], [119, 59]], head: [96, 44], armA: ex([84, 98], [94, 126]), armB: ex([132, 84], [140, 108]) };
const heelFar = m({}, heel, { legA: ex([105, 150], [99, 154]), legB: ex([135, 150], [141, 154]) });
const farR = { sh: [[129, 70], [154, 88]], head: [151, 59], armA: ex([114, 96], [106, 120]), armB: ex([158, 116], [146, 147]) };
const farL = { sh: [[86, 88], [111, 70]], head: [89, 59], armA: ex([82, 116], [94, 147]), armB: ex([126, 96], [134, 120]) };
// Seitenansicht dazu: Schultern angehoben, Hand wandert am Boden zur Ferse
const sideBase = (kx, fx) => ({ hip: [112, 193], sh: [[68, 165], [68, 165]], head: [52, 153], armA: A(108, 196), armB: A(104, 194), legA: ex([kx, 163], [fx, 196]), legB: ex([kx - 5, 161], [fx - 5, 194]), toe: [12, 1] });
const sideR = (x, hx) => ({ sh: [[68, 165], [x, 164]], head: [56, 152], armB: A(hx, 195), armA: A(108, 196) });
const sideL = (x, hx) => ({ sh: [[x, 165], [68, 164]], head: [56, 152], armA: A(hx, 196), armB: A(104, 194) });
const heelPair = (top, tR, tL, side, sR, sL, times, o = {}) => {
  const keys = (b, r, l) => times.map(([at, p]) => K(at, p === 'R' ? r : p === 'L' ? l : b));
  return Object.assign({ dur: 3.6, views: [
    { label: 'von oben', y: 14, transform: 'translate(25,172) rotate(-90)', spec: ky(top, keys(top, tR, tL), { view: 'top', floor: false, markArms: true, dots: ['footA', 'footB'] }) },
    { label: 'von der Seite: Schultern angehoben', y: 124, transform: 'translate(25,0)', spec: ky(side, keys(side, sR, sL), { floor: false, markArms: true }) }
  ] }, o);
};
const T = [[0, '0'], [0.25, 'R'], [0.5, '0'], [0.75, 'L'], [1, '0']];
const TH = [[0, '0'], [0.15, 'R'], [0.38, 'R'], [0.5, '0'], [0.65, 'L'], [0.88, 'L'], [1, '0']];
const nearS = [sideBase(147, 133), sideR(76, 126), sideL(76, 126)];
const farS = [sideBase(148, 153), sideR(89, 144), sideL(89, 144)];
add('fersentippen', 'Rumpf seitlich', 'Fersentippen', 'Rückenlage, Füße aufgestellt, Schultern die ganze Zeit leicht vom Boden abgehoben. Abwechselnd mit der Hand seitlich am Boden zur Ferse wandern. Die Arme sind lila. Oben der Blick von oben, unten von der Seite.', [
  Object.assign(lv('Füße nah', heelPair(heel, heelR, heelL, ...nearS, T)), { key: '1b' }),
  Object.assign(lv('Füße weiter weg', heelPair(heelFar, farR, farL, ...farS, T)), { key: '2b' }),
  Object.assign(lv('Weit weg, 2 s an der Ferse halten', heelPair(heelFar, farR, farL, ...farS, TH, { dur: 6, cap: [[0.15, 0.38, '2 s halten'], [0.65, 0.88, '2 s halten']] })), { key: '3b' })
]);

const sp0 = { hip: [[116, 192], [116, 191]], sh: [[66, 172], [66, 170]], head: [47, 166], armA: ex([64, 196], [86, 197]), armB: ex([92, 178], [114, 186]), legA: ex([158, 194], [199, 196]), legB: ex([157, 191], [188, 195]) };
const spUp = { hip: [[116, 176], [116, 174]], sh: [[66, 167], [66, 165]], head: [47, 160], armB: ex([68, 137], [68, 109]), legA: ex([158, 186], [199, 196]), legB: ex([156, 183], [188, 194]) };
const st0 = m({}, sp0, { legB: ex([157, 189], [198, 191]) });
const stUp = m({}, spUp, { legB: ex([158, 181], [199, 191]) });
const stLow = { hip: [[116, 188], [116, 186]], sh: [[66, 170], [66, 168]], head: [47, 163], armB: ex([68, 140], [68, 112]), legA: ex([158, 192], [199, 196]), legB: ex([158, 187], [199, 191]) };
const stLeg = m({}, stUp, { legB: ex([157, 162], [196, 147]) });
add('seitstuetz', 'Rumpf seitlich', 'Seitstütz', 'Ellbogen unter der Schulter, Beine gestreckt. Hüfte heben, bis Kopf, Rumpf und Beine eine Linie bilden. Beide Seiten.', [
  lv('Füße voreinander, halten', mv(sp0, spUp, { view: 'front', dur: 6, t: [0.18, 0.8, 0.95], cap: [[0.18, 0.8, 'halten']] })),
  Object.assign(lv('Füße übereinander, still halten', mv(st0, stUp, { view: 'front', dur: 7, t: [0.18, 0.82, 0.95], cap: [[0.18, 0.82, 'halten']] })), { key: '2b' }),
  Object.assign(lv('Füße übereinander, Hüfte senken und heben', ky(st0, [K(0), K(0.14, stUp), K(0.32, stLow), K(0.48, stUp), K(0.66, stLow), K(0.82, stUp), K(1, st0)], { view: 'front', dur: 8 })), { key: '2c' }),
  Object.assign(lv('Oberes Bein heben und halten', ky(st0, [K(0), K(0.16, stUp), K(0.34, stLeg), K(0.72), K(0.86, stUp), K(1, st0)], { view: 'front', dur: 7, cap: [[0.34, 0.72, 'halten']] })), { key: '3' }),
  Object.assign(lv('Bein oben, Hüfte senken und heben', ky(st0, [K(0), K(0.14, stLeg), K(0.32, m({}, stLow, { legB: ex([157, 174], [196, 159]) })), K(0.48, stLeg), K(0.66, m({}, stLow, { legB: ex([157, 174], [196, 159]) })), K(0.82, stLeg), K(1, st0)], { view: 'front', dur: 8 })), { key: '4' })
]);

// ================= Ganzkörper
const tpBase = { hip: [104, 112], torso: 0, armA: A(117, 58), armB: A(113, 57), legA: L(110, 196), legB: L(102, 196) };
const tpLow = { hip: [81, 156], torso: 28, armA: A(117, 108), armB: A(113, 107) };
const tpTop = { armA: A(115, 10), armB: A(111, 10) };
const tpKeys = [K(0), K(0.3, tpLow), K(0.38), K(0.58, { hip: [104, 112], torso: 0, armA: A(117, 58), armB: A(113, 57) }), K(0.74, tpTop), K(0.82), K(0.97, { armA: A(117, 58), armB: A(113, 57) }), K(1)];
add('kniebeuge_druecken', 'Ganzkörper', 'Kniebeuge mit Drücken', 'Hände an den Schultern. In die Kniebeuge gehen, beim Aufstehen den Schwung mitnehmen und über Kopf drücken. Fersen bleiben am Boden.', [
  lv('Ohne Gewicht', ky(tpBase, tpKeys, { dur: 5 })),
  lv('Mit Hanteln', ky(tpBase, tpKeys, { dur: 5, bells: 2 })),
  lv('Hanteln, 3 s absenken', ky(tpBase, [K(0), K(0.45, tpLow), K(0.52), K(0.68, { hip: [104, 112], torso: 0, armA: A(117, 58), armB: A(113, 57) }), K(0.8, tpTop), K(0.86), K(0.97, { armA: A(117, 58), armB: A(113, 57) }), K(1)], { dur: 7, bells: 2, cap: [[0.02, 0.45, '3 s ab']] }))
]);

const feet = { legA: L(64, 196), legB: L(58, 196) };
const rs = m({ hip: [64, 112], sh: [64, 60], armA: A(68, 114), armB: A(64, 114) }, feet);
const rfold = m({ hip: [68, 116], sh: [96, 160], armA: A(104, 196), armB: A(98, 196) }, feet);
const rhalf = m({ hip: [98, 130], sh: [134, 166], armA: A(142, 196), armB: A(124, 196) }, feet);
const rplank = { hip: [136, 159], sh: [180, 140], armA: A(180, 196), armB: A(174, 196), legA: L(60, 196), legB: L(55, 196) };
const straight = { hip: [137, 169], legA: ex([104, 193], [64, 196]), legB: ex([100, 193], [60, 196]) };
const rKnee = { hip: [137, 172], sh: [178, 143], armA: A(178, 196), armB: A(172, 196), legA: ex([103, 193], [68, 178]), legB: ex([99, 193], [64, 180]) };
const rPush = { hip: [145, 188], sh: [194, 180] };
const rFull = { hip: [136, 159], sh: [180, 140], armA: A(180, 196), armB: A(174, 196), legA: L(60, 196), legB: L(55, 196) };
const rFullLow = { hip: [143, 183], sh: [194, 180] };
add('raupe', 'Ganzkörper', 'Raupe', 'Aus dem Stand nach vorn beugen, Hände auf den Boden (Knie dürfen gebeugt sein). Auf den Händen nach vorn wandern, zurück und aufrichten.', [
  lv('Bis in den Kniestütz', ky(rs, [K(0), K(0.16, rfold), K(0.32, rhalf), K(0.46, rKnee), K(0.58), K(0.72, rhalf), K(0.86, rfold), K(1, rs)], { dur: 7 })),
  lv('Bis in den Stütz', ky(rs, [K(0), K(0.16, rfold), K(0.32, rhalf), K(0.46, rFull), K(0.58), K(0.72, rhalf), K(0.86, rfold), K(1, rs)], { dur: 7 })),
  lv('Mit Liegestütz auf Knien', ky(rs, [K(0), K(0.1, rfold), K(0.2, rhalf), K(0.3, rplank), K(0.36, straight), K(0.46, rPush), K(0.52), K(0.62, { hip: rplank.hip, sh: rplank.sh }), K(0.68, feet), K(0.8, rhalf), K(0.9, rfold), K(1, rs)], { dur: 9 })),
  lv('Mit Liegestütz auf Zehen', ky(rs, [K(0), K(0.12, rfold), K(0.24, rhalf), K(0.36, rFull), K(0.48, rFullLow), K(0.54), K(0.64, rFull), K(0.76, rhalf), K(0.88, rfold), K(1, rs)], { dur: 9 }))
]);

const dl = { hip: [108, 112], torso: 0, armA: A(111, 115), armB: A(106, 115), legA: L(112, 196), legB: L(104, 196) };
const dlKeys = (h1, h2) => [K(0), K(0.28, { hip: [89, 119], torso: 68, armA: A(140, 156), armB: A(136, 156) }), K(0.34), K(h1, { armA: A(122, 119), armB: A(118, 118) }), K(h2), K(h2 + 0.14, { armA: A(140, 156), armB: A(136, 156) }), K(0.97, { hip: [108, 112], torso: 0, armA: A(111, 115), armB: A(106, 115) }), K(1)];
const dlBand = [['footA:4:3', 'handA']];
// einbeinig
const ok0 = { hip: [104, 112], torso: 0, armA: A(107, 115), armB: A(103, 114), legA: L(108, 196), legB: an(0, 0), toe: [[13, 2], [12, 3]] };
const okDown = { hip: [100, 115], torso: 74, armA: A(149, 160), armB: A(145, 159), legB: an(-80, -80), toe: [[13, 2], [-2, 13]] };
add('kreuzheben_rudern', 'Ganzkörper', 'Kreuzheben mit Rudern', 'Mit geradem Rücken und leicht gebeugten Knien nach vorn beugen, unten zur Hüfte rudern, wieder strecken und aufrichten.', [
  lv('Mit Hanteln', ky(dl, dlKeys(0.52, 0.6), { dur: 5, bells: 2 })),
  lv('Mit Band (darauf stehen)', ky(dl, dlKeys(0.52, 0.6), { dur: 5, bands: dlBand, thick: true })),
  lv('Hanteln, 2 s am Körper halten', ky(dl, dlKeys(0.46, 0.76), { dur: 7, bells: 2, cap: [[0.46, 0.76, '2 s halten']] })),
  lv('Einbeinig', ky(ok0, [K(0), K(0.3, okDown), K(0.38), K(0.52, { armA: A(126, 122), armB: A(122, 121) }), K(0.6), K(0.72, { armA: okDown.armA, armB: okDown.armB }), K(0.96, { hip: [104, 112], torso: 0, armA: A(107, 115), armB: A(103, 114), legB: an(0, 0), toe: [[13, 2], [12, 3]] }), K(1)], { dur: 6, bells: 2 }))
]);

root.EXERCISES = list;
if (typeof module !== 'undefined') module.exports = list;
})(typeof window !== 'undefined' ? window : globalThis);
