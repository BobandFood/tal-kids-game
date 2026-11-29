// Monde Torah : surfaces relevées sur l'illustration originale (2048 × 682).
(() => {
  const stage = document.getElementById('level-game');
  const view = stage.getContext('2d');
  const artwork = new Image();
  artwork.src = 'assets/desert-torah-sans-pieces.png';

  const scale = stage.height / 682;
  const originalWidth = 2048 * scale;
  const extraWidth = 3 * (originalWidth - stage.width);
  const width = originalWidth + extraWidth;
  const cut = 700 * scale;
  const floorTop = 560 * scale;
  const sectionWidth = extraWidth / 3;
  const originalSurfaces = [
    [0, 700, 560, 682],
    [700, 932, 560, 682],
    [932, 1275, 542, 682],
    [944, 1041, 448, 518], // Caisse dans le décor original
    [1275, 1505, 476, 682],
    [1505, 1751, 409, 682],
    [1889, 2048, 431, 682]
  ].map(([left, right, top, bottom], index) => {
    const shift = index ? extraWidth : 0;
    return { left: left * scale + shift, right: right * scale + shift,
      top: top * scale, bottom: bottom * scale };
  });
  const sections = [
    { pit: [218, 273], props: [['crate', 115], ['cactus', 350], ['wall', 465]] },
    { pit: [310, 368], props: [['wall', 83], ['cactus', 233], ['crate', 449]] },
    { pit: [146, 202], props: [['cactus', 68], ['crate', 300], ['wall', 430]] }
  ].map(({ pit, props }, i) => {
    const start = cut + i * sectionWidth;
    const end = start + sectionWidth;
    const grounds = [[start, start + pit[0]], [start + pit[1], end]]
      .map(([left, right]) => ({ left, right, top: floorTop, bottom: stage.height }));
    const barriers = props.map(([kind, x]) => {
      const [w, h] = { crate: [36, 38], cactus: [32, 55], wall: [54, 34] }[kind];
      return { kind, left: start + x, right: start + x + w,
        top: floorTop - h, bottom: floorTop };
    });
    return { start, end, grounds, barriers };
  });
  const surfaces = [originalSurfaces[0],
    ...sections.flatMap(({ grounds, barriers }) => [...grounds, ...barriers]),
    ...originalSurfaces.slice(1)];
  const market = originalSurfaces.at(-1);
  const tokens = [
    ...[280, 345, 410].map(x => [x, floorTop - 50]),
    ...sections.flatMap(({ grounds, barriers }) => [
      ...grounds.flatMap(ground => [0.18, 0.42, 0.66, 0.86].map(ratio => [
        ground.left + ratio * (ground.right - ground.left), floorTop - 42
      ])),
      ...barriers.map(p => [(p.left + p.right) / 2, p.top - 38]),
      ...[0.22, 0.5, 0.78].map(ratio => [
        grounds[0].right + ratio * (grounds[1].left - grounds[0].right), floorTop - 75
      ])
    ]),
    ...[[995, 410], [1440, 415], [1580, 372], [1692, 372], [1974, 372]]
      .map(([x, y]) => [x * scale + extraWidth, y * scale])
  ].map(([x, y], id) => ({ x, y, id }));
  const tokenIcon = new Image();
  tokenIcon.src = 'assets/maguen-david.png';
  const propImages = Object.fromEntries(['crate', 'cactus', 'wall'].map(kind => {
    const image = new Image();
    image.src = `assets/torah-${kind}.png`;
    return [kind, image];
  }));
  let collected = new Set();
  const players = [
    [fille, 'KeyA', 'KeyD', 'KeyW', 100],
    [garcon, 'ArrowLeft', 'ArrowRight', 'ArrowUp', 200]
  ];
  const checkpoints = new Map();
  const footRadius = 10;
  let camera = 0;
  let leader = fille;
  const status = document.getElementById('level-status');

  const maxHearts = 5;
  const health = new Map();
  const monsters = [];
  let shots = [];
  let assets;
  const hud = document.getElementById('level-hud');
  const spriteRoot = 'assets/monstres/';
  if (typeof fetch === 'function') {
    fetch(spriteRoot + 'animations.json').then(response => {
      if (!response.ok) throw Error('Configuration des monstres indisponible');
      return response.json();
    }).then(config => {
      const paths = [
        ...Object.values(config.monsters).flatMap(monster =>
          Object.values(monster.directions).flatMap(Object.values)),
        ...Object.values(config.projectile.directions)
      ];
      const images = Object.fromEntries(paths.map(path => {
        const image = new Image();
        image.src = spriteRoot + path;
        return [path, image];
      }));
      return Promise.all(Object.values(images).map(image => image.decode()))
        .then(() => { assets = { config, images }; });
    }).catch(error => console.error(error));
  }

  const centerOf = p => p.x + p.largeur / 2;
  const feet = p => p.y + p.hauteur;
  const heroTop = p => feet(p) - 105;

  function renderHealth() {
    const { stars } = window.talProgress.get();
    hud.textContent = players.map(([p], index) => {
      const { hearts } = health.get(p);
      return `${index === 0 ? 'Fille' : 'Garçon'} ${'❤️'.repeat(hearts)}${'🩶'.repeat(maxHearts - hearts)}`;
    }).join('  ·  ') + `  ·  ✡ ${stars} / 50`;
  }

  function damage(p, fromFall = false) {
    const state = health.get(p);
    if ((!fromFall && state.shield > 0) || state.hearts === 0) return;
    state.hearts--;
    state.shield = 850;
    if (state.hearts === 0) {
      p.special = null;
      p.vx = p.vy = 0;
    }
    renderHealth();
  }

  function spriteFrame(animation, elapsed) {
    const duration = animation.ms.reduce((sum, ms) => sum + ms, 0);
    let time = animation.loop ? elapsed % duration : elapsed;
    for (let i = 0; i < animation.ms.length; i++) {
      time -= animation.ms[i];
      if (time < 0) return { column: (animation.firstFrame || 0) + i, done: false };
    }
    return { column: (animation.firstFrame || 0) + animation.ms.length - 1, done: true };
  }

  function resetMonsters() {
    shots = [];
    monsters.length = 0;
    const placements = [
      ['epeiste', 400], ['tireur', sections[0].start + 320],
      ['epeiste', sections[1].start + 180], ['tireur', sections[1].start + 480],
      ['epeiste', sections[2].start + 350], ['tireur', extraWidth + 1090 * scale]
    ];
    for (const [kind, x] of placements) {
      const [speed, bodyHeight, reach] = kind === 'epeiste' ? [1.15, 67, 56] : [.85, 52, 295];
      const ground = surfaces.find(s => x + 21 >= s.left && x + 21 <= s.right && !s.kind);
      monsters.push({ kind, x, vitesse: speed, largeur: 42, hauteur: bodyHeight,
        y: ground.top - bodyHeight, vy: 0, auSol: true, reach,
        direction: 'left', elapsed: 0, action: 'walk', fired: false, cooldown: 0 });
    }
  }

  function setAction(monster, action) {
    if (monster.action === action) return;
    monster.action = action;
    monster.elapsed = 0;
    monster.fired = false;
  }

  function updateCombat(delta, previousFeet) {
    if (!assets) return;
    const available = players.map(([p]) => p).filter(p => health.get(p).hearts > 0);
    for (const monster of monsters) {
      const animations = assets.config.monsters[monster.kind].animations;
      const x = centerOf(monster);
      const target = available.reduce((best, p) => !best ||
        Math.abs(centerOf(p) - x) < Math.abs(centerOf(best) - x) ? p : best, null);
      if (monster.action !== 'defeat') {
        const stomper = available.find(p => previousFeet.get(p) <= monster.y &&
          feet(p) >= monster.y && feet(p) > previousFeet.get(p) &&
          Math.abs(centerOf(p) - x) < 31);
        if (stomper) {
          setAction(monster, 'defeat');
          stomper.y = monster.y - stomper.hauteur;
          stomper.vy = -8;
          stomper.auSol = false;
          stomper.jumpAge = 0;
        }
      }
      monster.elapsed += delta;
      if (!target || monster.action === 'defeat' || Math.abs(centerOf(target) - x) > 440) continue;
      monster.cooldown = Math.max(0, monster.cooldown - delta);
      if (monster.action === 'attack') {
        const attack = animations.attack;
        const frame = spriteFrame(attack, monster.elapsed);
        if (!monster.fired && frame.column >= attack.activeFrame) {
          monster.fired = true;
          const sign = monster.direction === 'left' ? -1 : 1;
          if (monster.kind === 'tireur') {
            const muzzle = attack.muzzleOffset[monster.direction];
            shots.push({ x: x + muzzle.x * .5, y: feet(monster) + muzzle.y * .5,
              sign, direction: monster.direction, elapsed: 0 });
          } else {
            for (const p of available) {
              const distance = (centerOf(p) - x) * sign;
              if (distance >= -10 && distance <= monster.reach &&
                  feet(p) > monster.y + 12 && heroTop(p) < feet(monster)) damage(p);
            }
          }
        }
        if (frame.done) {
          monster.cooldown = monster.kind === 'tireur' ? 950 : 640;
          setAction(monster, 'walk');
        }
        continue;
      }

      const distance = centerOf(target) - x;
      const targetDirection = distance < 0 ? 'left' : 'right';
      monster.direction = targetDirection;
      if (monster.auSol && !monster.cooldown && Math.abs(distance) <= monster.reach &&
          Math.abs(feet(target) - feet(monster)) < (monster.kind === 'tireur' ? 62 : 70)) {
        setAction(monster, 'attack');
        continue;
      }
      const oldBottom = feet(monster);
      const direction = distance < 0 ? -1 : 1;
      const ahead = x + direction * 14;
      const terrainAhead = surfaces.some(s => ahead >= s.left && ahead <= s.right && s.top <= oldBottom + 22);
      if (monster.auSol && (!terrainAhead || monster.blocked)) monster.vy = -10.5;
      monster.x = Math.max(0, Math.min(width - monster.largeur, monster.x + direction * monster.vitesse * (monster.vy < 0 || !monster.auSol ? 3 : 1)));
      monster.vy += .55;
      monster.y += monster.vy;
      resolveTerrain(monster, x, oldBottom);
      monster.blocked = Math.abs(centerOf(monster) - x) < .01;
      if (monster.y > stage.height) {
        const landing = surfaces.find(s => centerOf(monster) >= s.left && centerOf(monster) <= s.right);
        const surface = landing || surfaces.reduce((best, s) =>
          Math.abs(s.left - x) < Math.abs(best.left - x) ? s : best);
        monster.x = Math.max(surface.left, Math.min(surface.right - monster.largeur, monster.x));
        monster.y = surface.top - monster.hauteur;
        monster.vy = 0;
        monster.auSol = true;
      }
      setAction(monster, monster.auSol ? 'walk' : monster.vy < 0 ? 'jump' : 'fall');
    }
    shots = shots.filter(shot => {
      const oldX = shot.x;
      shot.x += shot.sign * delta * .36;
      shot.elapsed += delta;
      const lo = Math.min(oldX, shot.x) - 7;
      const hi = Math.max(oldX, shot.x) + 7;
      if (surfaces.some(s => hi >= s.left && lo <= s.right && shot.y >= s.top && shot.y < s.bottom)) return false;
      const victim = available.find(p => hi > centerOf(p) - 23 && lo < centerOf(p) + 23 &&
        shot.y > heroTop(p) && shot.y < feet(p));
      if (victim) damage(victim);
      return !victim && shot.x >= 0 && shot.x <= width && shot.elapsed < 1800;
    });
  }

  function drawCombat() {
    if (!assets) return;
    const { config, images } = assets;
    const draw = (path, column, row, x, y, anchor, zoom) => {
      const { width: w, height: h } = config.cell;
      view.drawImage(images[path], column * w, row * h, w, h,
        x - anchor.x * zoom, y - anchor.y * zoom, w * zoom, h * zoom);
    };
    for (const monster of monsters) {
      const { animations, directions } = config.monsters[monster.kind];
      const animation = animations[monster.action];
      const frame = spriteFrame(animation, monster.elapsed);
      if (monster.action === 'defeat' && frame.done) continue;
      draw(directions[monster.direction][animation.sheet], frame.column, animation.row,
        centerOf(monster), feet(monster), config.anchor, .5);
    }
    for (const shot of shots) {
      const { projectile } = config;
      const frame = spriteFrame({ ...projectile, loop: true }, shot.elapsed);
      draw(projectile.directions[shot.direction], frame.column, projectile.row,
        shot.x, shot.y, projectile.anchor, .4);
    }
  }

  function placePlayer(player, x, floor) {
    player.x = x;
    player.y = floor - player.hauteur;
    player.vx = player.vy = 0;
    player.auSol = true;
    player.special = null;
  }

  window.talStartDesert = () => {
    camera = 0;
    leader = fille;
    for (const [player, , , , x] of players) {
      const floor = surfaces[0].top;
      placePlayer(player, x, floor);
      checkpoints.set(player, { x, floor });
    }
    for (const [player] of players) health.set(player, { hearts: maxHearts, shield: 0 });
    resetMonsters();
    collected = new Set(window.talProgress.getTorahTokens());
    renderHealth();
    status.textContent = '';
  };

  function movePlayer(player, left, right, up) {
    const oldCenter = player.x + player.largeur / 2;
    const oldBottom = player.y + player.hauteur;
    const wasGrounded = player.auSol;
    deplacer(player, left, right, up, Infinity, width);

    const landingSurface = resolveTerrain(player, oldCenter, oldBottom);
    if (landingSurface?.kind === 'cactus') {
      damage(player);
      if (health.get(player).hearts) {
        player.vy = -6;
        player.auSol = false;
        player.jumpAge = 0;
      }
    }
    if (player.auSol && landingSurface?.kind !== 'cactus') {
      if (!wasGrounded) player.landing = 7;
      checkpoints.set(player, { x: player.x, floor: feet(player) });
    }

    if (feet(player) > stage.height + 36) {
      damage(player, true);
      const { x, floor } = checkpoints.get(player);
      placePlayer(player, x, floor);
      return true;
    }
    return false;
  }

  function resolveTerrain(player, oldCenter, oldBottom) {
    // Bloque les flancs des rebords, tout en laissant passer les sauts au-dessus.
    for (const surface of surfaces) {
      const center = player.x + player.largeur / 2;
      if (oldBottom <= surface.top || player.y >= surface.bottom) continue;
      if (oldCenter + footRadius <= surface.left && center + footRadius > surface.left) {
        player.x = surface.left - footRadius - player.largeur / 2;
      } else if (oldCenter - footRadius >= surface.right && center - footRadius < surface.right) {
        player.x = surface.right + footRadius - player.largeur / 2;
      }
    }

    player.auSol = false;
    const center = player.x + player.largeur / 2;
    const bottom = player.y + player.hauteur;
    if (player.vy >= 0) {
      let landing;
      for (const surface of surfaces) {
        if (center + footRadius > surface.left && center - footRadius < surface.right &&
            oldBottom <= surface.top && bottom >= surface.top &&
            (!landing || surface.top < landing.top)) landing = surface;
      }
      if (landing) {
        player.y = landing.top - player.hauteur;
        player.vy = 0;
        player.auSol = true;
        return landing;
      }
    }
  }

  function drawTerrain() {
    const sourceWidth = artwork.naturalWidth;
    const sourceHeight = artwork.naturalHeight;
    const sourceCut = cut / originalWidth * sourceWidth;
    view.drawImage(artwork, 0, 0, sourceCut, sourceHeight, 0, 0, cut, stage.height);
    view.drawImage(artwork, sourceCut, 0, sourceWidth - sourceCut, sourceHeight,
      cut + extraWidth, 0, originalWidth - cut, stage.height);

    // Les bandes se raccordent aux mêmes abscisses de l’illustration de part et d’autre.
    const backdropEdges = [sourceCut, sourceWidth * .58, sourceWidth * .20, sourceCut];
    for (const [index, section] of sections.entries()) {
      const { start, end, grounds, barriers } = section;
      if (start > camera + stage.width || end < camera) continue;
      const left = backdropEdges[index];
      const right = backdropEdges[index + 1];
      view.save();
      if (right < left) {
        view.translate(start + end, 0);
        view.scale(-1, 1);
      }
      view.drawImage(artwork, Math.min(left, right), 0, Math.abs(right - left),
        sourceHeight * 560 / 682, start, 0, end - start, floorTop);
      view.restore();
      view.fillStyle = '#40231e';
      view.fillRect(grounds[0].right, floorTop, grounds[1].left - grounds[0].right,
        stage.height - floorTop);
      for (const ground of grounds) {
        view.drawImage(artwork, sourceWidth * .11, sourceHeight * .82,
          sourceWidth * .22, sourceHeight * .18, ground.left, ground.top,
          ground.right - ground.left, ground.bottom - ground.top);
      }
      for (const p of barriers) {
        const prop = propImages[p.kind];
        if (prop.complete && prop.naturalWidth) {
          view.drawImage(prop, p.left, p.top, p.right - p.left, p.bottom - p.top);
        }
      }
    }
  }

  function updateTokens() {
    let changed = false;
    for (const token of tokens) {
      if (collected.has(token.id)) continue;
      const hit = players.some(([p]) => health.get(p).hearts > 0 &&
        Math.abs(centerOf(p) - token.x) < 24 && token.y > heroTop(p) - 8 && token.y < feet(p) + 8);
      if (!hit) continue;
      collected.add(token.id);
      changed = window.talProgress.collectTorahToken(token.id) || changed;
    }
    if (changed) renderHealth();
  }

  function drawTokens() {
    if (!tokenIcon.complete || !tokenIcon.naturalWidth) return;
    view.save();
    view.shadowColor = '#ffe784';
    view.shadowBlur = 8;
    for (const { x, y, id } of tokens) {
      if (collected.has(id) || x < camera - 20 || x > camera + stage.width + 20) continue;
      view.drawImage(tokenIcon, x - 15, y - 15, 30, 30);
    }
    view.restore();
  }

  window.talDrawDesert = delta => {
    if (!artwork.complete || !artwork.naturalWidth) {
      status.textContent = artwork.complete ? 'Le décor du désert n’a pas pu se charger.' : 'Chargement du désert…';
      return;
    }

    const previousFeet = new Map();
    const defeated = players.every(([p]) => health.get(p).hearts === 0);
    if (defeated && (touches.KeyW || touches.ArrowUp ||
        touchesMobiles.has('KeyW') || touchesMobiles.has('ArrowUp'))) window.talStartDesert();
    for (const [player, left, right, up] of players) {
      const state = health.get(player);
      state.shield = Math.max(0, state.shield - delta);
      previousFeet.set(player, feet(player));
      if (!state.hearts) continue;
      if (player.special) {
        avancerSpecial(player, delta);
        continue;
      }
      if (movePlayer(player, left, right, up)) previousFeet.set(player, feet(player));
      if (player.vx) leader = player;
    }

    camera = Math.max(0, Math.min(width - stage.width,
      leader.x + leader.largeur / 2 - stage.width / 2));
    // Ramène le coéquipier hors champ sur un sol sûr, sans le placer dans un fossé.
    for (const [player] of players) {
      if (player === leader || !health.get(player).hearts ||
          (player.x >= camera && player.x <= camera + stage.width - player.largeur)) continue;
      const desired = Math.max(camera + 56, Math.min(camera + stage.width - 56, centerOf(player)));
      const ground = surfaces.filter(s => !s.kind && s.bottom === stage.height &&
          desired >= s.left + 18 && desired <= s.right - 18).at(-1);
      if (ground) {
        placePlayer(player, desired - player.largeur / 2, ground.top);
        previousFeet.set(player, feet(player));
        checkpoints.set(player, { x: player.x, floor: ground.top });
      }
    }

    updateCombat(delta, previousFeet);
    updateTokens();

    view.setTransform(1, 0, 0, 1, 0, 0);
    view.clearRect(0, 0, stage.width, stage.height);
    view.save();
    view.translate(-camera, 0);
    drawTerrain();
    drawTokens();
    drawCombat();
    ctx = view;
    for (const [player] of players) {
      const { hearts, shield } = health.get(player);
      if (hearts && Math.floor(shield / 90) % 2 === 0) dessinerPersonnage(player);
    }
    ctx = accueilCtx;
    view.restore();

    const allDefeated = players.every(([p]) => health.get(p).hearts === 0);
    status.textContent = allDefeated ? 'Appuyez sur saut pour recommencer à cinq cœurs.'
      : players.some(([p]) => health.get(p).hearts > 0 && p.auSol && p.x + p.largeur / 2 >= market.left)
      ? 'Vous êtes arrivés au marché ! La rencontre avec Sarah arrivera bientôt.'
      : '';
  };
})();
