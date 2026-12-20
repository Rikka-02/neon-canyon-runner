// world.js — the canyon's contents and the chase-camera projection.
// One job: spawn rings, pillars, drones, fuel and the runway ahead of
// the plane, move them toward it, and project world units to pixels.

import { VIEW, FLIGHT } from './config.js';

export function project(plane, entity) {
  const pxPerUnit = 620 * (140 / (entity.z + 140));
  return {
    x: VIEW.width / 2 + (entity.x - plane.x * 0.45) * pxPerUnit,
    y: VIEW.horizon + (0.62 - entity.y) * pxPerUnit * 0.72 +
       (plane.y - 0.45) * pxPerUnit * 0.18,
    pxPerUnit,
  };
}

export function planeScreenPosition(plane) {
  return {
    x: VIEW.width / 2 + plane.x * 250,
    y: 478 - plane.y * 176,
  };
}

function spawnRing(state, z) {
  const rng = state.rng;
  state.entities.push({
    kind: 'ring', z,
    x: rng.range(-0.62, 0.62),
    y: rng.range(0.24, 0.78),
    radius: FLIGHT.ringRadius,
    spin: rng.range(0, Math.PI * 2),
    counted: false,
  });
}

function spawnPillar(state, z) {
  const rng = state.rng;
  state.entities.push({
    kind: 'pillar', z,
    x: rng.range(-0.95, 0.95),
    y: 0,
    height: rng.range(0.34, 0.72),
    width: rng.range(0.10, 0.17),
    seed: rng.next() * 100,
    counted: false,
  });
}

function spawnDrone(state, z) {
  const rng = state.rng;
  state.entities.push({
    kind: 'drone', z,
    x: rng.range(-0.7, 0.7),
    y: rng.range(0.3, 0.8),
    phase: rng.range(0, Math.PI * 2),
    counted: false,
  });
}

function spawnFuel(state, z) {
  const rng = state.rng;
  state.entities.push({
    kind: 'fuel', z,
    x: rng.range(-0.55, 0.55),
    y: rng.range(0.28, 0.7),
    counted: false,
  });
}

export function spawnRunway(state, z) {
  state.entities.push({
    kind: 'runway', z, x: 0, y: 0, length: 760, width: 0.34, counted: false,
  });
}

// Keep the canyon populated roughly 2.2 km ahead. Density rises with
// sector so later missions ask for quicker hands.
export function populate(state) {
  const difficulty = Math.min(state.sector, 5);
  while (state.nextSpawnZ < 2200) {
    const z = state.nextSpawnZ;
    const roll = state.rng.next();
    const missionKind = state.mission.kind;
    if (missionKind === 'fuel' && roll < 0.34) spawnFuel(state, z);
    else if (roll < 0.52) spawnRing(state, z);
    else if (roll < 0.52 + 0.26 + difficulty * 0.02) spawnPillar(state, z);
    else if (roll < 0.9) spawnDrone(state, z);
    else spawnFuel(state, z);
    state.nextSpawnZ += state.rng.range(210, 340) - difficulty * 14;
  }
  if (state.mission.kind === 'land' &&
      !state.entities.some((e) => e.kind === 'runway')) {
    spawnRunway(state, 1750);
  }
}

// Advance everything toward the plane. Returns the entities that crossed
// the plane's plane this frame, for main.js to judge (ring threaded,
// pillar clipped, runway threshold reached...).
export function advanceWorld(state, dt) {
  const speedMps = state.plane.speed * 0.92;
  const crossed = [];
  for (const entity of state.entities) {
    entity.z -= speedMps * dt;
    if (entity.kind === 'drone') {
      entity.x += Math.sin(state.time * 1.7 + entity.phase) * dt * 0.14;
    }
    if (entity.kind === 'ring') entity.spin += dt * 1.4;
    if (!entity.counted && entity.z <= 0) {
      entity.counted = true;
      crossed.push(entity);
    }
  }
  state.nextSpawnZ -= speedMps * dt;
  state.entities = state.entities.filter((e) => e.z > -260);
  populate(state);
  return crossed;
}
