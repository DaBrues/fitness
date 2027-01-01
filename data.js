// Einstellungen zum Training: Kategorien, Modi, Wiederholungen, Startstufen, Dehnen.
// Hier lassen sich Zahlen ändern, ohne den Rest der App anzufassen.
window.DATA = {
  // Reihenfolge wechselt Unter-, Oberkörper und Rumpf ab
  slots: [
    { cat: 'Knie & Waden', nth: 0, block: 'A', pick: 'squat' }, { cat: 'Drücken', nth: 0, block: 'A' },
    { cat: 'Rumpf seitlich', nth: 0, block: 'B' }, { cat: 'Hüfte', nth: 0, block: 'B' },
    { cat: 'Ziehen', nth: 0, block: 'B' }, { cat: 'Rumpf', nth: 0, block: 'A' },
    { cat: 'Knie & Waden', nth: 1, block: 'A', pick: 'rest' }, { cat: 'Ganzkörper', nth: 0, block: 'B' }
  ],
  // Bei 'Knie & Waden' ist immer eine dieser Übungen dabei, dazu eine der anderen
  squat: ['kniebeuge', 'ausfallschritt'],
  // Schwachpunkt: diese Übung kommt in jeder zweiten Einheit
  focus: { id: 'seitstuetz', every: 2 },
  // Steigerung: ohne „extrem schwer“ jedes Mal etwas mehr, beim dritten Mal die nächste Stufe
  progression: { sessions: 3, reps: 2, repsSmall: 1, seconds: 5 },
  categories: ['Knie & Waden', 'Hüfte', 'Drücken', 'Ziehen', 'Rumpf', 'Rumpf seitlich', 'Ganzkörper'],
  modeOrder: ['zirkel', 'tabata', 'emom', 'wuerfel', 'amrap'],
  modes: {
    zirkel: { name: 'Zirkel', fields: { work: ['Belastung (s)', 40], rest: ['Pause (s)', 20], rounds: ['Runden', 2] },
      info: ['8 Stationen nacheinander, 2 Runden.', '40 s arbeiten, 20 s Pause. In der Pause siehst du die nächste Übung.', 'Anstrengung 6–7 von 10: Die Wiederholungen bleiben sauber.'] },
    tabata: { name: 'Tabata', fields: {},
      info: ['4 Tabatas in der Folge A, B, A, B mit je 4 Übungen.', 'Jede Übung 20 s, dann 10 s Pause, alle 4 Übungen 2-mal durch. Der Song gibt den Takt vor, die App stoppt keine Zeit.', 'Einseitige Übungen: 1. Runde links, 2. Runde rechts.', 'Zwischen den Tabatas etwa 1 Minute Pause: trinken und den nächsten Song wählen.', 'Anstrengung 6–7 von 10, nicht bis zum Anschlag.'] },
    emom: { name: 'EMOM', fields: { rounds: ['Runden', 2] },
      info: ['EMOM = jede Minute eine Übung, 8 Übungen, 2 Runden.', 'Mach die angegebenen Wiederholungen in ruhigem Tempo. Der Rest der Minute ist Pause.', 'Wenn weniger als 15 s Pause bleiben, mach beim nächsten Mal 2 Wiederholungen weniger.'] },
    wuerfel: { name: 'Würfel', fields: { rounds: ['Runden', 2], rest: ['Pause (s)', 30] },
      info: ['Der Würfel entscheidet, welche Übung drankommt und wie oft.', 'Jede Übung kommt pro Runde genau einmal dran.', 'Nach jedem Satz eine kurze Pause.'] },
    amrap: { name: 'AMRAP', fields: { minutes: ['Minuten je Block', 8] },
      info: ['AMRAP = so viele Runden wie möglich in der Zeit.', '2 Blöcke mit je 4 Übungen und 8 Minuten, dazwischen 1 Minute Pause.', 'Eigenes Tempo, saubere Ausführung geht vor. Zähl deine Runden mit dem Knopf.'] }
  },
  // Je Stufe: Zahl = Wiederholungen, "30s" = halten, "x2" am Ende = je Seite
  targets: {
    kniebeuge: ['12', '12', '8', '6'],
    ausfallschritt: ['12', '12', '12', '8x2'],
    wandsitz: ['30s', '30s', '30s', '30s'],
    wadenheben: ['15', '12', '10x2', '8x2'],
    bridge: ['15', '12', '8x2', '8x2'],
    hueftbeuge: ['12', '12', '8x2', '6x2'],
    abspreizen: ['10x2', '10x2', '10x2', '6x2'],
    liegestuetz: ['12', '6', '3', '6', '6'],
    schulterdruecken: ['12', '12', '12', '6'],
    brustdruecken: ['12', '12', '8x2'],
    rudern: ['12', '12', '8'],
    pullapart: ['12', '12', '12'],
    latzug: ['12', '12', '8'],
    unterarmstuetz: ['30s', '30s', '12', '30s'],
    deadbug: ['12', '12', '10', '20s'],
    birddog: ['12', '10', '8'],
    twist: ['16', '16', '12'],
    fahrrad: ['16', '16', '8'],
    fersentippen: ['16', '16', '8'],
    seitstuetz: ['15sx2', '15sx2', '8x2', '15sx2', '8x2'],
    kniebeuge_druecken: ['12', '10', '8'],
    raupe: ['6', '6', '5', '4'],
    kreuzheben_rudern: ['12', '12', '8', '8x2']
  },
  // Zusätzlicher Hinweis bei einzelnen Stufen
  notes: {
    'liegestuetz:3': 'So langsam wie möglich ab, auf Knien hoch. Danach Knie-Liegestütze, bis etwa 5 zusammen sind; wenn das nicht mehr sauber geht, an der Wand weiter.',
    'wandsitz:2': '20 s im rechten Winkel, dann höher rutschen und weiter halten. Ziel: 40 s.',
    'ausfallschritt:4': 'Stuhl oder Sofa muss sicher stehen und darf nicht wegrutschen.',
    'bridge:4': 'Das Sofa darf nicht wegrutschen.',
    'liegestuetz:5': 'Stuhl oder Sofa muss sicher stehen und darf nicht wegrutschen.'
  },
  // Startstufen
  start: { kniebeuge: 2, ausfallschritt: 2, wandsitz: 2, wadenheben: 1, bridge: 2, hueftbeuge: 2, abspreizen: 3, liegestuetz: 3, schulterdruecken: 2,
    brustdruecken: 1, rudern: 2, pullapart: 1, latzug: 1, unterarmstuetz: 2, deadbug: 2, birddog: 2, twist: 2, fahrrad: 2, fersentippen: 1,
    seitstuetz: 1, kniebeuge_druecken: 2, raupe: 1, kreuzheben_rudern: 1 },
  warmup: { prep: 10 },
  stretches: [
    ['Hüftbeuger (je Seite)', 'Ein Knie am Boden, Becken sanft nach vorn schieben, Oberkörper aufrecht.', 60, true],
    ['Oberschenkel-Rückseite (je Seite)', 'Ferse vorn aufsetzen, Bein fast gestreckt, mit geradem Rücken nach vorn neigen.', 60, true],
    ['Waden (je Seite)', 'Hände an die Wand, hinteres Bein gestreckt, Ferse am Boden.', 60, true],
    ['Brust', 'Unterarm an Türrahmen oder Wand, Oberkörper leicht wegdrehen.', 60, true],
    ['Rücken', 'Kindhaltung: Gesäß zu den Fersen, Arme lang nach vorn, ruhig atmen.', 30]
  ]
};
