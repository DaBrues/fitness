// Einstellungen zum Training: Kategorien, Modi, Wiederholungen, Startstufen, Dehnen.
// Hier lassen sich Zahlen ändern, ohne den Rest der App anzufassen.
// Danach in sw.js die Nummer in VERSION erhöhen, sonst zeigt die App weiter die alte Fassung.
window.DATA = {
  // Reihenfolge wechselt Unter-, Oberkörper und Rumpf ab
  slots: [
    { cat: 'Knie & Waden', nth: 0, pick: 'squat' }, { cat: 'Drücken', nth: 0 },
    { cat: 'Rumpf seitlich', nth: 0 }, { cat: 'Hüfte', nth: 0 },
    { cat: 'Ziehen', nth: 0 }, { cat: 'Rumpf', nth: 0 },
    { cat: 'Knie & Waden', nth: 1, pick: 'rest' }, { cat: 'Ganzkörper', nth: 0 }
  ],
  // Bei 'Knie & Waden' ist immer eine dieser Übungen dabei, dazu eine der anderen
  squat: ['kniebeuge', 'ausfallschritt'],
  // Schwerpunkt (Vorgabe, in der App unter „Übungen & Modi“ änderbar): diese Übung kommt in jedem zweiten Training
  focus: { id: 'seitstuetz', every: 2 },
  // Steigerung: ohne „extrem schwer“ jedes Mal etwas mehr, beim dritten Mal die nächste Stufe
  progression: { sessions: 3, reps: 2, repsSmall: 1, seconds: 5 },
  categories: ['Knie & Waden', 'Hüfte', 'Drücken', 'Ziehen', 'Rumpf', 'Rumpf seitlich', 'Ganzkörper'],
  modeOrder: ['zirkel', 'tabata', 'emom', 'wuerfel', 'amrap'],
  // Felder: [Beschriftung, Standard, kleinster Wert, größter Wert]. In den Hilfetexten stehen {Feld} für die aktuellen Werte.
  modes: {
    zirkel: { name: 'Zirkel', fields: { work: ['Belastung (s)', 40, 20, 90], rest: ['Pause (s)', 20, 10, 90], rounds: ['Runden', 2, 1, 4] },
      info: ['{count} Stationen nacheinander. Runden: {rounds}.', '{work} s arbeiten, {rest} s Pause. In der Pause siehst du die nächste Übung.', 'Bei Wiederholungen ist das Ziel die Zahl, die du in der Zeit sauber schaffst.', 'Anstrengung 6–7 von 10: Die Wiederholungen bleiben sauber.'] },
    tabata: { name: 'Tabata', fields: {},
      info: ['4 Tabatas mit je 2 Übungen im Wechsel: A B A B A B A B.', 'Jedes Intervall: 20 s Belastung, 10 s Pause. Der Song gibt den Takt vor, die App stoppt keine Zeit.', 'Einseitige Übungen: abwechselnd links und rechts.', 'Zwischen den Tabatas etwa 1 Minute Pause: trinken und den nächsten Song wählen.', 'Anstrengung 6–7 von 10, nicht bis zum Anschlag.'] },
    emom: { name: 'EMOM', fields: { rounds: ['Runden', 2, 1, 3] },
      info: ['EMOM = jede Minute eine Übung. Übungen: {count}, Runden: {rounds}.', 'Mach die angegebenen Wiederholungen in ruhigem Tempo und tipp dann auf „Satz fertig“. Der Rest der Minute ist Pause.', 'Bleiben weniger als 15 s Pause, wird das Ziel nicht erhöht.'] },
    wuerfel: { name: 'Würfel', fields: { rounds: ['Runden', 2, 1, 4], rest: ['Pause (s)', 30, 10, 90] },
      info: ['Der Würfel entscheidet, welche Übung drankommt und wie oft.', 'Jede Übung kommt pro Runde genau einmal dran. Runden: {rounds}.', 'Nach jedem Satz {rest} s Pause.'] },
    amrap: { name: 'AMRAP', fields: { minutes: ['Minuten je Block', 8, 3, 15] },
      info: ['AMRAP = so viele Runden wie möglich in der Zeit.', '2 Blöcke mit je {minutes} Minuten, dazwischen 1 Minute Pause.', 'Eigenes Tempo, saubere Ausführung geht vor. Zähl deine Runden mit dem Knopf.'] }
  },
  // Benötigtes Gerät je Stufe (hanteln, band, stuhl). Nicht genannt = nichts nötig.
  gear: {
    kniebeuge: [[], [], ['hanteln'], ['hanteln']],
    ausfallschritt: [[], [], ['hanteln'], ['stuhl', 'hanteln']],
    wadenheben: [[], [], [], ['hanteln']],
    bridge: [[], ['band'], [], ['stuhl']],
    hueftbeuge: [[], ['band'], ['hanteln'], ['hanteln']],
    abspreizen: [[], ['band'], ['band'], ['band']],
    liegestuetz: [[], [], [], [], ['stuhl']],
    schulterdruecken: [['hanteln'], ['hanteln'], ['band'], []],
    brustdruecken: [['band'], ['band'], ['band']],
    rudern: [['hanteln'], ['band'], ['band']],
    pullapart: [['band'], ['band'], ['band']],
    latzug: [['band'], ['band'], ['band']],
    deadbug: [[], [], ['hanteln'], []],
    twist: [[], ['hanteln'], ['hanteln']],
    kniebeuge_druecken: [[], ['hanteln'], ['hanteln']],
    kreuzheben_rudern: [['hanteln'], ['band'], ['hanteln'], ['hanteln']]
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
