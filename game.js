
const canvas = document.getElementById("game");
let ctx = canvas.getContext("2d");
const accueilCtx = ctx;
const mapCanvas = document.getElementById("map-game");
const mapCtx = mapCanvas.getContext("2d");
const MAP_GROUND = 360;
const MAP_WIDTH = 1200;
const MAP_PORTALS = [0.205, 0.408, 0.59, 0.772, 0.94].map(x => x * MAP_WIDTH);
const mapWasUp = { fille: false, garcon: false };
const portalLights = document.getElementById('portal-lights');
const portalLocks = document.getElementById('portal-locks');
const portalNames = ['Torah', 'Mathématiques', 'Anglais', 'Hébreu', 'Trophée'];
const lockEls = MAP_PORTALS.map((center, i) => {
  const lock = document.createElement('span');
  lock.className = 'portal-lock';
  lock.style.left = `${center / MAP_WIDTH * 100}%`;
  lock.textContent = '🔒';
  lock.setAttribute('aria-label', `${portalNames[i]} verrouillé`);
  portalLocks.appendChild(lock);
  return lock;
});
const portalEls = MAP_PORTALS.map((center, i) => {
  const light = document.createElement('div');
  light.className = 'portal-light';
  light.style.left = `${center / MAP_WIDTH * 100}%`;
  portalLights.appendChild(light);
  return light;
});
window.talUpdatePortalLights = function() {
  const progress = window.talProgress;
  for (let i=0; i<portalEls.length; i++) {
    const completed = !!progress?.isCompleted(i+1);
    const near = [fille,garcon].some(p => Math.abs(p.x + p.largeur/2 - MAP_PORTALS[i]) < 52);
    portalEls[i].classList.toggle('active', near || completed);
    portalEls[i].classList.toggle('completed', completed);
    lockEls[i].hidden = !!progress?.isUnlocked(i + 1);
  }
};

canvas.width = 800;
canvas.height = 450;
const touches = {};
// Separate touch state keeps keyboard and fingers independent.
const touchesMobiles = new Set();
let tick = 0;

const sol = 385;
const gravite = 0.55;

const fille = {
  x: 160,
  y: sol - 125,
  largeur: 80,
  hauteur: 125,
  vx: 0,
  vy: 0,
  vitesse: 4,
  auSol: true,
  direction: "right", animTick: 0, landing: 0, jumpAge: 0, image: new Image(), leftImage: new Image()
};

const garcon = {
  x: 550,
  y: sol - 125,
  largeur: 80,
  hauteur: 125,
  vx: 0,
  vy: 0,
  vitesse: 4,
  auSol: true,
  direction: "right", animTick: 0, landing: 0, jumpAge: 0, image: new Image(), leftImage: new Image()
};

fille.image.src = "assets/fille/right.png";
fille.leftImage.src = "assets/fille/left.png";
garcon.image.src = "assets/garcon/right.png";
garcon.leftImage.src = "assets/garcon/left.png";

const specialDefinitions = {
  hiphop: { durations: [180,220,220,220,220,220,240,220,220,220,600,180] },
  siiu: { durations: [120,160,180,180,140,140,140,140,180,300,700,180] }
};
for (const [p, name, folder] of [[fille, "hiphop", "fille"], [garcon, "siiu", "garcon"]]) {
  p.specialName = name;
  p.specialImage = new Image();
  p.specialImage.src = `assets/${folder}/special.png`;
  p.special = null;
}
function commencerSpecial(p) {
  if (p.special || !p.auSol || !p.specialImage.complete ||
      p.specialImage.naturalWidth !== 1536 || p.specialImage.naturalHeight !== 512) return;
  p.special = { elapsed: 0, frame: 0 };
  p.vx = p.vy = p.landing = p.movingTicks = 0;
}
function avancerSpecial(p, delta) {
  const action = p.special;
  action.elapsed += delta;
  const durations = specialDefinitions[p.specialName].durations;
  let end = 0;
  for (let i = 0; i < durations.length; i++) {
    end += durations[i];
    if (action.elapsed < end) { action.frame = i; return; }
  }
  p.special = null;
  p.animTick = p.movingTicks = p.landing = 0;
}
window.addEventListener("keydown", (e) => {
  if (window.talScreen === "sarah" && !window.talSarahWalking()) return;
  const firstPress = !touches[e.code] && !e.repeat;
  if (firstPress && e.code === "KeyS") commencerSpecial(fille);
  if (firstPress && e.code === "ArrowDown") commencerSpecial(garcon);
  touches[e.code] = true;

  if ([
    "ArrowLeft", "ArrowRight", "ArrowUp",
    "KeyA", "KeyD", "KeyW", "KeyS", "ArrowDown"
  ].includes(e.code)) {
    e.preventDefault();
  }
});

window.addEventListener("keyup", (e) => {
  touches[e.code] = false;
});

window.addEventListener("blur", () => { for (const code in touches) touches[code] = false; });

function deplacer(personnage, gauche, droite, saut, ground = sol, maxWidth = canvas.width) {
  if (personnage.special) return;
  const wasGrounded = personnage.auSol;
  personnage.animTick++;
  if (personnage.landing > 0) personnage.landing--;
  personnage.vx = 0;

  if ((touches[gauche] || touchesMobiles.has(gauche))) personnage.vx = -personnage.vitesse;
  if ((touches[droite] || touchesMobiles.has(droite))) personnage.vx = personnage.vitesse;

  if ((touches[saut] || touchesMobiles.has(saut)) && personnage.auSol) {
    personnage.jumpAge = 0;
    personnage.vy = -11;
    personnage.auSol = false;
  }

  if (personnage.vx) personnage.direction = personnage.vx < 0 ? "left" : "right";
  if (!personnage.auSol) personnage.jumpAge++;
  personnage.x += personnage.vx;
  personnage.vy += gravite;
  personnage.y += personnage.vy;

  if (personnage.y + personnage.hauteur >= ground) {
    personnage.y = ground - personnage.hauteur;
    personnage.vy = 0;
    personnage.auSol = true;
    if (!wasGrounded) personnage.landing = 7;
  }

  personnage.x = Math.max(
    0,
    Math.min(maxWidth - personnage.largeur, personnage.x)
  );
}

// Rendering only: physics, hitbox and input bindings are preserved.
function animationFrame(p) {
  if (!p.auSol) {
    const frame = p.jumpAge <= 2 ? 0 : p.jumpAge <= 4 ? 1 : p.vy < -2 ? 2 : p.vy <= 2 ? 3 : 4;
    return [3, frame];
  }
  if (p.landing) return [3, 5];
  // Keep speed=4. Walk for the first 12 simulation ticks, then use run poses.
  if (p.vx) {
    p.movingTicks = (p.movingTicks || 0) + 1;
    return [p.movingTicks < 12 ? 1 : 2, Math.floor(p.animTick / 6) % 6];
  }
  p.movingTicks = 0;
  // Blink briefly; the supplied six-frame idle sequence is intentionally slow.
  const phase = p.animTick % 240;
  return [0, phase < 210 ? Math.floor(phase / 35) % 2 : [2,3,4,5][Math.min(3,Math.floor((phase-210)/8))]];
}
function dessinerPersonnage(p) {
  if (p.special) {
    const frame = p.special.frame;
    const size = 145;
    // Jump height follows the celebration; the hitbox stays grounded.
    const lift = p.specialName === "siiu" ? [0,0,0,0,22,48,52,32,0,0,0,0][frame] : 0;
    ctx.drawImage(p.specialImage, (frame % 6)*256, Math.floor(frame/6)*256, 256, 256,
      p.x + p.largeur/2-size/2, p.y+p.hauteur-244/256*size-lift, size, size);
    return;
  }
  const [row, frame] = animationFrame(p);
  const image = p.direction === "left" ? p.leftImage : p.image;
  if (image.complete && image.naturalWidth === 1536) {
    // Square draw avoids distorting anatomy; feet anchor at y+hauteur.
    const size = 145;
    ctx.drawImage(image, frame*256, row*256, 256, 256,
      p.x + p.largeur/2 - size/2, p.y + p.hauteur - 244/256*size, size, size);
  }
}

let lastTime = null;
function dessiner(now) {
  const delta = lastTime === null || !Number.isFinite(now) ? 0 : Math.min(50, Math.max(0, now-lastTime));
  if (Number.isFinite(now)) lastTime = now;
  // Map is a second playable scene: same characters, same input and animations.
  if (window.talScreen === "carte") {
    ctx = mapCtx;
    ctx.setTransform(1,0,0,1,0,0);
    ctx.clearRect(0,0,mapCanvas.width,mapCanvas.height);
    const people = [[fille,"KeyA","KeyD","KeyW","fille"],[garcon,"ArrowLeft","ArrowRight","ArrowUp","garcon"]];
    for (const [p,left,right,up,name] of people) {
      const pressed = !!(touches[up] || touchesMobiles.has(up));
      const atPortal = MAP_PORTALS.findIndex(center => Math.abs(p.x + p.largeur/2 - center) < 52);
      // Up in front of an unlocked door enters it, otherwise it remains a jump.
      if (pressed && !mapWasUp[name] && p.auSol && atPortal >= 0) {
        if (window.talProgress?.isUnlocked(atPortal+1)) { window.talEnterWorld?.(atPortal+1); break; }
        document.getElementById('map-status').textContent = 'Ce portail est verrouillé. Termine le monde précédent pour l’ouvrir !';
      }
      mapWasUp[name] = pressed;
      deplacer(p,left,right,up,MAP_GROUND,MAP_WIDTH);
    }
    if (window.talScreen === 'carte') {
      window.talUpdatePortalLights?.();
      ctx.save();
      ctx.scale(mapCanvas.width / MAP_WIDTH, mapCanvas.height / 400);
      dessinerPersonnage(fille);
      dessinerPersonnage(garcon);
      ctx.restore();
    }
    for (const p of [fille,garcon]) if (p.special) avancerSpecial(p,delta);
    ctx = accueilCtx;
    requestAnimationFrame(dessiner);
    return;
  }
  if (window.talScreen === 'niveau') { if (!document.getElementById('desert-stage').hidden) window.talDrawDesert(delta); requestAnimationFrame(dessiner); return; }
  if (window.talScreen === 'jerusalem' || window.talScreen === 'sinai' || window.talScreen === 'sous-sols' || window.talScreen === 'maths-aventure') {
    window.talDrawJerusalem(delta);
    requestAnimationFrame(dessiner);
    return;
  }
  if (window.talScreen === 'torah-levels' || window.talScreen === 'maths-levels' || window.talScreen === 'anglais-tresor' || window.talScreen === 'maths-tresor' || window.talScreen === 'tables') {
    requestAnimationFrame(dessiner);
    return;
  }
  if (window.talScreen === 'sarah') {
    window.talDrawSarah(delta);
    requestAnimationFrame(dessiner);
    return;
  }
  ctx = accueilCtx;
  // Update after rendering so every action starts on its first pose.

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Ciel
  ctx.fillStyle = "#DDF5FF";
  ctx.fillRect(0, 0, 800, 450);

  // Sol
  ctx.fillStyle = "#91D59A";
  ctx.fillRect(0, sol, 800, 65);

  // Titre
  ctx.textAlign = "center";
  ctx.fillStyle = "#51358A";
  ctx.font = "bold 38px Arial";
  ctx.fillText("JEU IA", 400, 48);

  // Commandes
  ctx.font = "16px Arial";
  ctx.fillText("Fille : A / D / W • S : hip-hop", 190, 80);
  ctx.fillText("Garçon : ← / → / ↑ • ↓ : Siiiu", 605, 80);

  if (window.talScreen === "accueil") {
  deplacer(fille, "KeyA", "KeyD", "KeyW");
  deplacer(garcon, "ArrowLeft", "ArrowRight", "ArrowUp");

  if (fille.x >= canvas.width - fille.largeur - 1 || garcon.x >= canvas.width - garcon.largeur - 1) {
    window.talOpenMap?.();
  }
  }
  dessinerPersonnage(fille);
  dessinerPersonnage(garcon);

  for (const p of [fille, garcon]) if (p.special) avancerSpecial(p, delta);
  requestAnimationFrame(dessiner);
}

dessiner();
