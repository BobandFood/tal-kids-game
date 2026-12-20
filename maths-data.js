// Positions in the 1086 × 362 reference drawings, measured along the walkable path.
const mathLevels = [
  {
    id: 'jardin', title: 'Le jardin enchanté', hero: 'la chanteuse', encounterFloor: 357, attacks: ['rose', 'tulipe'],
    drawing: {
      width: 1086, height: 362, floor: 233, fallDepth: 80,
      ground: [[0, 270], [294, 525], [545, 792], [812, 1086]],
      props: [[134, 178, 194], [178, 205, 211], [377, 393, 211], [393, 425, 186], [425, 441, 211],
        [627, 670, 181], [674, 711, 210], [884, 922, 190], [922, 959, 205]],
      patrols: [[0, 212, 239], [1, 305, 351], [0, 446, 465], [1, 556, 606],
        [0, 715, 774], [1, 970, 1030]],
      stars: [[162, 158], [332, 165], [412, 153], [647, 150], [947, 171]]
    },
    questions: [
      { text: '24 roses et 18 tulipes poussent dans le jardin. Combien y a-t-il de fleurs ?', choices: ['32', '42', '44'], correct: 1, hint: 'Additionne 24 et 18.' },
      { text: 'Il y avait 54 pommes. On en cueille 17. Combien en reste-t-il ?', choices: ['47', '27', '37'], correct: 2, hint: 'Retire d’abord 10, puis 7.' },
      { text: 'Chaque panier contient 6 fleurs. Combien de fleurs dans 4 paniers ?', choices: ['24', '10', '20'], correct: 0, hint: 'Fais 6 + 6 + 6 + 6.' }
    ]
  },
  {
    id: 'stade', title: 'Le stade de football', hero: 'le champion de football', encounterFloor: 322, attacks: ['ballon', 'ballon'],
    drawing: {
      width: 1086, height: 362, floor: 240, fallDepth: 51,
      ground: [[0, 257], [292, 526], [562, 792], [827, 1086]],
      props: [[122, 162, 205], [166, 188, 221], [377, 395, 224], [395, 427, 207], [427, 437, 224],
        [642, 660, 208], [664, 687, 220], [885, 905, 222], [905, 941, 206], [941, 950, 222]],
      patrols: [[0, 193, 215], [1, 313, 352], [0, 443, 472], [1, 581, 632],
        [0, 697, 746], [1, 969, 1039]],
      stars: [[140, 173], [334, 177], [410, 175], [650, 175], [925, 174]]
    },
    questions: [
      { text: 'Il y a 5 équipes de 7 joueurs. Combien de joueurs en tout ?', choices: ['12', '30', '35'], correct: 2, hint: 'Multiplie 5 par 7.' },
      { text: 'Le coach partage 24 ballons entre 6 équipes. Combien par équipe ?', choices: ['4', '6', '5'], correct: 0, hint: 'Quel nombre multiplié par 6 donne 24 ?' },
      { text: 'Un match commence à 14 h 30 et dure 45 minutes. À quelle heure finit-il ?', choices: ['15 h 30', '15 h 15', '14 h 45'], correct: 1, hint: '30 minutes pour arriver à 15 h, puis encore 15 minutes.' }
    ]
  },
  {
    id: 'espace', title: 'La station spatiale', hero: 'le chanteur de rock', encounterFloor: 334, attacks: ['poussiere', 'laser'],
    drawing: {
      width: 1086, height: 362, floor: 252, fallDepth: 55, startOffset: 83,
      ground: [[0, 247], [282, 524], [557, 792], [828, 1086]],
      props: [[140, 167, 234], [169, 218, 215], [354, 379, 232], [379, 424, 215],
        [424, 445, 234], [629, 694, 225], [694, 715, 213], [873, 934, 223], [934, 958, 236]],
      branches: [[798, 976, 175]],
      patrols: [[0, 97, 128], [1, 301, 325], [0, 447, 457], [1, 573, 618],
        [0, 835, 862], [1, 982, 1042]],
      stars: [[195, 178], [330, 188], [471, 185], [661, 175], [900, 150]]
    },
    questions: [
      { text: 'La fusée parcourt 120 km, puis encore 85 km. Quelle distance a-t-elle parcourue ?', choices: ['195 km', '205 km', '215 km'], correct: 1, hint: '120 + 80 = 200. Il reste 5 km à ajouter.' },
      { text: 'Un extraterrestre a la forme d’un triangle et un autre d’un carré. Combien ont-ils de côtés ensemble ?', choices: ['7', '6', '8'], correct: 0, hint: 'Un triangle a trois côtés, un carré en a quatre.' },
      { text: 'On classe 45 astéroïdes en 5 groupes égaux. Combien dans chaque groupe ?', choices: ['8', '10', '9'], correct: 2, hint: 'Cherche combien font 45 ÷ 5.' }
    ]
  }
];
