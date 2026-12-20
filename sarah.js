(() => {
  const get = id => document.getElementById(id);
  const title = get('sarah-title');
  const scene = get('sarah-scene');
  const stage = get('sarah-game');
  const view = stage.getContext('2d');
  const walkingHint = get('sarah-walk-hint');
  const quiz = get('sarah-quiz');
  const questionTitle = get('sarah-question');
  const feedback = get('sarah-feedback');
  const cinematic = get('sarah-cinematic');
  const reveal = get('sarah-reveal');
  const reward = get('sarah-reward');
  const answers = [0, 1, 2].map(i => get('sarah-answer-' + i));
  const handover = get('rencontre-remise');
  const map = get('carte-assemblee');
  const secondFragment = get('puzzle-piece-2');
  const encounters = {
    1: { name: 'Sarah', floor: 374, scene: 'sarah-oasis.webp',
      sceneAlt: 'Sarah attend devant sa tente, au bord de l’oasis.',
      handover: 'sarah-remet-la-carte-tenues.webp' },
    2: { name: 'Yaacov', floor: 381, scene: 'yaacov-accueil.webp',
      sceneAlt: 'Yaacov attend dans une cour de Jérusalem.',
      handover: 'yaacov-remet-la-carte.webp' },
    3: { name: 'Moché', floor: 380, scene: 'moche-sinai.webp',
      sceneAlt: 'Moché accueille les enfants sur le mont Sinaï.',
      handover: 'moche-remet-la-carte.webp' }
  };
  for (const [index, level] of mathLevels.entries()) {
    encounters[index + 4] = {
      name: level.hero, floor: level.encounterFloor ?? 380,
      scene: `maths-${level.id}-rencontre.webp`,
      sceneAlt: `${level.hero} accueille les enfants dans ${level.title.toLowerCase()}.`,
      handover: `maths-${level.id}-remise.webp`
    };
  }
  let encounter = 1;
  const inMath = () => encounter > 3;
  const fragmentsForEncounter = () => inMath()
    ? window.talProgress.getMathFragments() : window.talProgress.getTreasureFragments();
  const people = [
    [fille, 'KeyA', 'KeyD', 'KeyW', 87],
    [garcon, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 160]
  ];
  // Beréchit 17, 15 ; Beréchit 18, 10–12 ; Beréchit 21, 1–3.
  const sarahQuestions = [
    {
      text: 'Quel était mon nom avant Sarah ?',
      choices: ['Rivka', 'Saraï', 'Léa'], correct: 1,
      hint: 'Mon ancien prénom commençait aussi par « Sar ».'
    },
    {
      text: 'Qu’ai-je fait en entendant que j’allais avoir un enfant ?',
      choices: ['J’ai chanté', 'J’ai dansé', 'J’ai ri'], correct: 2,
      hint: 'Je trouvais cette nouvelle si surprenante qu’elle m’a fait sourire.'
    },
    {
      text: 'Comment s’appelait mon fils ?',
      choices: ['Its’hak (Isaac)', 'Yaakov (Jacob)', 'Moché (Moïse)'], correct: 0,
      hint: 'Son prénom commence par « It ».'
    }
  ];
  // Beréchit 25, 25–26 ; 28, 12 ; 32, 29.
  const yaacovQuestions = [
    { text: 'Comment s’appelait mon frère jumeau ?',
      choices: ['Yossef', 'Essav (Ésaü)', 'Moché'], correct: 1, hint: 'Son prénom commence par « Es ».' },
    { text: 'Dans mon rêve, sur quoi les anges montaient-ils et descendaient-ils ?',
      choices: ['Une échelle', 'Un bateau', 'Un arbre'], correct: 0, hint: 'On peut grimper de barreau en barreau.' },
    { text: 'Quel nouveau nom ai-je reçu ?',
      choices: ['Avraham', 'Its’hak', 'Israël'], correct: 2, hint: 'Ce nom commence par « Is ».' }
  ];
  // Chemot 3, 2 ; 4, 14 ; 31, 18.
  const moiseQuestions = [
    { text: 'Qu’ai-je vu brûler sans se consumer ?',
      choices: ['Un buisson', 'Une tente', 'Un rocher'], correct: 0, hint: 'C’était une petite plante avec des branches.' },
    { text: 'Comment s’appelait mon frère ?',
      choices: ['Yaacov', 'Yossef', 'Aharon (Aaron)'], correct: 2, hint: 'Son prénom commence par « Ah ».' },
    { text: 'En quelle matière étaient les deux Tables de la Loi ?',
      choices: ['En bois', 'En pierre', 'En or'], correct: 1, hint: 'On trouve cette matière en montagne.' }
  ];
  const questionSets = { 1: sarahQuestions, 2: yaacovQuestions, 3: moiseQuestions };
  mathLevels.forEach((level, index) => { questionSets[index + 4] = level.questions; });
  let phase;
  let questionIndex;
  let revealTimer;

  function showPhase(next) {
    phase = next;
    scene.hidden = next !== 'walk' && next !== 'quiz';
    scene.classList.toggle('sarah-scene-quiz', next === 'quiz');
    stage.hidden = next !== 'walk';
    walkingHint.hidden = next !== 'walk';
    quiz.hidden = next !== 'quiz';
    cinematic.hidden = next !== 'cinematic';
    reward.hidden = next !== 'reward';
    window.talSetSarahControls(next === 'walk');
  }

  function showQuestion() {
    const questions = questionSets[encounter];
    const question = questions[questionIndex];
    get('sarah-count').textContent = `${encounters[encounter].name} · Question ${questionIndex + 1} sur ${questions.length}`;
    questionTitle.textContent = question.text;
    feedback.textContent = '';
    answers.forEach((button, i) => { button.textContent = question.choices[i]; });
    questionTitle.focus();
  }

  function showFragment(animate = false) {
    const fragments = fragmentsForEncounter();
    if (!fragments.includes(1)) return;
    const joined = fragments.includes(2);
    const complete = fragments.includes(3);
    window.talLeaveSarah();
    showPhase('reward');
    title.textContent = 'Carte au trésor';
    const math = inMath();
    const prefix = math ? 'maths-carte-piece-' : 'carte-assemblee-piece-';
    for (let id = 1; id <= 3; id++) get('puzzle-piece-' + id).src = 'assets/' + prefix + id + '.webp';
    get('puzzle-missing-2').textContent = math ? 'Le stade' : 'Jérusalem';
    get('puzzle-missing-3').textContent = math ? 'Pièce manquante · Espace' : 'Pièce manquante · Mont Sinaï';
    const rewardTitle = get('sarah-reward-title');
    rewardTitle.textContent = complete ? 'La carte est complète'
      : joined ? 'Les deux fragments assemblés' : 'Premier fragment de la carte';
    secondFragment.hidden = !joined;
    get('puzzle-piece-3').hidden = !complete;
    get('puzzle-missing-2').hidden = joined;
    get('puzzle-missing-3').hidden = complete;
    map.classList.toggle('puzzle-assembler', joined && !complete && animate);
    map.classList.toggle('puzzle-terminer', complete && animate);
    map.setAttribute('aria-label', math
      ? `Carte de Mathématiques : ${fragments.length} pièce(s) sur 3. Le chemin relie le jardin, le stade et la station spatiale.`
      : complete
      ? 'Le chemin complet relie le désert, Jérusalem et les Tables de la Loi au mont Sinaï.'
      : joined ? 'Le désert et Jérusalem forment une seule carte. La dernière pièce, à droite, manque encore.'
      : 'Le fragment du désert est en place. Les pièces de Jérusalem et du mont Sinaï manquent.');
    const count = fragments.length;
    get('sarah-fragment-count').textContent = `${count} pièce${count > 1 ? 's' : ''} sur 3`;
    get('sarah-jerusalem').hidden = math || joined;
    get('suite-sinai').hidden = math || !joined || complete;
    get('suivre-carte').hidden = math || !complete;
    get('ouvrir-tresor-maths').hidden = !math || !complete;
    const next = get('suite-maths');
    next.hidden = !math || complete;
    if (math && !complete) next.textContent = `Continuer vers ${mathLevels[fragments.length].title} →`;
    get('carte-indication').textContent = math
      ? complete ? 'Bravo ! La carte révèle les outils permettant de graver les Tables de la Loi.' : 'Réunis les trois fragments pour découvrir le trésor.'
      : complete ? 'Le tracé te montre où trouver les Tables de la Loi.' : 'Réunis les trois fragments pour trouver les Tables de la Loi.';
    rewardTitle.focus();
  }

  function awardFragment() {
    if (inMath()) window.talProgress.awardMathFragment(encounter - 3);
    else window.talProgress.awardTorahFragment(encounter);
    const data = encounters[encounter];
    cinematic.classList.toggle('format-moche', encounter === 3);
    handover.src = 'assets/' + data.handover;
    handover.alt = data.name + ' remet un fragment de la carte aux enfants.';
    showPhase('cinematic');
    reveal.focus();
    revealTimer = window.setTimeout(() => showFragment(true), 3500);
  }

  answers.forEach((button, i) => button.addEventListener('click', () => {
    if (phase !== 'quiz') return;
    const questions = questionSets[encounter];
    const question = questions[questionIndex];
    if (i !== question.correct) {
      feedback.textContent = 'Essaie encore. ' + question.hint;
      return;
    }
    questionIndex++;
    if (questionIndex === questions.length) awardFragment();
    else showQuestion();
  }));
  reveal.addEventListener('click', () => showFragment(true));

  window.talSarahWalking = () => phase === 'walk';
  window.talLeaveSarah = () => {
    if (revealTimer !== undefined) window.clearTimeout(revealTimer);
    revealTimer = undefined;
    phase = undefined;
  };
  window.talStartSarah = (level = 1) => {
    window.talLeaveSarah();
    encounter = level;
    const data = encounters[encounter];
    title.textContent = 'La rencontre avec ' + data.name;
    walkingHint.textContent = 'Avance jusqu’à ' + data.name + '.';
    stage.setAttribute('aria-label', 'Le chemin jusqu’à ' + data.name);
    const backdrop = get('rencontre-decor');
    backdrop.src = 'assets/' + data.scene;
    backdrop.alt = data.sceneAlt;
    scene.classList.toggle('format-moche', encounter === 3);
    questionIndex = 0;
    for (const [person, , , , x] of people) {
      person.x = x;
      person.y = data.floor - person.hauteur;
      person.vx = person.vy = 0;
      person.auSol = true;
      person.special = null;
    }
    showPhase('walk');
    title.focus();
  };
  window.talShowTorahFragment = () => { encounter = 1; showFragment(); };
  window.talShowMathFragment = () => { encounter = 4; showFragment(); };

  window.talDrawSarah = delta => {
    if (phase !== 'walk') return;
    view.clearRect(0, 0, stage.width, stage.height);
    ctx = view;
    for (const [person, left, right, up] of people) {
      deplacer(person, left, right, up, encounters[encounter].floor, stage.width);
      dessinerPersonnage(person);
      if (person.special) avancerSpecial(person, delta);
    }
    ctx = accueilCtx;
    if (people.some(([person]) => person.x + person.largeur / 2 >= 610)) {
      if (fragmentsForEncounter().includes(inMath() ? encounter - 3 : encounter)) {
        showFragment();
      } else {
        showPhase('quiz');
        showQuestion();
      }
    }
  };
})();
