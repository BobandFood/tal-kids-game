const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
function start(initial) {
 const events = {}, elements = {};
 const desertTransforms = [];
 const timers = new Map();
 let timerId = 0;
 function el(id) { return elements[id] ||= {id, width:['jerusalem-game','sinai-game','grotte-game','maths-aventure-game'].includes(id)?760:800, height:['jerusalem-game','sinai-game','grotte-game','maths-aventure-game'].includes(id)?500:450, hidden:false, textContent:'', style:{}, dataset:{}, children:[], focus(){}, classList:{toggle(){}, remove(){}, add(){}}, setAttribute(){}, appendChild(x){this.children.push(x)}, addEventListener(name, fn){this[name]=fn}, getContext(){return {setTransform(){},clearRect(){},save(){},restore(){},scale(){},translate(x){if (id === 'level-game') desertTransforms.push(x)},beginPath(){},arc(){},stroke(){},fill(){},fillRect(){},fillText(){},drawImage(){}}}}; }
 let saved=initial;
 const context={console,setTimeout: fn => { timers.set(++timerId, fn); return timerId; },clearTimeout: id => timers.delete(id),document:{getElementById:el,querySelector:()=>el('controls'),querySelectorAll:()=>[],createElement:()=>el(Math.random()),addEventListener(){}},localStorage:{getItem:()=>saved,setItem:(_,value)=>{saved=value}},Image:class {constructor(){this.complete=true;this.naturalWidth=1536;this.naturalHeight=1024}},requestAnimationFrame(fn){context.nextFrame=fn},addEventListener(name,fn){(events[name] ||= []).push(fn)}};
 context.window=context; vm.createContext(context);
 for(const f of ['game.js','mobile-controls.js','desert.js','maths-data.js','anglais-data.js','jerusalem.js','sarah.js','navigation.js'])vm.runInContext(fs.readFileSync(f,'utf8').replace('  let activeMath = 0;', '  window.testEnglishRoutes = englishRoutes; window.testMathRoutes = mathRoutes; let activeMath = 0;'),context,{filename:f});
 return {context,events,elements,desertTransforms,timers,save:()=>saved, eval:s=>vm.runInContext(s,context)};
}
let t=start(); let w=t.context;
assert.deepEqual(Array.from({length:5},(_,i)=>w.talProgress.isUnlocked(i+1)),[true,false,false,false,false]);
assert.equal(w.talProgress.completeWorld(2),false);
assert.equal(w.talProgress.completeWorld(1),false);
w.talProgress.awardTorahFragment(2);
assert.deepEqual(Array.from(w.talProgress.getTreasureFragments()), []);
w.talProgress.awardTorahFragment(1);
assert.equal(w.talProgress.isUnlocked(2),false);
w.talProgress.awardTorahFragment(2);
assert.equal(w.talProgress.isUnlocked(2),false);
w.talProgress.awardTorahFragment(3);
assert.equal(w.talProgress.isCompleted(1),true);
assert.equal(w.talProgress.isUnlocked(2),true);
assert.deepEqual(t.elements['portal-locks'].children.map(x=>x.hidden),[true,true,false,false,false]);
w.talProgress.addStars(7); w.talProgress.loseLife();
t=start(t.save()); w=t.context;
assert.equal(w.talProgress.isUnlocked(2),true); assert.equal(w.talProgress.get().stars,7); assert.equal(w.talProgress.get().lives,2);
assert.equal(t.elements['tal-stars'].textContent,'7 / 50');
assert.equal(w.talProgress.isUnlocked(6),false);
assert.equal(w.talProgress.completeWorld(2),false);
for (let id=1;id<=3;id++) w.talProgress.awardMathFragment(id);
assert.equal(w.talProgress.completeWorld(3),false);
for (let id=1;id<=3;id++) w.talProgress.awardEnglishFragment(id);
for(let id=2;id<=5;id++) assert.equal(w.talProgress.completeWorld(id),true);
assert.deepEqual(t.elements['portal-locks'].children.map(x=>x.hidden),[true,true,true,true,true]);
t=start(JSON.stringify({completed:[2,4],stars:'bad',lives:'bad'})); w=t.context;
assert.equal(w.talProgress.isUnlocked(2),false); assert.equal(w.talProgress.get().stars,0); assert.equal(w.talProgress.get().lives,3);
let girl=t.eval('fille.x'), boy=t.eval('garcon.x');
t.events.keydown.forEach(fn=>fn({code:'KeyD',repeat:false,preventDefault(){}})); t.events.keydown.forEach(fn=>fn({code:'ArrowLeft',repeat:false,preventDefault(){}})); t.context.nextFrame(16);
assert.ok(t.eval('fille.x')>girl); assert.ok(t.eval('garcon.x')<boy);
w.talOpenMap(); assert.equal(w.talScreen,'carte');
t.eval('fille.x = MAP_PORTALS[0] - fille.largeur/2'); w.talUpdatePortalLights();
assert.equal(t.elements['portal-locks'].children[0].hidden,true);
t.eval("touchesMobiles.add('KeyD')"); const mapX=t.eval('fille.x'); t.context.nextFrame(32); assert.ok(t.eval('fille.x')>mapX); t.eval('touchesMobiles.clear()');
assert.equal(t.elements['portal-locks'].children.filter(x=>!x.hidden).length,4);
w.talEnterWorld(2); assert.equal(w.talScreen,'carte');
w.talEnterWorld(1); assert.equal(w.talScreen,'niveau'); assert.equal(t.elements['world-title'].textContent,'Monde 1 — Torah');
t.elements['retour-carte'].click(); assert.equal(w.talScreen,'carte'); assert.equal(w.talProgress.isCompleted(1),false);
t.elements['retour-accueil'].click(); assert.equal(w.talScreen,'accueil');
console.log('Tests réussis : sauvegarde, progression, cadenas, HUD, déplacements et transitions.');

// Exécute le parcours du désert avec le moteur de déplacement réel.
t = start();
t.context.transforms = t.desertTransforms;
t.eval(`
const assert = (ok, label) => { if (!ok) throw Error(label); };
const step = (count = 1) => { for (let i = 0; i < count; i++) talDrawDesert(16); };
const floor = 450 * 560 / 682;
const width = 800 + 4 * (2048 * 450 / 682 - 800);
const propBands = [[260, 360], [750, 860], [1177, 1308], [1608, 1712]];
const span = propBands.reduce((sum, [l, r]) => sum + r - l, 0);
const panX = x => {
  const inside = propBands.reduce((sum, [l, r]) => sum + Math.max(0, Math.min(x, r) - l), 0);
  return (x - inside) * (width - span * .68) / (2172 - span) + inside * .68;
};
const feet = p => p.y + p.hauteur;
const center = p => p.x + p.largeur / 2;
const drive = (p, x) => {
  for (let i = 0; i < 350 && center(p) < x; i++) step();
  assert(center(p) >= x, 'progression vers ' + x + ', position ' + center(p));
};
const place = (p, x) => {
  p.x = x - p.largeur / 2;
  p.y = floor - p.hauteur;
  p.vx = p.vy = 0;
  p.auSol = true;
};
talOpenMap();
talEnterWorld(1);
step();
assert(Math.abs(feet(fille) - floor) < .01, 'sol initial');

for (const [p, right, jump] of [[fille, 'KeyD', 'KeyW'], [garcon, 'ArrowRight', 'ArrowUp']]) {
  talStartDesert();
  touches[right] = true;
  step(80);
  assert(Math.abs(center(p) - (panX(265) - 10)) < .01, 'la caisse peinte bloque la marche');
  assert(talProgress.getTorahTokens().filter(id => id < 2).length === 2, 'collecte unique');
  touches[jump] = true;
  drive(p, panX(361));
  touches[jump] = false;
  drive(p, panX(402));
  assert(transforms.at(-1) < 0, 'le décor défile');
  drive(p, panX(445));
  touches[right] = false;
  step(45);
  assert(p.auSol && center(p) < panX(440), 'retour avant le ravin peint');
  const hud = document.getElementById('level-hud').textContent;
  assert(hud.split(' · ')[p === fille ? 0 : 1].includes('🩶'), 'un cœur perdu dans le ravin peint');

  touches[right] = touches[jump] = true;
  drive(p, panX(509));
  touches[right] = touches[jump] = false;
  step(45);
  assert(p.auSol && center(p) > panX(467), 'saut au-dessus du ravin');

  touches[right] = true;
  drive(p, panX(655));
  touches[right] = false;
  touches[jump] = true;
  step();
  touches[jump] = false;
  step(35);
  const branchY = floor - 90 + (243 - 240) * 90 / 200;
  assert(p.auSol && Math.abs(feet(p) - branchY) < .01, 'atterrissage sur la branche');
  touches[right] = true;
  drive(p, panX(735));
  assert(p.auSol && Math.abs(feet(p) - branchY) < .01, 'marche sur la branche');

  for (const [before, after] of [[855, 969], [1333, 1441], [1821, 1934]]) {
    place(p, panX(before));
    touches[jump] = true;
    drive(p, panX(after));
    touches[jump] = touches[right] = false;
    step(42);
    assert(p.auSol && Math.abs(feet(p) - floor) < .01, 'atterrissage après le ravin '+before);
    touches[right] = true;
  }
  assert(!document.getElementById('level-status').textContent.includes('Bravo'), 'le dernier ravin précède le drapeau');
  drive(p, width - 112);
  assert(Math.abs(transforms.at(-1) + width - 800) < .01, 'défilement complet');
  for (let i = 0; i < 8 && talScreen === 'niveau'; i++) step();
  assert(talScreen === 'sarah' && talSarahWalking(), 'le drapeau mène directement à Sarah');
  assert(!talProgress.isCompleted(1) && !talProgress.isUnlocked(2), 'la récompense attend le quiz');
  if (p === fille) {
    document.getElementById('sarah-back').click();
    talEnterWorld(1);
  }
}
touches.ArrowRight = true;
for (let i = 0; i < 180 && talSarahWalking(); i++) talDrawSarah(16);
assert(!talSarahWalking() && !document.getElementById('sarah-quiz').hidden, 'Sarah pose ses questions au bout du chemin');
const click = id => document.getElementById(id).click();
click('sarah-answer-0');
assert(document.getElementById('sarah-question').textContent === 'Quel était mon nom avant Sarah ?', 'une mauvaise réponse permet de réessayer');
assert(document.getElementById('sarah-answer-1').textContent === 'Saraï', 'Saraï est proposé');
assert(talProgress.getTreasureFragments().length === 0, 'pas de fragment après une erreur');
click('sarah-answer-1');
click('sarah-answer-2');
assert(talProgress.getTreasureFragments().length === 0, 'pas de fragment après seulement deux bonnes réponses');
click('sarah-answer-0');
assert(!document.getElementById('sarah-cinematic').hidden, 'une cinématique précède le fragment');
assert(talProgress.getTreasureFragments().length === 1 && !talProgress.isCompleted(1), 'fragment sauvegardé sans terminer Torah');
`);
assert.equal(t.timers.size, 1);
[...t.timers.values()][0]();
assert.equal(t.elements['sarah-reward'].hidden, false);
assert.equal(t.elements['sarah-fragment-count'].textContent, '1 pièce sur 3');
t.elements['sarah-back'].click();
assert.equal(t.context.talScreen, 'carte');
assert.equal(t.elements['voir-carte-tresor'].hidden, false);
t.elements['voir-carte-tresor'].click();
assert.equal(t.elements['sarah-reward'].hidden, false);
const savedTokens = t.context.talProgress.getTorahTokens();
const restarted = start(t.save()).context;
assert.deepEqual(Array.from(restarted.talProgress.getTorahTokens()), Array.from(savedTokens));
assert.equal(restarted.talProgress.collectTorahToken(0), false);
assert.deepEqual(Array.from(restarted.talProgress.getTreasureFragments()), [1]);
restarted.talProgress.awardTorahFragment();
assert.deepEqual(Array.from(restarted.talProgress.getTreasureFragments()), [1]);
console.log('Tests réussis : défilement, collisions, sauts, pertes de cœur, collecte persistante et arrivée au drapeau.');

const reset = start(t.save());
const clickReset = id => reset.elements[id].click();
reset.context.talOpenMap();
assert.equal(reset.context.talProgress.isUnlocked(2), false);
clickReset('recommencer');
assert.equal(reset.elements['confirmer-recommencer'].hidden, false);
clickReset('annuler-recommencer');
assert.equal(reset.elements['confirmer-recommencer'].hidden, true);
assert.equal(reset.context.talProgress.isUnlocked(2), false);

clickReset('recommencer');
clickReset('valider-recommencer');
assert.equal(reset.context.talScreen, 'accueil');
assert.deepEqual(JSON.parse(reset.save()), {
 lives: 3, stars: 0, completed: [], torahTokens: [], treasureFragments: [], mathFragments: [], englishFragments: []
});
const fresh = start(reset.save());
fresh.context.talOpenMap();
assert.equal(fresh.context.talProgress.isUnlocked(2), false);
assert.equal(fresh.elements['voir-carte-tresor'].hidden, true);
fresh.context.talEnterWorld(1);
fresh.context.talMeetSarah();
fresh.eval('garcon.x = 580; talDrawSarah(16);');
assert.equal(fresh.elements['sarah-count'].textContent, 'Sarah · Question 1 sur 3');
console.log('Tests réussis : annulation, nouvelle partie après rechargement et retour du quiz de Sarah.');

const legacy = start(JSON.stringify({ lives: 2, stars: 16, completed: [1], treasureFragments: [1] }));
assert.equal(legacy.context.talProgress.isUnlocked(2), false);
assert.equal(legacy.context.talProgress.get().stars, 16);
assert.deepEqual(Array.from(legacy.context.talProgress.getTreasureFragments()), [1]);
legacy.context.talOpenMap();
legacy.context.talEnterWorld(1);
assert.equal(legacy.context.talScreen, 'torah-levels');
assert.equal(legacy.elements['torah-sinai'].disabled, true);
legacy.elements['torah-ouvrir-jerusalem'].click();
assert.equal(legacy.context.talScreen, 'jerusalem');
legacy.eval(`
  const zoom = 500 / 362;
  const cityWidth = 1086 * zoom;
  const cityFloor = 244 * zoom;
  const center = () => garcon.x + garcon.largeur / 2;
  const at = (x,y) => {
    garcon.x = x - garcon.largeur / 2;
    garcon.y = y - garcon.hauteur;
    garcon.vy = 0;
    garcon.auSol = true;
  };
  touches.ArrowRight = true;
  for (let i = 0; i < 40; i++) talDrawJerusalem(16);
  if (Math.abs(center() - (146 * zoom - 9)) > .01) throw Error('rocher de Jérusalem');
  touches.ArrowUp = true;
  for (let i = 0; i < 34; i++) talDrawJerusalem(16);
  if (center() <= 184 * zoom) throw Error('saut au-dessus du rocher');
  touches.ArrowRight = touches.ArrowUp = false;
  at(273 * zoom, cityFloor);
  for (let i = 0; i < 70; i++) talDrawJerusalem(16);
  if (!document.getElementById('jerusalem-hearts').textContent.split(' · ')[1].includes('🩶')) throw Error('le fossé coûte un cœur');
  at(574 * zoom, cityFloor);
  for (let i = 0; i < 50 && talScreen === 'jerusalem'; i++) talDrawJerusalem(16);
  if (talScreen !== 'sous-sols') throw Error('passage secret de Jérusalem');
  garcon.x = 640;
  talDrawJerusalem(16);
  if (talScreen !== 'jerusalem' || center() <= 595 * zoom) throw Error('sortie des sous-sols');
  at(cityWidth - 77, cityFloor);
  talDrawJerusalem(16);
  if (talScreen !== 'sarah') throw Error('arrivée de Jérusalem');
  garcon.x = 580;
  talDrawSarah(16);
`);
assert.match(legacy.elements['sarah-count'].textContent, /Yaacov/);
legacy.elements['sarah-answer-0'].click();
assert.deepEqual(Array.from(legacy.context.talProgress.getTreasureFragments()), [1]);
legacy.elements['sarah-answer-1'].click();
legacy.elements['sarah-answer-0'].click();
legacy.elements['sarah-answer-2'].click();
assert.deepEqual(Array.from(legacy.context.talProgress.getTreasureFragments()), [1, 2]);
assert.equal(legacy.elements['sarah-cinematic'].hidden, false);
assert.equal(legacy.elements['rencontre-remise'].src, 'assets/yaacov-remet-la-carte.webp');
assert.equal(legacy.timers.size, 1);
[...legacy.timers.values()][0]();
assert.equal(legacy.elements['sarah-reward-title'].textContent, 'Les deux fragments assemblés');
assert.equal(legacy.elements['puzzle-piece-2'].hidden, false);
assert.equal(legacy.elements['puzzle-missing-2'].hidden, true);
assert.equal(legacy.elements['sarah-fragment-count'].textContent, '2 pièces sur 3');
assert.equal(legacy.context.talProgress.isUnlocked(2), false);
legacy.elements['suite-sinai'].click();
assert.equal(legacy.context.talScreen, 'sinai');
assert.equal(start(legacy.save()).context.talProgress.isUnlocked(2), false);
legacy.eval(`
  const mountainFloor = 175 * (500 / 362);
  at(244 * (500 / 362), mountainFloor);
  for (let i = 0; i < 70; i++) talDrawJerusalem(16);
  if (!document.getElementById('sinai-hearts').textContent.split(' · ')[1].includes('🩶')) throw Error('ravin du Sinaï');
  at(1086 * (500 / 362) - 78, mountainFloor);
  talDrawJerusalem(16);
  if (talScreen !== 'sarah') throw Error('arrivée du Sinaï');
  garcon.x = 580;
  talDrawSarah(16);
`);
assert.match(legacy.elements['sarah-count'].textContent, /Moché/);
legacy.elements['sarah-answer-0'].click();
legacy.elements['sarah-answer-2'].click();
assert.deepEqual(Array.from(legacy.context.talProgress.getTreasureFragments()), [1, 2]);
legacy.elements['sarah-answer-1'].click();
assert.equal(legacy.elements['rencontre-remise'].src, 'assets/moche-remet-la-carte.webp');
[...legacy.timers.values()][0]();
assert.equal(legacy.elements['puzzle-piece-3'].hidden, false);
assert.equal(legacy.elements['puzzle-missing-3'].hidden, true);
assert.equal(legacy.elements['sarah-fragment-count'].textContent, '3 pièces sur 3');
legacy.elements['suivre-carte'].click();
assert.equal(legacy.context.talScreen, 'tables');
assert.equal(start(legacy.save()).context.talProgress.isUnlocked(2), true);
console.log('Tests réussis : anciennes sauvegardes, Jérusalem, fossés, sous-sols, quiz de Yaacov et Moché, carte complète et Tables de la Loi.');

// Mathématiques: preserve Torah's save, unlock each level in sequence and reveal one map.
const maths = start(JSON.stringify({ completed: [1], treasureFragments: [1,2,3], stars: 12 }));
const mw = maths.context;
const clickMath = id => maths.elements[id].click();
assert.equal(mw.talProgress.isUnlocked(2), true);
assert.equal(mw.talProgress.isUnlocked(3), false);
mw.talProgress.awardMathFragment(2);
assert.deepEqual(Array.from(mw.talProgress.getMathFragments()), []);
mw.talOpenMap();
mw.talEnterWorld(2);
assert.equal(mw.talScreen, 'maths-levels');
assert.equal(maths.elements['maths-level-2'].disabled, true);

for (let level = 1; level <= 3; level++) {
  if (level === 1) clickMath('maths-level-1');
  else clickMath('suite-maths');
  assert.equal(mw.talScreen, 'maths-aventure');
  const config = maths.eval(`mathLevels[${level - 1}]`);
  assert.equal(config.drawing.patrols.length, 6);
  assert.equal(config.drawing.patrols.filter(p => p[0] === 0).length, 3);
  assert.equal(config.drawing.patrols.filter(p => p[0] === 1).length, 3);
  assert.equal(config.drawing.stars.length, 5);
  const scale = 500 / config.drawing.height;
  const floor = config.drawing.floor * scale;
  const gap = (config.drawing.ground[0][1] + config.drawing.ground[1][0]) / 2 * scale;
  assert.equal(config.drawing.hazards, undefined);
  const moveTo = (x, y=floor) => maths.eval(`garcon.x=${x}-garcon.largeur/2; garcon.y=${y}-garcon.hauteur; garcon.vy=0; garcon.auSol=true; garcon.special=null;`);
  assert.equal(maths.elements['maths-aventure-score'].textContent, '✡ 0 / 5');
  moveTo(gap);
  for (let t=0;t<70;t++) mw.talDrawJerusalem(16);
  assert.match(maths.elements['maths-aventure-hearts'].textContent, /Garçon ❤️❤️❤️❤️🩶/);
  const [starX,starY] = config.drawing.stars[0];
  moveTo(starX*scale, starY*scale + 50);
  mw.talDrawJerusalem(16);
  assert.equal(maths.elements['maths-aventure-score'].textContent, '✡ 1 / 5');
  moveTo(config.drawing.width * scale - 80);
  mw.talDrawJerusalem(16);
  assert.equal(mw.talScreen, 'sarah');
  maths.eval('garcon.x=582;');
  mw.talDrawSarah(16);
  assert.match(maths.elements['sarah-count'].textContent, /Question 1 sur 3/);
  const first = config.questions[0].correct;
  clickMath('sarah-answer-' + ((first + 1) % 3));
  assert.match(maths.elements['sarah-feedback'].textContent, /Essaie encore/);
  assert.equal(mw.talProgress.getMathFragments().length, level-1);
  for (const question of config.questions) clickMath('sarah-answer-' + question.correct);
  assert.equal(mw.talProgress.getMathFragments().length, level);
  assert.equal(maths.elements['rencontre-remise'].src, 'assets/maths-' + config.id + '-remise.webp');
  clickMath('sarah-reveal');
  assert.equal(maths.elements['sarah-fragment-count'].textContent, level + (level === 1 ? ' pièce sur 3' : ' pièces sur 3'));
  assert.equal(maths.elements['puzzle-piece-1'].src, 'assets/maths-carte-piece-1.webp');
  assert.equal(maths.elements['puzzle-piece-2'].hidden, level < 2);
  assert.equal(maths.elements['puzzle-piece-3'].hidden, level < 3);
  assert.equal(mw.talProgress.isUnlocked(3), level === 3);
  assert.equal(maths.elements['ouvrir-tresor-maths'].hidden, level < 3);
}
clickMath('ouvrir-tresor-maths');
assert.equal(mw.talScreen, 'maths-tresor');
clickMath('maths-tresor-back');
assert.equal(mw.talScreen, 'carte');
const mathReload = start(maths.save());
assert.deepEqual(Array.from(mathReload.context.talProgress.getMathFragments()), [1,2,3]);
assert.deepEqual(Array.from(mathReload.context.talProgress.getTreasureFragments()), [1,2,3]);
assert.equal(mathReload.context.talProgress.get().stars, 12);
assert.equal(mathReload.context.talProgress.isUnlocked(3), true);
mathReload.context.talOpenMap();
mathReload.elements['voir-carte-maths'].click();
assert.equal(mathReload.elements['puzzle-piece-1'].src, 'assets/maths-carte-piece-1.webp');
mathReload.elements['sarah-back'].click();
mathReload.elements['voir-carte-tresor'].click();
assert.equal(mathReload.elements['puzzle-piece-1'].src, 'assets/carte-assemblee-piece-1.webp');
console.log('Tests réussis : trois niveaux de Mathématiques, 18 ennemis, cœurs, étoiles, neuf questions, carte séparée et sauvegarde.');

// Each enemy's ranged attack really fires and costs a heart.
for (let level = 1; level <= 3; level++) {
  for (const [kind,type] of ['rose','tulipe','ballon','ballon','poussiere','laser'].slice((level-1)*2,level*2).entries()) {
    const shot = start(JSON.stringify({completed:[1], treasureFragments:[1,2,3], mathFragments:Array.from({length:level-1},(_,i)=>i+1)}));
    shot.context.talOpenMap();
    shot.context.talEnterWorld(2);
    shot.elements['maths-level-'+level].click();
    shot.eval(`var route = testMathRoutes[${level-1}];
      var enemy = route.enemies[${kind}];
      for (const foe of route.enemies) foe.defeated = foe !== enemy;
      enemy.x = enemy.from = enemy.to = 155;
      enemy.cooldown = 0;
      var target = route.players[1];
      var other = route.players[0];
      other.hero.x = 0;
      target.hero.x = 65 - target.hero.largeur/2;
      target.hero.y = route.groundY - target.hero.hauteur;
      target.hero.vy = 0;
      target.hero.auSol = true;
      var seen = false;
      for (let tick=0;tick<100;tick++) {
        talDrawJerusalem(16);
        if (route.projectiles.some(p => p.type === '${type}')) seen = true;
        if (target.hearts < 5) break;
      }`);
    assert.equal(shot.eval('seen'),true,type+' tir');
    assert.equal(shot.eval('target.hearts'),4,type+' dégâts');
  }
}
console.log('Tests réussis : les six ennemis types tirent et leurs projectiles retirent un cœur.');

// English uses the adventure controls with its own map and progression.
const london = start(maths.save());
const lw = london.context;
const tap = id => london.elements[id].click();
lw.talOpenMap();
lw.talEnterWorld(3);
assert.match(london.elements['maths-levels-title'].textContent, /anglais/);
assert.equal(london.elements['maths-level-2'].disabled,true);
lw.talProgress.awardEnglishFragment(2);
assert.equal(lw.talProgress.getEnglishFragments().length,0);
for(let n=1; n<=3; n++){
  tap(n===1?'maths-level-1':'suite-maths');
  const route = lw.testEnglishRoutes[n-1];
  // Check the panorama after the camera translation, including the last frame.
  let translation = 0;
  const layers = [];
  const oldTranslate = route.view.translate;
  const oldDraw = route.view.drawImage;
  route.view.translate = x => { translation = x; };
  route.view.drawImage = (img,x,y,width,height) => {
    if (img === route.backdrop) layers.push([x+translation,y,x+translation+width,y+height]);
  };
  for (const ratio of [0,.25,.5,.75,1]) {
    const hero = route.players[1].hero;
    hero.x = (route.worldWidth-route.stage.width)*ratio+route.stage.width*.42-hero.largeur/2;
    lw.talDrawJerusalem(16);
  }
  assert.equal(layers.length,5);
  for (const [left,top,right,bottom] of layers) {
    assert.ok(left <= .001 && right >= route.stage.width-.001 && top<=0 && bottom>=route.stage.height);
  }
  route.view.translate = oldTranslate;
  route.view.drawImage = oldDraw;
  assert.equal(route.enemies.length,6);
  assert.equal(route.stars.length,5);
  assert.equal(lw.talScreen,'maths-aventure');
  const data = london.eval('englishLevels['+(n-1)+']');
  for (const attack of data.attacks) {
    tap('maths-aventure-retry');
    const enemy = route.enemies.find(e=>e.attack===attack);
    for(const foe of route.enemies) foe.defeated = foe!==enemy;
    enemy.x=enemy.from=enemy.to=155;
    enemy.cooldown=0;
    london.eval('garcon.x=65-garcon.largeur/2; fille.x=0;');
    for(let i=0;i<90 && route.players[1].hearts===5;i++) lw.talDrawJerusalem(16);
    assert.equal(route.players[1].hearts,4,attack);
  }
  london.eval('garcon.x='+ (route.worldWidth-103)+';');
  lw.talDrawJerusalem(16);
  assert.equal(lw.talScreen,'sarah');
  london.eval('garcon.x=450;');
  lw.talDrawSarah(16);
  assert.equal(data.questions.length,3);
  for(const [i,q] of data.questions.entries()){
    assert.ok(london.elements['sarah-count'].textContent.includes(data.guests[i%2]));
    tap('sarah-answer-'+((q.correct+1)%3));
    assert.match(london.elements['sarah-feedback'].textContent,/Essaie encore/);
    assert.equal(lw.talProgress.getEnglishFragments().length,n-1);
    tap('sarah-answer-'+q.correct);
    assert.equal(london.elements['sarah-answer-'+q.correct].dataset.result,'correct');
    const [timer, advance] = [...london.timers].at(-1);
    london.timers.delete(timer);
    advance();
  }
  assert.equal(london.elements['rencontre-remise'].hidden,true);
  assert.equal(london.elements['anglais-ecrin'].dataset.piece,String(n));
  tap('sarah-reveal');
  assert.equal(london.elements['puzzle-piece-1'].src,'assets/anglais-carte-piece-1.webp');
  assert.equal(london.elements['ouvrir-loupe'].hidden,n!==3);
  assert.equal(lw.talProgress.isUnlocked(4),n===3);
  assert.equal(start(london.save()).context.talProgress.getEnglishFragments().length,n);
}
tap('ouvrir-loupe');
assert.equal(lw.talScreen,'anglais-tresor');
tap('anglais-back');
tap('voir-carte-anglais');
assert.equal(london.elements['ouvrir-loupe'].hidden,false);
tap('sarah-back');
tap('recommencer');
tap('valider-recommencer');
assert.equal(lw.talProgress.getEnglishFragments().length,0);
console.log('Anglais : 6 attaques, 9 questions, progression, loupe et réinitialisation vérifiées.');
