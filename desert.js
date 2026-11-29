// Monde Torah : surfaces relevées sur l'illustration originale (2048 × 682).
(() => {
  const stage = document.getElementById('level-game');
  const view = stage.getContext('2d');
  const landscape = new Image();
  landscape.src = 'assets/torah-oasis.webp';
  const terrain = new Image();
  terrain.src = 'assets/torah-terrain-continu.webp';
  const finishFlag = new Image();
  finishFlag.src = 'assets/torah-drapeau-arrivee.png';

  const width = stage.width + 4 * (2048 * stage.height / 682 - stage.width);
  const panoramaWidth = 2172;
  const panoramaHeight = 724;
  const horizonY = 240;
  const pathY = 440;
  const floorTop = stage.height * 560 / 682;
  const branchHeight = 90;
  const horizon = floorTop - branchHeight;
  const propBands = [[260, 360], [750, 860], [1177, 1308], [1608, 1712]];
  const propSpan = propBands.reduce((sum, [left, right]) => sum + right - left, 0);
  const propScale = .68;
  const trailScale = (width - propSpan * propScale) / (panoramaWidth - propSpan);
  const worldX = x => {
    const inside = propBands.reduce((sum, [left, right]) =>
      sum + Math.max(0, Math.min(x, right) - left), 0);
    return (x - inside) * trailScale + inside * propScale;
  };
  const terrainColumns = [0, ...propBands.flat(), panoramaWidth];
  const walkableY = y => horizon + (y - horizonY) / (pathY - horizonY) * branchHeight;

  // Les coordonnées suivent le dessus des rebords et des branches peints.
  const grounds = [[0, 427], [467, 900], [938, 1371], [1405, 1861], [1895, 2172]]
    .map(([left, right]) => ({ left: worldX(left), right: worldX(right),
      top: floorTop, bottom: stage.height }));
  const barriers = [
    ['crate', 265, 353, 369], ['cactus', 757, 852, 348],
    ['rock', 1185, 1300, 386], ['crate', 1615, 1704, 370]
  ].map(([kind, left, right, top]) => ({ kind, left: worldX(left), right: worldX(right),
    top: walkableY(top), bottom: floorTop }));
  const branches = [[621, 858, 243], [1082, 1328, 243], [1533, 1772, 246]]
    .map(([left, right, top]) => ({ oneWay: true, left: worldX(left), right: worldX(right),
      top: walkableY(top), bottom: walkableY(top + 20) }));
  const surfaces = [...grounds, ...barriers, ...branches];
  const finishX = width - 104;
  let flagTime = 0;
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const tokens = [
    ...[203, 241, 372, 405, 486, 526, 570, 616, 666, 713, 883, 961, 1009, 1057, 1105,
      1330, 1350, 1428, 1476, 1524, 1572, 1730, 1780, 1825, 1920, 1975, 2025, 2074, 2124]
      .map(x => [worldX(x), floorTop - 45]),
    ...branches.flatMap(branch => [.09, .34, .66, .91].map(ratio => [
      branch.left + ratio * (branch.right - branch.left), branch.top - 34
    ])),
    ...grounds.slice(0, -1).flatMap((ground, i) => [.21, .79].map((ratio, index) => [
      ground.right + ratio * (grounds[i + 1].left - ground.right), floorTop - (index ? 89 : 67)
    ])),
    [worldX(309), barriers[0].top - 42]
  ].map(([x, y], id) => ({ x, y, id }));
  const tokenIcon = new Image();
  tokenIcon.src = 'assets/maguen-david-plein.png';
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
      ['epeiste', worldX(381)], ['tireur', worldX(648)],
      ['epeiste', worldX(967)], ['tireur', worldX(1115)],
      ['epeiste', worldX(1490)], ['tireur', worldX(1794)]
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
      if (surface.oneWay || oldBottom <= surface.top + .001 || player.y >= surface.bottom) continue;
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
            oldBottom <= surface.top + .001 && bottom >= surface.top &&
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

  function drawBackground() {
    if (!landscape.complete || !landscape.naturalWidth) return;
    const speed = .38;
    view.drawImage(landscape, -camera * speed, 0,
      stage.width + (width - stage.width) * speed, stage.height);
  }

  function drawTerrain() {
    const bands = [
      [0, horizonY, 0, horizon],
      [horizonY, pathY, horizon, floorTop],
      [pathY, panoramaHeight, floorTop, stage.height]
    ];
    for (let i = 1; i < terrainColumns.length; i++) {
      const left = terrainColumns[i - 1];
      const right = terrainColumns[i];
      const x = worldX(left);
      const endX = worldX(right);
      if (endX < camera || x > camera + stage.width) continue;
      for (const [top, bottom, y, end] of bands) {
        view.drawImage(terrain, left, top, right - left, bottom - top, x, y, endX - x, end - y);
      }
    }
  }

  function drawFinishFlag() {
    if (!finishFlag.complete || !finishFlag.naturalWidth || finishX > camera + stage.width + 15) return;
    const h = 167;
    const w = h * finishFlag.naturalWidth / finishFlag.naturalHeight;
    const x = finishX - w * .11;
    const y = floorTop - h;
    if (reducedMotion?.matches) {
      view.drawImage(finishFlag, x, y, w, h);
      return;
    }
    // Garde le mât et l’attache fixes, et fait onduler la toile vers son bord libre.
    const sw = finishFlag.naturalWidth;
    const sh = finishFlag.naturalHeight;
    const fixed = Math.round(sw * .22);
    view.drawImage(finishFlag, 0, 0, fixed, sh, x, y, w * fixed / sw, h);
    for (let edge = fixed; edge < sw; edge += 6) {
      const strip = Math.min(6, sw - edge);
      const t = (edge - fixed) / (sw - fixed);
      const sway = (Math.sin(flagTime / 230 - t * 7) + .37 * Math.sin(flagTime / 136 - t * 9)) * t * 4;
      view.drawImage(finishFlag, edge, 0, strip, sh, x + w * edge / sw, y + sway,
        w * strip / sw + .25, h);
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
    view.shadowColor = '#492810';
    view.shadowOffsetY = 2;
    view.shadowBlur = 4;
    for (const { x, y, id } of tokens) {
      if (collected.has(id) || x < camera - 20 || x > camera + stage.width + 20) continue;
      view.drawImage(tokenIcon, x - 15, y - 17, 30, 34);
    }
    view.restore();
  }

  window.talDrawDesert = delta => {
    if (!terrain.complete || !terrain.naturalWidth || !landscape.complete || !landscape.naturalWidth) {
      status.textContent = terrain.complete && landscape.complete ? 'Le décor du désert n’a pas pu se charger.' : 'Chargement du désert…';
      return;
    }

    flagTime = (flagTime + delta) % 1000000;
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
    drawBackground();
    view.save();
    view.translate(-camera, 0);
    ctx = view;
    for (const [player] of players) {
      const { hearts, shield } = health.get(player);
      if (hearts && feet(player) > floorTop + 9 && Math.floor(shield / 90) % 2 === 0) dessinerPersonnage(player);
    }
    drawTerrain();
    drawFinishFlag();
    drawTokens();
    drawCombat();
    ctx = view;
    for (const [player] of players) {
      const { hearts, shield } = health.get(player);
      if (hearts && feet(player) <= floorTop + 9 && Math.floor(shield / 90) % 2 === 0) dessinerPersonnage(player);
    }
    ctx = accueilCtx;
    view.restore();

    if (players.some(([p]) => health.get(p).hearts > 0 &&
        p.auSol && Math.abs(feet(p) - floorTop) < 1 && centerOf(p) >= finishX)) {
      window.talMeetSarah();
      return;
    }
    const allDefeated = players.every(([p]) => health.get(p).hearts === 0);
    status.textContent = allDefeated ? 'Appuyez sur saut pour recommencer à cinq cœurs.' : '';
  };
})();
