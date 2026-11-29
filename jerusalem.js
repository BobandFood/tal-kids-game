(() => {
  const get = id => document.getElementById(id);
  const image = source => {
    const result = new Image();
    result.src = 'assets/' + source;
    return result;
  };
  const flag = image('torah-drapeau-arrivee.png');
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
      players: people.map(([hero, keys, name, start]) => ({ hero, keys, name, start })),
      enemies: drawing.enemies.map(([art, from, to, height, speed]) => ({
        art, from: from * scale, to: to * scale, height, speed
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
      p.checkpoint = p.start + p.hero.largeur / 2;
      position(p.hero, p.checkpoint, level.groundY);
    }
    for (const enemy of level.enemies) {
      enemy.x = enemy.to;
      enemy.direction = -1;
      enemy.step = 0;
      enemy.defeated = false;
    }
    level.retry.hidden = true;
    level.status.textContent = '';
    hearts(level);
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
    hero.vitesse *= .62;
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
      if (landing.ground && center(hero) >= landing.left + 24 && center(hero) <= landing.right - 25) {
        p.checkpoint = center(hero);
      }
    }
    if (level.secret && !level.secretSeen && feet(hero) > level.groundY + 87 &&
        center(hero) > level.secret[0] + 8 && center(hero) < level.secret[1] - 8) {
      level.secretSeen = true;
      window.talEnterJerusalemCave();
      return;
    }
    if (feet(hero) > level.stage.height + 29) {
      hurt(level, p, true);
      position(hero, p.checkpoint, level.groundY);
      return;
    }
    if (Math.abs(center(hero) - oldX) > .01) level.leader = hero;
    return oldFeet;
  }
  function patrol(level, previous, delta) {
    for (const enemy of level.enemies) {
      if (enemy.defeated) continue;
      enemy.x += enemy.speed * enemy.direction;
      if (enemy.x <= enemy.from || enemy.x >= enemy.to) enemy.direction *= -1;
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
    const camera = Math.max(0, Math.min(level.worldWidth - stage.width, center(level.leader) - stage.width * .42));
    view.clearRect(0, 0, stage.width, stage.height);
    view.save();
    view.translate(-camera, 0);
    view.drawImage(backdrop, 0, 0, level.worldWidth, stage.height);
    if (flag.complete && flag.naturalWidth) view.drawImage(flag, level.finishX - 6, level.groundY - 126, 52, 126);
    for (const enemy of level.enemies) {
      if (enemy.defeated || !enemy.art.complete || !enemy.art.naturalWidth ||
          enemy.x < camera - 80 || enemy.x > camera + stage.width + 80) continue;
      const w = enemy.height * enemy.art.naturalWidth / enemy.art.naturalHeight;
      view.save();
      view.translate(enemy.x, level.groundY - Math.abs(Math.sin(enemy.step / 125)) * 3);
      view.scale(enemy.direction, 1);
      view.drawImage(enemy.art, -w / 2, -enemy.height, w, enemy.height);
      view.restore();
    }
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
      p.shield = 700;
      position(p.hero, p.checkpoint, city.groundY);
    }
  };
  window.talDrawJerusalem = delta => {
    if (window.talScreen === 'sous-sols') drawCave(delta);
    else draw(window.talScreen === 'sinai' ? mountain : city, delta);
  };
  city.retry.addEventListener('click', window.talStartJerusalem);
  mountain.retry.addEventListener('click', window.talStartSinai);
})();
