// Shared movement across the welcome screen and the playable world-map stage.
(() => {
  const screens = { 'anglais-tresor': document.getElementById('anglais-tresor'), accueil: document.getElementById('accueil'), carte: document.getElementById('carte'), niveau: document.getElementById('niveau'), sarah: document.getElementById('sarah'),
    'torah-levels': document.getElementById('torah-levels'), jerusalem: document.getElementById('jerusalem'), sinai: document.getElementById('sinai'),
    'sous-sols': document.getElementById('sous-sols'), tables: document.getElementById('tables'),
    'maths-levels': document.getElementById('maths-levels'), 'maths-aventure': document.getElementById('maths-aventure'), 'maths-tresor': document.getElementById('maths-tresor') };
  const controls = document.querySelector('.touch-controls');
  const status = document.getElementById('map-status');
  const treasureButton = document.getElementById('voir-carte-tresor');
  const mathTreasureButton = document.getElementById('voir-carte-maths');
  const resetOptions = document.getElementById('options-jeu');
  const resetButton = document.getElementById('recommencer');
  const resetConfirmation = document.getElementById('confirmer-recommencer');
  const cancelReset = document.getElementById('annuler-recommencer');
  const defaultMapMessage = status.textContent;
  window.talScreen = 'accueil';
  const SAVE_KEY = 'tal-kids-progress-v1';
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (_) {}
  const bounded = (value, fallback, max) => Number.isFinite(Number(value)) ? Math.max(0, Math.min(max, Math.floor(Number(value)))) : fallback;
  const torahTokens = new Set(Array.isArray(saved.torahTokens)
    ? saved.torahTokens.filter(id => Number.isInteger(id) && id >= 0 && id < 50) : []);
  const treasureFragments = new Set(Array.isArray(saved.treasureFragments)
    ? saved.treasureFragments.filter(id => Number.isInteger(id) && id >= 1 && id <= 3) : []);
  const mathFragments = new Set();
  if (Array.isArray(saved.mathFragments)) {
    for (let id = 1; id <= 3 && saved.mathFragments.includes(id); id++) mathFragments.add(id);
  }
  const hasMathMap = () => mathFragments.size === 3;
  const englishFragments = new Set();
  if (hasMathMap() && Array.isArray(saved.completed) && saved.completed.includes(2) && Array.isArray(saved.englishFragments)) {
    for (let i = 1; i <= 3 && saved.englishFragments.includes(i); i++) englishFragments.add(i);
  }
  const englishMapButton = document.getElementById('voir-carte-anglais');
  const completed = [];
  // Une ancienne version validait Torah dès le premier fragment de Sarah.
  // On garde les fragments et les étoiles des anciennes parties.
  const hasFullMap = () => [1, 2, 3].every(id => treasureFragments.has(id));
  if (hasFullMap() && Array.isArray(saved.completed)) {
    for (let id = 1; id <= 5 && saved.completed.includes(id); id++) {
      if (id === 2 && !hasMathMap()) break;
      if (id === 3 && englishFragments.size !== 3) break;
      completed.push(id);
    }
  }
  const startingLives = 3;
  const state = { lives: bounded(saved.lives ?? startingLives, startingLives, startingLives), stars: bounded(saved.stars ?? 0, 0, 50), completed };
  function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, torahTokens: [...torahTokens], treasureFragments: [...treasureFragments], mathFragments: [...mathFragments], englishFragments: [...englishFragments] })); } catch (_) {} }
  function renderHud() {
    document.getElementById('tal-hearts').textContent = Array.from({length:3}, (_,i)=>i<state.lives?'❤️':'🩶').join(' ');
    document.getElementById('tal-stars').textContent = `${state.stars} / 50`;
  }
  window.talProgress = {
    getTreasureFragments: () => [...treasureFragments],
    getEnglishFragments: () => [...englishFragments],
    awardEnglishFragment: id => {
      if (!state.completed.includes(2) || ![1,2,3].includes(id) || id > englishFragments.size + 1) return;
      englishFragments.add(id);
      if (englishFragments.size === 3) window.talProgress.completeWorld(3);
      else persist();
    },
    getMathFragments: () => [...mathFragments],
    awardMathFragment: id => {
      if (!state.completed.includes(1) || !Number.isInteger(id) || id < 1 || id > 3 ||
          (id > 1 && !mathFragments.has(id - 1))) return;
      mathFragments.add(id);
      if (hasMathMap()) window.talProgress.completeWorld(2);
      else persist();
    },
    awardTorahFragment: (id = 1) => {
      if (!Number.isInteger(id) || id < 1 || id > 3 || (id > 1 && !treasureFragments.has(id - 1))) return;
      treasureFragments.add(id);
      if (hasFullMap()) window.talProgress.completeWorld(1);
      else persist();
    },
    get: () => ({lives:state.lives, stars:state.stars, completed:[...state.completed]}),
    getTorahTokens: () => [...torahTokens],
    collectTorahToken: id => {
      if (!Number.isInteger(id) || id < 0 || id >= 50 || torahTokens.has(id)) return false;
      torahTokens.add(id);
      state.stars = Math.min(50, state.stars + 1);
      persist();
      renderHud();
      return true;
    },
    addStars: n => { if (!Number.isFinite(n) || n<=0) return; state.stars=Math.min(50,state.stars+Math.floor(n)); persist();renderHud(); },
    loseLife: () => { state.lives=Math.max(0,state.lives-1);persist();renderHud(); },
    restoreLife: () => { state.lives=Math.min(3,state.lives+1);persist();renderHud(); },
    completeWorld: id => { if (!Number.isInteger(id)||id<1||id>5 || (id===1&&!hasFullMap()) || (id===2&&!hasMathMap()) || (id===3 && englishFragments.size !== 3) || (id>1&&!state.completed.includes(id-1))) return false; if(!state.completed.includes(id))state.completed.push(id);persist();window.talUpdatePortalLights?.();return true; },
    isUnlocked: id => Number.isInteger(id) && id >= 1 && id <= 5 && (id === 1 || state.completed.includes(id-1)),
    isCompleted: id => state.completed.includes(id)
  };
  renderHud();
  function resetInputs() {
    for (const key in touches) touches[key] = false;
    touchesMobiles.clear();
    mapWasUp.fille = mapWasUp.garcon = false;
    document.querySelectorAll('.is-pressed').forEach(button => button.classList.remove('is-pressed'));
  }
  function setResetConfirmation(open) {
    resetConfirmation.hidden = !open;
    resetButton.setAttribute('aria-expanded', String(open));
  }
  function show(name) {
    Object.entries(screens).forEach(([id, element]) => element.hidden = id !== name);
    window.talScreen = name;
    controls.hidden = name === 'anglais-tresor' || name === 'torah-levels' || name === 'maths-levels' || name === 'maths-tresor' || name === 'tables' ||
      (name === 'niveau' && document.getElementById('desert-stage').hidden);
    resetOptions.hidden = name !== 'accueil' && name !== 'carte';
    setResetConfirmation(false);
    if (name === 'carte') {
      treasureButton.hidden = !treasureFragments.has(1);
      mathTreasureButton.hidden = !mathFragments.has(1);
      englishMapButton.hidden = !englishFragments.size;
    }
    resetInputs();
  }
  window.talOpenMap = () => {
    if (window.talScreen !== 'accueil') return;
    for (const [p, x] of [[fille, 80], [garcon, 170]]) {
      p.x=x; p.y=MAP_GROUND-p.hauteur; p.vx=p.vy=0; p.auSol=true; p.special=null;
    }
    show('carte');
    window.talUpdatePortalLights?.();
  };
  function showTorahLevels() {
    const count = treasureFragments.size;
    document.getElementById('torah-levels-progress').textContent = `${count} fragment${count === 1 ? '' : 's'} sur 3`;
    document.getElementById('torah-ouvrir-jerusalem').disabled = !treasureFragments.has(1);
    const sinai = document.getElementById('torah-sinai');
    sinai.disabled = !treasureFragments.has(2);
    sinai.textContent = sinai.disabled ? '3. Mont Sinaï · Verrouillé' : '3. Mont Sinaï';
    show('torah-levels');
    document.getElementById('torah-levels-title').focus();
  }
  function openJerusalem() {
    if (!treasureFragments.has(1)) return;
    window.talLeaveSarah();
    show('jerusalem');
    window.talStartJerusalem();
    document.getElementById('jerusalem-title').focus();
  }
  function openSinai() {
    if (!treasureFragments.has(2)) return;
    window.talLeaveSarah();
    show('sinai');
    window.talStartSinai();
    document.getElementById('sinai-title').focus();
  }
  let adventureWorld = 2;
  function showMathLevels(world = adventureWorld) {
    adventureWorld = world;
    const english = world === 3;
    const fragments = english ? englishFragments : mathFragments;
    document.getElementById('maths-levels-title').textContent = english ? 'Les trois niveaux d’anglais' : 'Les trois niveaux de Mathématiques';
    document.getElementById('maths-aventure-back').textContent = english ? '← Retour aux niveaux d’anglais' : '← Retour aux niveaux de Mathématiques';
    document.getElementById('maths-aventure-game').setAttribute('aria-label', english ? 'Parcours d’anglais' : 'Parcours de Mathématiques');
    document.getElementById('maths-levels-progress').textContent =  `${fragments.size} fragment${fragments.size === 1 ? '' : 's'} sur 3`;
    for (const [i, level] of (english ? englishLevels : mathLevels).entries()) {
      const button = document.getElementById('maths-level-' + (i + 1));
      button.disabled = i > 0 && !fragments.has(i);
      button.textContent = `${i + 1}. ${level.title}${button.disabled ? ' · Verrouillé' : fragments.has(i + 1) ? ' · Terminé' : ''}`;
    }
    window.talLeaveSarah();
    show('maths-levels');
    document.getElementById('maths-levels-title').focus();
  }
  function openMath(level, world = adventureWorld) {
    const english = world === 3;
    const fragments = english ? englishFragments : mathFragments;
    if (!window.talProgress.isUnlocked(world) || !(english ? englishLevels : mathLevels)[level - 1] ||
        (level > 1 && !fragments.has(level - 1))) return;
    window.talLeaveSarah();
    show('maths-aventure');
    adventureWorld = world;
    window.talStartMath(level, english);
    document.getElementById('maths-aventure-title').focus();
  }
  function startWorld(world) {
    document.getElementById('world-title').textContent = `Monde ${world} — ${portalNames[world-1]}`;
    document.getElementById('desert-stage').hidden = world !== 1;
    document.getElementById('world-placeholder').hidden = world === 1;
    if (world === 1) window.talStartDesert();
    show('niveau');
  }
  window.talEnterWorld = (world) => {
    if (window.talScreen !== 'carte') return;
    if (!window.talProgress.isUnlocked(world)) {
      status.textContent = 'Ce monde est encore verrouillé !';
      return;
    }
    if (world === 1 && treasureFragments.has(1)) showTorahLevels();
    else if (world === 2 || world === 3) showMathLevels(world);
    else startWorld(world);
  };
  function returnToHome() {
    for (const [p,x] of [[fille,160],[garcon,550]]) {
      p.x=x; p.y=sol-p.hauteur; p.vx=p.vy=0; p.auSol=true; p.special=null;
    }
    show('accueil');
  }
  document.getElementById('retour-accueil').addEventListener('click', returnToHome);
  resetButton.addEventListener('click', () => {
    const open = resetConfirmation.hidden;
    setResetConfirmation(open);
    if (open) cancelReset.focus();
  });
  cancelReset.addEventListener('click', () => {
    setResetConfirmation(false);
    resetButton.focus();
  });
  document.getElementById('valider-recommencer').addEventListener('click', () => {
    if (resetOptions.hidden || resetConfirmation.hidden) return;
    window.talLeaveSarah();
    state.lives = startingLives;
    state.stars = 0;
    completed.length = 0;
    torahTokens.clear();
    treasureFragments.clear();
    mathFragments.clear();
    englishFragments.clear();
    treasureButton.hidden = true;
    mathTreasureButton.hidden = true;
    status.textContent = defaultMapMessage;
    persist();
    renderHud();
    window.talUpdatePortalLights();
    returnToHome();
    document.getElementById('titre-jeu').focus();
  });
  function returnToMap() {
    for (const [p, x] of [[fille, MAP_PORTALS[0] - 70], [garcon, MAP_PORTALS[0] + 20]]) {
      p.x = x;
      p.y = MAP_GROUND - p.hauteur;
      p.vx = p.vy = 0;
      p.auSol = true;
      p.special = null;
    }
    show('carte');
    window.talUpdatePortalLights();
  }
  window.talMeetSarah = () => {
    if (window.talScreen !== 'niveau') return;
    show('sarah');
    window.talStartSarah(1);
  };
  window.talMeetYaacov = () => {
    if (window.talScreen !== 'jerusalem') return;
    show('sarah');
    window.talStartSarah(2);
  };
  window.talMeetMoise = () => {
    if (window.talScreen !== 'sinai') return;
    show('sarah');
    window.talStartSarah(3);
  };
  window.talMeetMathHero = level => {
    if (window.talScreen !== 'maths-aventure') return;
    show('sarah');
    window.talStartSarah(level + (adventureWorld === 3 ? 6 : 3));
  };
  window.talEnterJerusalemCave = () => {
    if (window.talScreen !== 'jerusalem') return;
    show('sous-sols');
    window.talStartCave();
    document.getElementById('sous-sols-title').focus();
  };
  window.talExitJerusalemCave = () => {
    if (window.talScreen !== 'sous-sols') return;
    show('jerusalem');
    window.talResumeJerusalem();
    document.getElementById('jerusalem-title').focus();
  };
  window.talSetSarahControls = visible => {
    if (window.talScreen !== 'sarah') return;
    resetInputs();
    controls.hidden = !visible;
  };
  treasureButton.addEventListener('click', () => {
    if (window.talScreen !== 'carte' || !treasureFragments.has(1)) return;
    show('sarah');
    window.talShowTorahFragment();
  });
  englishMapButton.addEventListener('click', () => {
    if (window.talScreen !== 'carte' || !englishFragments.size) return;
    show('sarah');
    window.talShowEnglishFragment();
  });
  document.getElementById('ouvrir-loupe').addEventListener('click', () => {
    if (window.talScreen !== 'sarah' || englishFragments.size !== 3) return;
    window.talLeaveSarah();
    show('anglais-tresor');
    document.getElementById('loupe-title').focus();
  });
  document.getElementById('anglais-back').addEventListener('click', returnToMap);
  mathTreasureButton.addEventListener('click', () => {
    if (window.talScreen !== 'carte' || !mathFragments.has(1)) return;
    show('sarah');
    window.talShowMathFragment();
  });
  for (let level = 1; level <= 3; level++) {
    document.getElementById('maths-level-' + level).addEventListener('click', () => openMath(level));
  }
  document.getElementById('suite-maths').addEventListener('click', () => {
    const count = adventureWorld === 3 ? englishFragments.size : mathFragments.size;
    if (count < 3) openMath(count + 1);
  });
  document.getElementById('ouvrir-tresor-maths').addEventListener('click', () => {
    if (window.talScreen !== 'sarah' || !hasMathMap()) return;
    window.talLeaveSarah();
    show('maths-tresor');
    document.getElementById('maths-tresor-title').focus();
  });
  document.getElementById('maths-tresor-back').addEventListener('click', returnToMap);
  document.getElementById('maths-levels-back').addEventListener('click', returnToMap);
  document.getElementById('maths-aventure-back').addEventListener('click', () => showMathLevels());
  document.getElementById('torah-rejouer').addEventListener('click', () => startWorld(1));
  document.getElementById('torah-ouvrir-jerusalem').addEventListener('click', openJerusalem);
  document.getElementById('sarah-jerusalem').addEventListener('click', openJerusalem);
  document.getElementById('jerusalem-back').addEventListener('click', showTorahLevels);
  document.getElementById('torah-sinai').addEventListener('click', openSinai);
  document.getElementById('suite-sinai').addEventListener('click', openSinai);
  document.getElementById('grotte-back').addEventListener('click', window.talExitJerusalemCave);
  document.getElementById('suivre-carte').addEventListener('click', () => {
    if (window.talScreen !== 'sarah' || !hasFullMap()) return;
    window.talLeaveSarah();
    show('tables');
    document.getElementById('tables-title').focus();
  });
  document.getElementById('tables-back').addEventListener('click', returnToMap);
  document.getElementById('sinai-back').addEventListener('click', showTorahLevels);
  document.getElementById('torah-levels-back').addEventListener('click', returnToMap);
  document.getElementById('retour-carte').addEventListener('click', returnToMap);
  document.getElementById('sarah-back').addEventListener('click', () => {
    window.talLeaveSarah();
    returnToMap();
  });
})();
