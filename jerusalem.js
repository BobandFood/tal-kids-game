(() => {
  const get = id => document.getElementById(id);
  const image = source => {
    const result = new Image();
    result.src = 'assets/' + source;
    return result;
  };
  const flag = image('torah-drapeau-arrivee.png');
  const projectileArt = {
    rose: image('maths-tir-rose.webp'),
    tulipe: image('maths-tir-tulipe.webp'),
    ballon: image('maths-tir-ballon.webp'),
    poussiere: image('maths-tir-poussiere.webp')
  };
  const projectileSpeed = { rose: 155, tulipe: 155, ballon: 175, poussiere: 145, laser: 220 };
  const projectileSizes = { rose: 34, tulipe: 34, ballon: 26, poussiere: 36, laser: 31 };
  Object.assign(projectileSpeed, {rouge:205, bleu:205, bille:168, coeur:150, vert:162});
  const colors = {rouge:'#ff163c', bleu:'#00aaff', bille:'#ff27ae', coeur:'#ee0637', vert:'#6cd900'};
  const star = image('maguen-david-plein.png');
  const mathFlag = image('maths-drapeau.webp');
  const caveArt = image('jerusalem-sous-sols.webp');
  const caveCanvas = get('grotte-game');
  const caveView = caveCanvas.getContext('2d');
  const caveFloor = 374;
  const people = [
    [fille, ['KeyA', 'KeyD', 'KeyW'], 'Fille', 74],
    [garcon, ['ArrowLeft', 'ArrowRight', 'ArrowUp'], 'Garçon', 123]
  ];
  const small = image('jerusalem-monstre.webp');
  const guard = image('jerusalem-garde.webp');
  const pharaoh = image('sinai-pharaon.webp');
  const rival = image('sinai-rival.webp');

  function route(id, source, drawing, finish) {
    const stage = get(id + '-game');
    const scale = stage.height / drawing.height;
    const groundY = drawing.floor * scale;
    const worldWidth = drawing.width * scale;
    const surfaces = [
      ...drawing.ground.map(([left, right]) => ({ left, right, top: drawing.floor, ground: true })),
      ...drawing.props.map(([left, right, top]) => ({ left, right, top })),
      ...(drawing.branches ?? []).map(([left, right, top]) => ({ left, right, top, oneWay: true }))
    ].map(s => ({ ...s, left: s.left * scale, right: s.right * scale, top: s.top * scale }));
    return { stage, view: stage.getContext('2d'), hud: get(id + '-hearts'), status: get(id + '-status'),
      retry: get(id + '-retry'), backdrop: image(source), groundY, worldWidth, surfaces,
      secret: drawing.secret?.map(x => x * scale), finish, finishX: worldWidth - 90,
      math: drawing.math, startOffset: drawing.startOffset ?? 49, fallY: drawing.fallDepth ? groundY + drawing.fallDepth * scale : stage.height + 29,
      projectiles: [],
      stars: (drawing.stars ?? []).map(([x,y]) => ({ x:x * scale,y:y * scale,collected:false })),
      players: people.map(([hero, keys, name, start]) => ({ hero, keys, name, start })),
      enemies: drawing.enemies.map(([art, from, to, height, speed, attack]) => ({
        art, from: from * scale, to: to * scale, height, speed, attack
      })) };
  }

  // Coordonnées relevées sur des vues de référence de 1086 × 362 pixels.
  const city = route('jerusalem', 'jerusalem-ravins.webp', {
    width: 1086, height: 362, floor: 244,
    ground: [[0, 255], [290, 552], [595, 800], [836, 1086]],
    props: [[146, 184, 225], [420, 453, 230], [699, 734, 228], [1002, 1040, 224]],
    branches: [[273, 325, 190], [754, 795, 197]],
    secret: [552, 595],
    enemies: [[small, 197, 233, 51, .83], [guard, 324, 393, 68, .69],
      [small, 472, 523, 51, .88], [guard, 621, 675, 70, .67],
      [small, 742, 777, 52, .87], [guard, 860, 960, 70, .71]]
  }, () => window.talMeetYaacov());
  const mountain = route('sinai', 'sinai-panorama.webp', {
    width: 1086, height: 362, floor: 175,
    ground: [[0, 227], [263, 473], [510, 744], [773, 1086]],
    props: [[132, 175, 154], [345, 394, 155], [602, 656, 156], [849, 894, 156]],
    enemies: [[pharaoh, 183, 213, 68, .65], [rival, 287, 326, 72, .72],
      [pharaoh, 407, 452, 68, .72], [rival, 548, 580, 72, .75],
      [pharaoh, 684, 722, 68, .72], [rival, 925, 989, 73, .76]]
  }, () => window.talMeetMoise());

  const mathRoutes = mathLevels.map((level, index) => {
    const monsters = [image(`maths-${level.id}-ennemi-1.webp`), image(`maths-${level.id}-ennemi-2.webp`)];
    return route('maths-aventure', `maths-${level.id}-route.webp`, {
      ...level.drawing,
      math: true,
      enemies: level.drawing.patrols.map(([kind, from, to]) =>
        [monsters[kind], from, to, kind === 0 ? 55 : 64, kind === 0 ? .85 : .69, level.attacks[kind]])
    }, () => window.talMeetMathHero(index + 1));
  });
  const englishRoutes = englishLevels.map((level, index) => {
    const prefix = 'anglais-' + level.id;
    const enemies = [1,2].map(n => image(prefix + '-ennemi-' + n + '.webp'));
    const course = route('maths-aventure', prefix + '-route.webp', {
      ...level.drawing, math: true,
      enemies: level.drawing.patrols.map(([kind,from,to]) =>
        [enemies[kind],from,to,66,.74,level.attacks[kind]])
    }, () => window.talMeetMathHero(index + 1));
    course.tiles = [image(prefix + '-sol.webp'), image(prefix + '-plateforme.webp')];
    return course;
  });
  let activeRoutes = mathRoutes;
  let activeMath = 0;
  function renderStars(level) {
    if (level.math) get('maths-aventure-score').textContent = `✡ ${level.stars.filter(star => star.collected).length} / ${level.stars.length}`;
  }
  const center = hero => hero.x + hero.largeur / 2;
  const feet = hero => hero.y + hero.hauteur;
  function position(hero, middle, floor) {
    hero.x = middle - hero.largeur / 2;
    hero.y = floor - hero.hauteur;
    hero.vx = hero.vy = 0;
    hero.auSol = true;
    hero.special = null;
  }
  function hearts(level) {
    level.hud.textContent = level.players.map(p =>
      `${p.name} ${'❤️'.repeat(p.hearts)}${'🩶'.repeat(5 - p.hearts)}`).join(' · ');
  }
  function start(level) {
    level.leader = garcon;
    level.secretSeen = false;
    for (const p of level.players) {
      p.hearts = 5;
      p.shield = 0;
      p.checkpoint = (level.math ? Math.max(0, p.start - level.startOffset) : p.start) + p.hero.largeur / 2;
      p.checkpointY = level.groundY;
      position(p.hero, p.checkpoint, p.checkpointY);
    }
    level.projectiles.length = 0;
    for (const [index, enemy] of level.enemies.entries()) {
      enemy.x = enemy.to;
      enemy.direction = -1;
      enemy.step = 0;
      enemy.defeated = false;
      enemy.slash = 0;
      enemy.cooldown = 1600 + index * 130;
      enemy.windup = 0;
    }
    level.retry.hidden = true;
    level.status.textContent = '';
    for (const star of level.stars) star.collected = false;
    hearts(level);
    renderStars(level);
  }
  function hurt(level, p, fall = false) {
    if (!p.hearts || (p.shield && !fall)) return;
    p.hearts--;
    p.shield = 950;
    hearts(level);
  }
  function move(level, p, delta) {
    const hero = p.hero;
    const oldX = center(hero);
    const oldFeet = feet(hero);
    p.shield = Math.max(0, p.shield - delta);
    const speed = hero.vitesse;
    hero.vitesse *= level.math ? .7 : .62;
    deplacer(hero, ...p.keys, Infinity, level.worldWidth);
    hero.vitesse = speed;
    if (hero.special) avancerSpecial(hero, delta);
    hero.auSol = false;
    for (const s of level.surfaces) {
      if (s.oneWay || oldFeet <= s.top + .01 || hero.y >= level.groundY + 42) continue;
      if (oldX + 9 <= s.left && center(hero) + 9 > s.left) hero.x = s.left - 9 - hero.largeur / 2;
      if (oldX - 9 >= s.right && center(hero) - 9 < s.right) hero.x = s.right + 9 - hero.largeur / 2;
    }
    let landing;
    if (hero.vy >= 0) {
      for (const s of level.surfaces) {
        if (center(hero) + 9 > s.left && center(hero) - 9 < s.right &&
            oldFeet <= s.top + .01 && feet(hero) >= s.top &&
            (!landing || s.top < landing.top)) landing = s;
      }
    }
    if (landing) {
      hero.y = landing.top - hero.hauteur;
      hero.auSol = true;
      hero.vy = 0;
      const margin = level.math && !landing.ground ? 12 : 24;
      if ((landing.ground || level.math) && center(hero) >= landing.left + margin &&
          center(hero) <= landing.right - margin) {
        p.checkpoint = center(hero);
        p.checkpointY = landing.top;
      }
    }
    for (const star of level.stars) {
      if (!star.collected && Math.abs(center(hero) - star.x) < 35 &&
          star.y >= hero.y + 18 && star.y <= feet(hero) + 10) {
        star.collected = true;
        renderStars(level);
      }
    }
    if (level.secret && !level.secretSeen && feet(hero) > level.groundY + 87 &&
        center(hero) > level.secret[0] + 8 && center(hero) < level.secret[1] - 8) {
      level.secretSeen = true;
      window.talEnterJerusalemCave();
      return;
    }
    if (feet(hero) > level.fallY) {
      hurt(level, p, true);
      position(hero, p.checkpoint, p.checkpointY);
      return;
    }
    if (Math.abs(center(hero) - oldX) > .01) level.leader = hero;
    return oldFeet;
  }
  function patrol(level, previous, delta) {
    for (const enemy of level.enemies) {
      if (enemy.defeated) continue;
      if (!enemy.windup) {
        enemy.x += enemy.speed * enemy.direction;
        if (enemy.x <= enemy.from) {
          enemy.x = enemy.from;
          enemy.direction = 1;
        } else if (enemy.x >= enemy.to) {
          enemy.x = enemy.to;
          enemy.direction = -1;
        }
      }
      enemy.step += delta;
      const top = level.groundY - enemy.height;
      for (const [p, previousFeet] of previous) {
        const hero = p.hero;
        if (!p.hearts || Math.abs(center(hero) - enemy.x) > enemy.height * .43) continue;
        if (previousFeet <= top && feet(hero) >= top && feet(hero) > previousFeet) {
          enemy.defeated = true;
          hero.y = top - hero.hauteur;
          hero.vy = -8;
          hero.auSol = false;
          break;
        }
        if (feet(hero) > top + 8) hurt(level, p);
      }
    }
  }
  // Shots are intentionally slow and telegraphed so the children can jump over them.
  function updateProjectiles(level, delta) {
    for (const enemy of level.enemies) {
      if (enemy.defeated || !enemy.attack) continue;
      enemy.slash = Math.max(0,enemy.slash - delta);
      enemy.cooldown = Math.max(0, enemy.cooldown - delta);
      if (enemy.windup > 0) {
        enemy.windup -= delta;
        if (enemy.windup <= 0) {
          const type = enemy.attack;
          if (type === 'sabre') {
            enemy.slash = 210;
            for (const p of level.players) {
              const distance = (center(p.hero) - enemy.x) * enemy.direction;
              if (distance >= 0 && distance <= 95 && feet(p.hero) > level.groundY - 55) hurt(level, p);
            }
          } else level.projectiles.push({
            type, x: enemy.x + enemy.direction * 20,
            y: level.groundY - (type === 'ballon' ? 19 : 39),
            direction: enemy.direction, age: 0
          });
          enemy.cooldown = type === 'laser' ? 2900 : 2600;
          enemy.windup = 0;
        }
        continue;
      }
      if (enemy.cooldown) continue;
      const target = level.players.filter(p => p.hearts > 0 &&
          Math.abs(center(p.hero) - enemy.x) >= 55 && Math.abs(center(p.hero) - enemy.x) <= (enemy.attack === 'sabre' ? 107 : 245) &&
          Math.abs(feet(p.hero) - level.groundY) < 120)
        .sort((a, b) => Math.abs(center(a.hero) - enemy.x) - Math.abs(center(b.hero) - enemy.x))[0];
      if (!target) continue;
      enemy.direction = center(target.hero) < enemy.x ? -1 : 1;
      enemy.windup = enemy.attack === 'sabre' ? 420 : 320;
    }

    level.projectiles = level.projectiles.filter(shot => {
      const oldX = shot.x;
      shot.x += shot.direction * projectileSpeed[shot.type] * delta / 1000;
      shot.age += delta;
      const y = shot.type === 'ballon' ? shot.y - Math.abs(Math.sin(shot.age / 180)) * 13 : shot.y;
      if (shot.age > 2300 || shot.x < 0 || shot.x > level.worldWidth) return false;
      const left = Math.min(oldX, shot.x) - 10;
      const right = Math.max(oldX, shot.x) + 10;
      if (level.surfaces.some(s => !s.ground && !s.oneWay &&
          left < s.right && right > s.left && y >= s.top && y <= level.groundY)) return false;
      const target = level.players.find(p => p.hearts > 0 &&
        left < center(p.hero) + 26 && right > center(p.hero) - 26 &&
        y + 8 >= p.hero.y + 20 && y - 8 <= feet(p.hero) - 5);
      if (!target) return true;
      hurt(level, target);
      return false;
    });
  }

  function drawProjectiles(level) {
    const view = level.view;
    for (const shot of level.projectiles) {
      const size = projectileSizes[shot.type];
      const y = shot.type === 'ballon' ? shot.y - Math.abs(Math.sin(shot.age / 180)) * 13 : shot.y;
      view.save();
      view.translate(shot.x, y);
      view.scale(shot.direction, 1);
      if (colors[shot.type]) {
        view.shadowBlur = 12;
        view.shadowColor = colors[shot.type];
        view.fillStyle = colors[shot.type];
        if (shot.type === 'rouge' || shot.type === 'bleu') {
          view.fillRect(-16,-4,32,8);
          view.fillStyle = 'white';
          view.fillRect(-14,-1,28,2);
        } else if (shot.type === 'coeur') {
          view.font = 'bold 28px sans-serif';
          view.textAlign = 'center';
          view.fillText('♥',0,9);
        } else {
          view.beginPath();
          view.arc(0,0,10,0,Math.PI*2);
          view.fill();
          view.fillStyle = '#fff';
          view.beginPath();
          view.arc(3,-3,4,0,Math.PI*2);
          view.fill();
        }
      } else if (shot.type === 'laser') {
        view.shadowColor = '#55f5ff';
        view.shadowBlur = 10;
        view.fillStyle = '#1ccdf4';
        view.fillRect(-size / 2, -4, size, 8);
        view.shadowBlur = 0;
        view.fillStyle = '#fffaff';
        view.fillRect(-size / 2 + 2, -1, size - 4, 2);
      } else {
        const art = projectileArt[shot.type];
        if (art.complete && art.naturalWidth) {
          const height = size * art.naturalHeight / art.naturalWidth;
          view.drawImage(art, -size / 2, -height / 2, size, height);
        }
      }
      view.restore();
    }
  }

  function draw(level, delta) {
    const { stage, view, backdrop } = level;
    if (!backdrop.complete || !backdrop.naturalWidth) {
      level.status.textContent = backdrop.complete ? 'Le décor n’a pas pu se charger.' : 'Chargement du parcours…';
      return;
    }
    if (level.status.textContent === 'Chargement du parcours…') level.status.textContent = '';
    const screen = window.talScreen;
    const previous = new Map();
    for (const p of level.players) {
      if (!p.hearts) continue;
      previous.set(p, move(level, p, delta));
      if (window.talScreen !== screen) return;
    }
    patrol(level, previous, delta);
    if (level.math) updateProjectiles(level, delta);
    const camera = Math.max(0, Math.min(level.worldWidth - stage.width, center(level.leader) - stage.width * .42));
    if (level.math) {
      for (const p of level.players) {
        if (!p.hearts || p.hero === level.leader || center(p.hero) >= camera - 45) continue;
        const safe = level.surfaces.find(s => s.ground && s.right > camera + 45 && s.left < camera + 150);
        if (safe) {
          const x = Math.min(safe.right - 25, Math.max(safe.left + 30, camera + 45));
          position(p.hero, x, level.groundY);
          p.checkpoint = x;
          p.checkpointY = level.groundY;
          p.shield = 750;
        }
      }
    }
    view.clearRect(0, 0, stage.width, stage.height);
    view.save();
    view.translate(-camera, 0);
    if (level.tiles) {
      // The context already follows the hero. Keep the panorama inside the viewport.
      const width = Math.max(stage.width, stage.height * backdrop.naturalWidth / backdrop.naturalHeight);
      const travel = Math.max(1, level.worldWidth - stage.width);
      const offset = Math.min(width - stage.width, (width - stage.width) * camera / travel);
      view.drawImage(backdrop, camera - offset, 0, width, stage.height);
      for (const s of level.surfaces) {
        const tile = level.tiles[s.ground ? 0 : 1];
        if (s.right < camera || s.left > camera + stage.width) continue;
        const height = s.ground ? stage.height - s.top + 14 : 42;
        if (tile.complete && tile.naturalWidth) {
          view.drawImage(tile, s.left, s.top - 4, s.right - s.left, height);
        } else {
          view.fillStyle = '#704730';
          view.fillRect(s.left,s.top,s.right-s.left,height);
        }
      }
    } else view.drawImage(backdrop, 0, 0, level.worldWidth, stage.height);
    const finishFlag = level.math ? mathFlag : flag;
    if (finishFlag.complete && finishFlag.naturalWidth) {
      const width = level.math ? 126 * finishFlag.naturalWidth / finishFlag.naturalHeight : 52;
      view.drawImage(finishFlag, level.finishX - 6, level.groundY - 126, width, 126);
    }
    if (star.complete && star.naturalWidth) {
      for (const marker of level.stars) if (!marker.collected) view.drawImage(star, marker.x - 15, marker.y - 15, 30, 30);
    }
    for (const enemy of level.enemies) {
      if (enemy.defeated || !enemy.art.complete || !enemy.art.naturalWidth ||
          enemy.x < camera - 80 || enemy.x > camera + stage.width + 80) continue;
      const w = enemy.height * enemy.art.naturalWidth / enemy.art.naturalHeight;
      view.save();
      view.translate(enemy.x, level.groundY - Math.abs(Math.sin(enemy.step / 125)) * 3);
      if (enemy.windup) { view.shadowColor = '#fff3a1'; view.shadowBlur = 13; }
      view.scale(level.tiles ? -enemy.direction : enemy.direction, 1);
      if (enemy.slash) {
        view.strokeStyle = '#e7ffff';
        view.shadowColor = '#68dfff';
        view.shadowBlur = 10;
        view.lineWidth = 6;
        view.beginPath();
        view.arc(-22,-35,52,Math.PI*.8,Math.PI*1.27);
        view.stroke();
      }
      view.drawImage(enemy.art, -w / 2, -enemy.height, w, enemy.height);
      view.restore();
    }
    if (level.math) drawProjectiles(level);
    ctx = view;
    for (const p of level.players) {
      if (p.hearts && Math.floor(p.shield / 95) % 2 === 0) dessinerPersonnage(p.hero);
    }
    ctx = accueilCtx;
    view.restore();
    if (level.players.some(p => p.hearts > 0 && p.hero.auSol && center(p.hero) >= level.finishX)) {
      level.finish();
    } else if (level.players.every(p => !p.hearts)) {
      level.status.textContent = 'Les deux héros ont perdu leurs cœurs.';
      level.retry.hidden = false;
    }
  }

  function drawCave(delta) {
    caveView.clearRect(0, 0, caveCanvas.width, caveCanvas.height);
    if (caveArt.complete && caveArt.naturalWidth) {
      const scale = Math.max(caveCanvas.width / caveArt.naturalWidth, caveCanvas.height / caveArt.naturalHeight);
      const width = caveArt.naturalWidth * scale;
      const height = caveArt.naturalHeight * scale;
      caveView.drawImage(caveArt, (caveCanvas.width - width) / 2, (caveCanvas.height - height) / 2, width, height);
    }
    ctx = caveView;
    for (const p of city.players) {
      if (!p.hearts) continue;
      deplacer(p.hero, ...p.keys, caveFloor, caveCanvas.width);
      if (p.hero.special) avancerSpecial(p.hero, delta);
      dessinerPersonnage(p.hero);
    }
    ctx = accueilCtx;
    if (city.players.some(p => p.hearts && center(p.hero) >= caveCanvas.width - 92)) {
      window.talExitJerusalemCave();
    }
  }
  window.talStartJerusalem = () => start(city);
  window.talStartSinai = () => start(mountain);
  window.talStartCave = () => {
    for (const p of city.players) position(p.hero, p.start + 25, caveFloor);
  };
  window.talResumeJerusalem = () => {
    city.secretSeen = true;
    for (const [i, p] of city.players.entries()) {
      p.checkpoint = city.secret[1] + 29 + i * 37;
      p.checkpointY = city.groundY;
      p.shield = 700;
      position(p.hero, p.checkpoint, city.groundY);
    }
  };
  window.talDrawJerusalem = delta => {
    if (window.talScreen === 'sous-sols') drawCave(delta);
    else if (window.talScreen === 'maths-aventure') draw(activeRoutes[activeMath], delta);
    else draw(window.talScreen === 'sinai' ? mountain : city, delta);
  };
  window.talStartMath = (level, english = false) => {
    activeRoutes = english ? englishRoutes : mathRoutes;
    const levels = english ? englishLevels : mathLevels;
    activeMath = level - 1;
    get('maths-aventure-title').textContent = `${english ? 'Anglais' : 'Mathématiques'} ${level} · ${levels[activeMath].title}`;
    start(activeRoutes[activeMath]);
  };
  get('maths-aventure-retry').addEventListener('click', () => window.talStartMath(activeMath + 1, activeRoutes === englishRoutes));
  city.retry.addEventListener('click', window.talStartJerusalem);
  mountain.retry.addEventListener('click', window.talStartSinai);
})();
