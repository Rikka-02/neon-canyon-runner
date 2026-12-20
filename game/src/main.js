// main.js — flight model, missions, collisions and the game loop.
// One job: own the state and the rules; rendering lives in render.js,
// instruments in hud.js, the canyon's contents in world.js.

import { SECTORS, MISSIONS, FLIGHT } from './config.js';
import { makeRandom } from './random.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { advanceWorld, populate, planeScreenPosition } from './world.js';
import { drawScene, drawTitleCard, drawEndCard } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const input = createInput(canvas);
const audio = createAudio();

function newRun(seed) {
  const state = {
    mode: 'title',           // title | flying | paused | over
    frozen: false,           // screenshot scenes hold one exact frame
    time: 0,
    distance: 0,
    score: 0,
    combo: 0,
    comboTimer: 0,
    bestCombo: 0,
    ringsThreaded: 0,
    fuel: FLIGHT.startFuel,
    hull: FLIGHT.startHull,
    sector: 0,
    missionIndex: 0,
    mission: { ...MISSIONS[0], progress: 0 },
    plane: {
      x: 0, y: 0.46, bank: 0, pitch: 0,
      speed: FLIGHT.cruiseSpeed, throttle: 0.52, heading: 270,
    },
    boosting: false,
    entities: [],
    particles: [],
    nextSpawnZ: 520,
    rng: makeRandom(seed),
    message: '',
    messageColour: '#ffffff',
    messageUntil: 0,
    flash: 0,
    flashColour: '#ffffff',
    invulnerableUntil: 0,
    landingTimer: 0,
    overReason: '',
  };
  populate(state);
  return state;
}

let state = newRun(20261220);
let runCount = 0;

function theme() {
  return SECTORS[state.sector % SECTORS.length];
}

function say(text, colour, seconds = 1.6) {
  state.message = text;
  state.messageColour = colour || '#ffffff';
  state.messageUntil = state.time + seconds;
}

function burst(screenX, screenY, colour, count, power) {
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + state.rng.next() * 0.5;
    const speed = power * (0.35 + state.rng.next() * 0.85);
    state.particles.push({
      x: screenX, y: screenY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 30,
      life: 0.55 + state.rng.next() * 0.5,
      maxLife: 1.0,
      size: 2.5 + state.rng.next() * 4,
      colour,
    });
  }
}

function completeMission() {
  state.score += 500;
  audio.mission();
  state.missionIndex += 1;
  state.sector += 1;
  const next = MISSIONS[state.missionIndex % MISSIONS.length];
  state.mission = { ...next, progress: 0 };
  say('MISSION COMPLETE  +500', theme().ring, 2.2);
}

function missionProgress(kind, amount = 1) {
  if (state.mission.kind !== kind) return;
  state.mission.progress += amount;
  if (state.mission.progress >= state.mission.goal) completeMission();
}

function damage(amount, reason) {
  if (state.time < state.invulnerableUntil || state.mode !== 'flying') return;
  state.hull -= amount;
  state.combo = 0;
  state.invulnerableUntil = state.time + 1.2;
  state.flash = 0.4;
  state.flashColour = '#ff3b57';
  audio.damage();
  say(reason, '#ff8fa3', 1.4);
  const pos = planeScreenPosition(state.plane);
  burst(pos.x, pos.y + 20, '#ffb347', 26, 260);
  if (state.hull <= 0) {
    state.hull = 0;
    state.mode = 'over';
    state.overReason = 'HULL BREACH — THE CANYON WINS THIS TIME';
  }
}

function judgeCrossing(entity) {
  const plane = state.plane;
  const pos = planeScreenPosition(plane);

  if (entity.kind === 'ring') {
    const dx = plane.x - entity.x;
    const dy = (plane.y - entity.y) * 1.15;
    if (Math.hypot(dx, dy) < entity.radius) {
      state.combo += 1;
      state.bestCombo = Math.max(state.bestCombo, state.combo);
      state.comboTimer = 6;
      state.ringsThreaded += 1;
      const points = 100 * state.combo;
      state.score += points;
      state.flash = 0.22;
      state.flashColour = theme().ring;
      burst(pos.x, pos.y - 30, theme().ring, 34, 340);
      audio.ring(state.combo);
      say('RING +' + points + (state.combo > 1 ? '   COMBO x' + state.combo : ''),
          theme().ring, 1.3);
      missionProgress('rings');
      if (state.mission.kind === 'combo') {
        state.mission.progress = Math.min(state.combo, state.mission.goal);
        if (state.combo >= state.mission.goal) completeMission();
      }
    } else if (state.combo > 0) {
      state.combo = 0;
      say('RING MISSED — COMBO LOST', '#ffb3c2', 1.2);
    }
  } else if (entity.kind === 'pillar') {
    const dx = Math.abs(plane.x - entity.x);
    if (dx < entity.width + 0.09 && plane.y < entity.height) {
      damage(18, 'PILLAR STRIKE — HULL -18');
    } else if (dx < entity.width + 0.30 && plane.y < entity.height + 0.08) {
      state.score += 150;
      audio.nearMiss();
      say('NEAR MISS +150', '#ffd166', 1.2);
      missionProgress('nearmiss');
    }
  } else if (entity.kind === 'drone') {
    if (Math.hypot(plane.x - entity.x, plane.y - entity.y) < 0.17) {
      damage(12, 'DRONE COLLISION — HULL -12');
    }
  } else if (entity.kind === 'fuel') {
    if (Math.hypot(plane.x - entity.x, plane.y - entity.y) < 0.26) {
      state.fuel = Math.min(100, state.fuel + 45);
      state.score += 200;
      audio.refuel();
      burst(pos.x, pos.y - 20, '#ffb347', 24, 240);
      say('FUEL +45', '#ffb347', 1.4);
      missionProgress('fuel');
    }
  } else if (entity.kind === 'runway') {
    const centred = Math.abs(plane.x) < 0.20;
    const low = plane.y < 0.24;
    const slow = plane.speed < 188;
    if (centred && low && slow) {
      state.score += 1000;
      state.fuel = Math.min(100, state.fuel + 35);
      state.landingTimer = 2.6;
      plane.y = Math.max(plane.y, 0.10);
      audio.touchdown();
      say('TOUCHDOWN ON 27  +1000', '#7CFF6B', 2.4);
      missionProgress('land');
    } else {
      const why = !centred ? 'OFF CENTRELINE' : !low ? 'TOO HIGH' : 'TOO FAST';
      say('GO AROUND — ' + why, '#ffd166', 2.0);
      entity.z = -320; // clear it so a fresh approach spawns ahead
    }
  }
}

function update(dt) {
  const plane = state.plane;
  input.poll();

  // Steering: keys bank the jet directly; the mouse sets a target point.
  let targetX = plane.x;
  let targetY = plane.y;
  if (input.steer !== 0) targetX = plane.x + input.steer * dt * 1.5;
  else if (input.mouseActive) targetX = input.mouseX * 0.98;
  if (input.climb !== 0) targetY = plane.y + input.climb * dt * 0.62;
  else if (input.mouseActive) targetY = 0.50 - input.mouseY * 0.44;

  const previousX = plane.x;
  plane.x += (targetX - plane.x) * Math.min(1, dt * 5.2);
  plane.y += (targetY - plane.y) * Math.min(1, dt * 4.4);
  plane.bank += (((plane.x - previousX) / Math.max(dt, 0.001)) * 0.42 - plane.bank) *
                Math.min(1, dt * 6);
  plane.bank = Math.max(-0.85, Math.min(0.85, plane.bank));
  plane.pitch = Math.max(-1, Math.min(1, (targetY - plane.y) * 3.2));
  plane.heading += plane.bank * dt * 26;

  // Throttle, boost and the speed they buy.
  plane.throttle = Math.max(0.06, Math.min(1,
    plane.throttle + input.throttleDelta * dt * 0.55));
  state.boosting = input.boost && state.fuel > 1;
  let targetSpeed = FLIGHT.minSpeed + plane.throttle * 178 +
                    (state.boosting ? FLIGHT.boostBonus : 0);
  if (state.landingTimer > 0) {
    state.landingTimer -= dt;
    targetSpeed = 118;
    plane.y += (0.12 - plane.y) * Math.min(1, dt * 2);
    if (state.landingTimer <= 0) say('ROTATE — BACK INTO THE CANYON', '#7CFF6B', 1.6);
  }
  if (state.fuel <= 0) {
    targetSpeed = FLIGHT.minSpeed;
    plane.y -= dt * 0.16; // a dead engine only goes one way
  }
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, dt * 1.5);

  // Fuel burn: throttle and boost both cost.
  state.fuel = Math.max(0, state.fuel -
    dt * (0.5 + plane.throttle * 0.85 + (state.boosting ? 1.5 : 0)));
  if (state.fuel < 22 && state.fuel > 0 && Math.floor(state.time * 2) % 4 === 0) {
    say('LOW FUEL — FIND A CANISTER OR LAND', '#ffb347', 0.6);
  }

  // Canyon walls and floor bite.
  if (Math.abs(plane.x) > FLIGHT.lateralLimit) {
    plane.x = Math.sign(plane.x) * FLIGHT.lateralLimit;
    damage(8, 'WALL SCRAPE — HULL -8');
  }
  plane.y = Math.min(FLIGHT.ceiling, plane.y);
  if (plane.y <= FLIGHT.floor) {
    plane.y = FLIGHT.floor + 0.03;
    if (state.fuel <= 0) {
      state.mode = 'over';
      state.overReason = 'OUT OF FUEL — FORCED LANDING IN THE CANYON';
    } else {
      damage(10, 'GROUND STRIKE — HULL -10');
    }
  }

  state.distance += plane.speed * 0.92 * dt;
  if (state.combo > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }
  state.flash = Math.max(0, state.flash - dt * 1.4);

  for (const entity of advanceWorld(state, dt)) judgeCrossing(entity);

  // Engine trail particles in screen space.
  const pos = planeScreenPosition(plane);
  for (const side of [-1, 1]) {
    state.particles.push({
      x: pos.x + side * 24 + (state.rng.next() - 0.5) * 8,
      y: pos.y + 84,
      vx: (state.rng.next() - 0.5) * 26 - plane.bank * 60,
      vy: 120 + plane.speed * 0.55,
      life: 0.4, maxLife: 0.4,
      size: state.boosting ? 5.5 : 3.5,
      colour: state.boosting ? '#7ce7ff' : '#ffb37c',
    });
  }
  for (const particle of state.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 60 * dt;
    particle.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);

  audio.setEngine(plane.speed / FLIGHT.maxSpeed, state.boosting,
                  state.mode === 'flying');
}

function handleKeys() {
  const pressed = input.consumePressed();
  if (pressed.has('KeyM')) {
    say(audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', '#ffffff', 1);
  }
  if (state.mode === 'title' &&
      (pressed.has('Enter') || pressed.has('Space') || pressed.has('Pointer'))) {
    audio.unlock();
    state.mode = 'flying';
    say('THREAD THE RINGS', theme().ring, 1.8);
  } else if (state.mode === 'flying' &&
             (pressed.has('KeyP') || pressed.has('Escape'))) {
    state.mode = 'paused';
  } else if (state.mode === 'paused' &&
             (pressed.has('KeyP') || pressed.has('Escape') || pressed.has('Enter'))) {
    state.mode = 'flying';
  } else if (state.mode === 'over' &&
             (pressed.has('KeyR') || pressed.has('Enter') || pressed.has('Pointer'))) {
    restart();
  } else if (pressed.has('KeyR') && state.mode !== 'title') {
    restart();
  }
}

function restart() {
  runCount += 1;
  state = newRun(20261220 + runCount * 7919);
  state.mode = 'flying';
  say('THREAD THE RINGS', theme().ring, 1.8);
}

// Deterministic screenshot scenes: ?shot=1..4 freezes one exact frame —
// real renders of this code, staged so each shows a different promise.
function stageShot(which) {
  state = newRun(4242 + which);
  state.mode = 'flying';
  state.frozen = true;
  state.entities = [];
  state.nextSpawnZ = 4000;
  const plane = state.plane;

  if (which === 1) {
    state.score = 12400; state.combo = 6; state.distance = 8420;
    state.mission = { ...MISSIONS[0], progress: 3 };
    Object.assign(plane, { x: -0.18, y: 0.46, bank: -0.20, pitch: 0.15,
                           speed: 196, throttle: 0.72, heading: 268 });
    state.entities.push(
      { kind: 'ring', z: 150, x: 0.16, y: 0.54, radius: FLIGHT.ringRadius, spin: 0.6, counted: false },
      { kind: 'ring', z: 700, x: -0.34, y: 0.63, radius: FLIGHT.ringRadius, spin: 2.1, counted: false },
      { kind: 'pillar', z: 300, x: -0.82, y: 0, height: 0.62, width: 0.16, seed: 7, counted: false },
      { kind: 'pillar', z: 520, x: 0.88, y: 0, height: 0.7, width: 0.15, seed: 19, counted: false },
      { kind: 'pillar', z: 1020, x: -0.7, y: 0, height: 0.66, width: 0.15, seed: 23, counted: false },
      { kind: 'drone', z: 430, x: 0.62, y: 0.74, phase: 1.2, counted: false },
      { kind: 'fuel', z: 880, x: -0.4, y: 0.5, counted: false },
    );
    state.message = 'RING +600   COMBO x6';
    state.messageColour = theme().ring;
    state.messageUntil = 999;
  } else if (which === 2) {
    state.sector = 1;
    state.score = 21850; state.combo = 9; state.distance = 16300;
    state.boosting = true;
    state.mission = { ...MISSIONS[1], progress: 5 };
    Object.assign(plane, { x: 0.06, y: 0.52, bank: 0.24, pitch: 0.2,
                           speed: 294, throttle: 1, heading: 281 });
    state.entities.push(
      { kind: 'ring', z: 125, x: 0.06, y: 0.54, radius: FLIGHT.ringRadius, spin: 1.4, counted: false },
      { kind: 'ring', z: 820, x: 0.42, y: 0.4, radius: FLIGHT.ringRadius, spin: 0.2, counted: false },
      { kind: 'pillar', z: 430, x: -0.66, y: 0, height: 0.7, width: 0.15, seed: 31, counted: false },
      { kind: 'pillar', z: 560, x: 0.88, y: 0, height: 0.5, width: 0.13, seed: 43, counted: false },
    );
    burst(640, 330, theme().ring, 40, 380);
    state.flash = 0.14;
    state.flashColour = theme().ring;
    state.message = 'BOOST — COMBO x9';
    state.messageColour = '#ffd166';
    state.messageUntil = 999;
  } else if (which === 3) {
    state.sector = 2;
    state.score = 31200; state.combo = 3; state.distance = 24750;
    state.mission = { ...MISSIONS[3], progress: 0 };
    Object.assign(plane, { x: 0.02, y: 0.17, bank: 0.03, pitch: -0.12,
                           speed: 149, throttle: 0.34, heading: 270 });
    state.entities.push(
      { kind: 'runway', z: 205, x: 0, y: 0, length: 900, width: 0.42, counted: false },
      { kind: 'ring', z: 1150, x: -0.5, y: 0.66, radius: FLIGHT.ringRadius, spin: 0.9, counted: false },
      { kind: 'pillar', z: 700, x: -0.9, y: 0, height: 0.62, width: 0.14, seed: 53, counted: false },
      { kind: 'pillar', z: 900, x: 0.92, y: 0, height: 0.55, width: 0.14, seed: 61, counted: false },
    );
    state.message = 'ON FINAL — RUNWAY 27';
    state.messageColour = '#7CFF6B';
    state.messageUntil = 999;
  } else {
    state.sector = 3;
    state.score = 42600; state.combo = 4; state.distance = 38900;
    state.fuel = 34; state.hull = 71;
    state.mission = { ...MISSIONS[2], progress: 0 };
    Object.assign(plane, { x: -0.16, y: 0.55, bank: 0.32, pitch: 0.1,
                           speed: 212, throttle: 0.8, heading: 294 });
    state.entities.push(
      { kind: 'fuel', z: 135, x: 0.32, y: 0.60, counted: false },
      { kind: 'ring', z: 560, x: -0.28, y: 0.48, radius: FLIGHT.ringRadius, spin: 2.8, counted: false },
      { kind: 'drone', z: 255, x: -0.66, y: 0.72, phase: 0.4, counted: false },
      { kind: 'drone', z: 700, x: 0.66, y: 0.36, phase: 2.6, counted: false },
      { kind: 'pillar', z: 980, x: 0.1, y: 0, height: 0.6, width: 0.16, seed: 71, counted: false },
    );
    state.message = 'FUEL CANISTER AHEAD';
    state.messageColour = '#ffb347';
    state.messageUntil = 999;
  }
  state.time = 12.5;
  // A short engine trail so the frozen frame still feels fast.
  const pos = planeScreenPosition(plane);
  for (let i = 0; i < 26; i++) {
    state.particles.push({
      x: pos.x + (i % 2 === 0 ? -24 : 24) + Math.sin(i * 2.3) * 7,
      y: pos.y + 88 + i * 4.6,
      vx: 0, vy: 0, life: 0.4 - i * 0.011, maxLife: 0.4,
      size: 4.6 - i * 0.09,
      colour: state.boosting ? '#7ce7ff' : '#ffb37c',
    });
  }
}

const shotParam = new URLSearchParams(window.location.search).get('shot');
if (shotParam) stageShot(Math.max(1, Math.min(4, parseInt(shotParam, 10) || 1)));

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!state.frozen) {
    handleKeys();
    if (state.mode === 'flying') {
      state.time += dt;
      update(dt);
    } else if (state.mode === 'title') {
      state.time += dt;
      state.distance += dt * 90; // canyon drifts behind the title card
      state.plane.bank = Math.sin(state.time * 0.7) * 0.14;
      advanceWorld(state, dt);
    }
  }
  drawScene(ctx, state, theme());
  if (state.mode === 'title') drawTitleCard(ctx, state, theme());
  else if (state.mode === 'paused') {
    drawEndCard(ctx, state, theme(), 'PAUSED', ['P or ENTER to keep flying']);
  } else if (state.mode === 'over') {
    drawEndCard(ctx, state, theme(), 'FLIGHT OVER', [
      'SCORE ' + state.score + '   ·   BEST COMBO x' + state.bestCombo +
        '   ·   RINGS ' + state.ringsThreaded,
      state.overReason,
      'Press R to fly again',
    ]);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Exposed for automated play-testing; harmless in normal play.
window.__neonCanyon = { get state() { return state; }, restart };
