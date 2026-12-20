// render.js — everything the chase camera sees, back to front.
// One job: sky and sun, canyon walls and floor, the entities ahead,
// particles and speed lines, then the title / pause / game-over cards.

import { VIEW } from './config.js';
import { project, planeScreenPosition } from './world.js';
import { drawAircraft } from './aircraft.js';
import { drawHud } from './hud.js';

function drawSky(ctx, state, theme) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.horizon + 60);
  sky.addColorStop(0, theme.skyTop);
  sky.addColorStop(0.55, theme.skyMid);
  sky.addColorStop(1, theme.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Stars fading in toward the top of the sky.
  ctx.save();
  for (let i = 0; i < 90; i++) {
    const sx = (i * 173.3) % VIEW.width;
    const sy = (i * 97.7) % (VIEW.horizon * 0.72);
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(state.time * 1.3 + i));
    ctx.globalAlpha = twinkle * (1 - sy / (VIEW.horizon * 0.8)) * 0.8;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.restore();

  // The low sun, dead ahead, with horizontal retro bands.
  const sunX = VIEW.width / 2 - state.plane.x * 60;
  const sunY = VIEW.horizon - 58;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 300);
  halo.addColorStop(0, theme.sun);
  halo.addColorStop(0.35, theme.fog);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 320, sunY - 320, 640, 640);
  ctx.save();
  ctx.beginPath();
  ctx.arc(sunX, sunY, 92, 0, Math.PI * 2);
  ctx.clip();
  const disc = ctx.createLinearGradient(0, sunY - 92, 0, sunY + 92);
  disc.addColorStop(0, theme.sun);
  disc.addColorStop(1, theme.skyLow);
  ctx.fillStyle = disc;
  ctx.fillRect(sunX - 92, sunY - 92, 184, 184);
  ctx.fillStyle = theme.skyMid;
  for (let i = 0; i < 4; i++) {
    ctx.globalAlpha = 0.5;
    ctx.fillRect(sunX - 92, sunY + 18 + i * 20, 184, 4 + i * 2.5);
  }
  ctx.restore();

  drawLensFlare(ctx, sunX, sunY, theme);
  drawClouds(ctx, state, theme);

  // Far mountain ridge, two parallax layers, rims lit by the sun.
  mountainRidge(ctx, state, theme, 0.006, 118, theme.skyMid, 0.55);
  mountainRidge(ctx, state, theme, 0.012, 84, theme.rockFar, 0.85);

  // Distant mesas sliding slowly past on both horizons.
  ctx.fillStyle = theme.rockFar;
  const drift = (state.distance * 0.012) % 480;
  for (let i = -1; i < 4; i++) {
    const baseX = i * 480 - drift;
    mesa(ctx, baseX + 40, VIEW.horizon + 4, 300, 74);
    mesa(ctx, baseX + 330, VIEW.horizon + 4, 190, 48);
  }
  // Mesa strata lines and a lit top rim.
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = theme.strata;
  ctx.lineWidth = 2;
  for (let i = -1; i < 4; i++) {
    const baseX = i * 480 - drift;
    ctx.beginPath();
    ctx.moveTo(baseX + 88, VIEW.horizon - 70);
    ctx.lineTo(baseX + 274, VIEW.horizon - 70);
    ctx.moveTo(baseX + 360, VIEW.horizon - 44);
    ctx.lineTo(baseX + 478, VIEW.horizon - 44);
    ctx.stroke();
  }
  ctx.restore();
}

// Ghost circles and a faint streak trailing from the sun toward camera.
function drawLensFlare(ctx, sunX, sunY, theme) {
  ctx.save();
  const cx = VIEW.width / 2;
  const cy = 380;
  for (let i = 1; i <= 4; i++) {
    const t = i * 0.42;
    const gx = sunX + (cx - sunX) * t;
    const gy = sunY + (cy - sunY) * t;
    const r = 14 + i * 17;
    ctx.globalAlpha = 0.10 - i * 0.016;
    ctx.strokeStyle = theme.sun;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha *= 0.5;
    ctx.fillStyle = theme.neon;
    ctx.beginPath();
    ctx.arc(gx, gy, r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.16;
  ctx.strokeStyle = theme.sun;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(sunX - 260, sunY);
  ctx.lineTo(sunX + 260, sunY);
  ctx.stroke();
  ctx.restore();
}

// Layered translucent cloud banks drifting at two speeds.
function drawClouds(ctx, state, theme) {
  ctx.save();
  for (let layer = 0; layer < 2; layer++) {
    const speed = layer === 0 ? 0.008 : 0.02;
    const drift = (state.distance * speed + state.time * (2 + layer * 3)) % 900;
    ctx.fillStyle = layer === 0 ? theme.skyLow : '#ffffff';
    for (let i = -1; i < 3; i++) {
      const baseX = i * 900 - drift + layer * 260;
      const baseY = 46 + layer * 58 + (i % 2) * 20;
      ctx.globalAlpha = layer === 0 ? 0.11 : 0.07;
      for (const [ox, oy, rx, ry] of [[0, 0, 210, 13], [130, -10, 160, 16],
                                      [250, 2, 180, 11], [80, 9, 230, 9]]) {
        ctx.beginPath();
        ctx.ellipse(baseX + ox, baseY + oy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      // Warm underlight on the cloud base.
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = theme.sun;
      ctx.beginPath();
      ctx.ellipse(baseX + 120, baseY + 20, 220, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = layer === 0 ? theme.skyLow : '#ffffff';
    }
  }
  ctx.restore();
}

// Jagged distant ridge; deterministic peaks so the horizon feels carved.
function mountainRidge(ctx, state, theme, parallax, height, colour, alpha) {
  const drift = (state.distance * parallax) % 320;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-40, VIEW.horizon + 6);
  for (let x = -40; x <= VIEW.width + 320; x += 46) {
    const peakSeed = Math.floor((x + drift) / 46);
    const peak = height * (0.45 + 0.55 *
      Math.abs(Math.sin(peakSeed * 12.9898) * 43758.5453 % 1));
    ctx.lineTo(x - drift + 23, VIEW.horizon - peak);
    ctx.lineTo(x - drift + 46, VIEW.horizon - peak * 0.62);
  }
  ctx.lineTo(VIEW.width + 40, VIEW.horizon + 6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function mesa(ctx, x, baseY, width, height) {
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x + width * 0.16, baseY - height);
  ctx.lineTo(x + width * 0.78, baseY - height);
  ctx.lineTo(x + width, baseY);
  ctx.closePath();
  ctx.fill();
}

// Canyon walls and floor as perspective slices rushing toward the camera.
function drawCanyon(ctx, state, theme) {
  const plane = state.plane;
  const sliceDepth = 150;
  const offset = state.distance % sliceDepth;
  const slices = [];
  for (let i = 14; i >= 0; i--) {
    slices.push(i * sliceDepth - offset + 30);
  }

  // Floor first: one trapezoid, then glowing cross-lines per slice.
  const farLeft = project(plane, { x: -1.24, y: 0, z: 2200 });
  const farRight = project(plane, { x: 1.24, y: 0, z: 2200 });
  const nearLeft = project(plane, { x: -1.24, y: 0, z: -40 });
  const nearRight = project(plane, { x: 1.24, y: 0, z: -40 });
  const floorGrad = ctx.createLinearGradient(0, VIEW.horizon, 0, VIEW.height);
  floorGrad.addColorStop(0, theme.skyLow);
  floorGrad.addColorStop(0.25, theme.floor);
  floorGrad.addColorStop(1, theme.rockNear);
  ctx.fillStyle = floorGrad;
  ctx.beginPath();
  ctx.moveTo(farLeft.x, farLeft.y);
  ctx.lineTo(farRight.x, farRight.y);
  ctx.lineTo(nearRight.x, VIEW.height);
  ctx.lineTo(nearLeft.x, VIEW.height);
  ctx.closePath();
  ctx.fill();

  for (let i = 0; i < slices.length - 1; i++) {
    const zNear = slices[i + 1];
    const zFar = slices[i];
    for (const side of [-1, 1]) {
      const baseNear = project(plane, { x: side * 1.24, y: 0, z: zNear });
      const baseFar = project(plane, { x: side * 1.24, y: 0, z: zFar });
      const topFar = project(plane, { x: side * 1.95, y: 1.02, z: zFar });
      const topNear = project(plane, { x: side * 1.95, y: 1.02, z: zNear });
      // Wall slice shaded from sunlit rim down to shadowed base, the
      // slice-to-slice alternation reading as carved rock steps.
      const wallGrad = ctx.createLinearGradient(0, topNear.y, 0, baseNear.y);
      wallGrad.addColorStop(0, i % 2 === 0 ? theme.rockFar : theme.strata);
      wallGrad.addColorStop(0.28, i % 2 === 0 ? theme.rockFar : theme.rockNear);
      wallGrad.addColorStop(1, theme.rockNear);
      ctx.fillStyle = wallGrad;
      ctx.beginPath();
      ctx.moveTo(baseNear.x, baseNear.y);
      ctx.lineTo(baseFar.x, baseFar.y);
      ctx.lineTo(topFar.x, Math.min(topFar.y, baseFar.y));
      ctx.lineTo(topNear.x, Math.min(topNear.y, baseNear.y));
      ctx.closePath();
      ctx.fill();

      // Four strata seams climbing each wall, thinner with distance.
      ctx.save();
      for (let band = 1; band <= 4; band++) {
        const t = band / 5;
        const seamX = side * (1.24 + 0.71 * t);
        const seamNear = project(plane, { x: seamX, y: t * 1.02, z: zNear });
        const seamFar = project(plane, { x: seamX, y: t * 1.02, z: zFar });
        ctx.globalAlpha = 0.34 + band * 0.07;
        ctx.strokeStyle = band % 2 ? theme.strata : theme.skyLow;
        ctx.lineWidth = Math.max(1, 3.4 - zNear / 650);
        ctx.beginPath();
        ctx.moveTo(seamNear.x, seamNear.y);
        ctx.lineTo(seamFar.x, seamFar.y);
        ctx.stroke();
      }
      // Sunlit rim along the canyon lip.
      ctx.globalAlpha = 0.75;
      ctx.strokeStyle = theme.sun;
      ctx.lineWidth = Math.max(1, 3 - zNear / 800);
      ctx.beginPath();
      ctx.moveTo(topNear.x, Math.min(topNear.y, baseNear.y));
      ctx.lineTo(topFar.x, Math.min(topFar.y, baseFar.y));
      ctx.stroke();
      ctx.restore();

      // Guide-light posts marching along each rail.
      const post = project(plane, { x: side * 1.24, y: 0.055, z: zNear });
      const postBase = project(plane, { x: side * 1.24, y: 0, z: zNear });
      if (zNear > 0 && zNear < 1600) {
        ctx.save();
        ctx.strokeStyle = 'rgba(220,235,255,0.65)';
        ctx.lineWidth = Math.max(1, 2.4 - zNear / 900);
        ctx.beginPath();
        ctx.moveTo(postBase.x, postBase.y);
        ctx.lineTo(post.x, post.y);
        ctx.stroke();
        ctx.shadowColor = theme.neon;
        ctx.shadowBlur = 14;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(post.x, post.y, Math.max(1.6, 0.014 * post.pxPerUnit), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Floor cross-line and centre dashes for speed sensation.
    const left = project(plane, { x: -1.24, y: 0, z: zNear });
    const right = project(plane, { x: 1.24, y: 0, z: zNear });
    ctx.save();
    ctx.globalAlpha = 0.4;
    ctx.strokeStyle = theme.floorLine;
    ctx.lineWidth = Math.max(1, 3 - zNear / 800);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.restore();
  }

  drawRiver(ctx, state, theme, slices);

  // Horizon fog so the canyon melts into the sun instead of ending.
  const fogGrad = ctx.createLinearGradient(0, VIEW.horizon - 46, 0, VIEW.horizon + 130);
  fogGrad.addColorStop(0, 'rgba(0,0,0,0)');
  fogGrad.addColorStop(0.45, theme.fog);
  fogGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fogGrad;
  ctx.fillRect(0, VIEW.horizon - 46, VIEW.width, 176);

  // Longitudinal floor grid, converging on the vanishing point.
  ctx.save();
  ctx.globalAlpha = 0.28;
  ctx.strokeStyle = theme.floorLine;
  ctx.lineWidth = 2;
  for (const gx of [-0.82, -0.41, 0, 0.41, 0.82]) {
    const far = project(plane, { x: gx, y: 0, z: 2200 });
    const near = project(plane, { x: gx, y: 0, z: -40 });
    ctx.beginPath();
    ctx.moveTo(far.x, far.y);
    ctx.lineTo(near.x, Math.min(near.y, VIEW.height));
    ctx.stroke();
  }
  ctx.restore();

  // Neon guide rails where floor meets wall.
  for (const side of [-1, 1]) {
    const far = project(plane, { x: side * 1.24, y: 0.015, z: 2200 });
    const near = project(plane, { x: side * 1.24, y: 0.015, z: -40 });
    ctx.save();
    ctx.shadowColor = theme.neon;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = theme.neon;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(far.x, far.y);
    ctx.lineTo(near.x, Math.min(near.y, VIEW.height));
    ctx.stroke();
    ctx.restore();
  }
}

// A reflective river ribbon winding down the canyon floor, catching
// the sun in dashes that rush toward the camera.
function drawRiver(ctx, state, theme, slices) {
  const plane = state.plane;
  const centreAt = (z) => -0.52 + Math.sin((state.distance + z) * 0.0016) * 0.30;
  ctx.save();
  for (let i = 0; i < slices.length - 1; i++) {
    const zNear = slices[i + 1];
    const zFar = slices[i];
    const half = 0.17;
    const a = project(plane, { x: centreAt(zNear) - half, y: 0.004, z: zNear });
    const b = project(plane, { x: centreAt(zNear) + half, y: 0.004, z: zNear });
    const c = project(plane, { x: centreAt(zFar) + half, y: 0.004, z: zFar });
    const d = project(plane, { x: centreAt(zFar) - half, y: 0.004, z: zFar });
    const water = ctx.createLinearGradient(a.x, 0, b.x, 0);
    water.addColorStop(0, 'rgba(20,60,120,0.55)');
    water.addColorStop(0.5, theme.fog);
    water.addColorStop(1, 'rgba(10,30,80,0.55)');
    ctx.fillStyle = water;
    ctx.beginPath();
    ctx.moveTo(a.x, Math.min(a.y, VIEW.height));
    ctx.lineTo(b.x, Math.min(b.y, VIEW.height));
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
    ctx.fill();
    // Sun glitter dashes on the water surface.
    if (i % 2 === 0 && zNear > 0) {
      const mid = project(plane, { x: centreAt(zNear), y: 0.006, z: zNear });
      ctx.globalAlpha = 0.55;
      ctx.strokeStyle = theme.sun;
      ctx.lineWidth = Math.max(1, 2.6 - zNear / 800);
      const w = Math.max(4, 0.07 * mid.pxPerUnit);
      ctx.beginPath();
      ctx.moveTo(mid.x - w, mid.y);
      ctx.lineTo(mid.x + w, mid.y);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
}

function drawRing(ctx, state, theme, ring) {
  const plane = state.plane;
  const p = project(plane, ring);
  const rx = ring.radius * p.pxPerUnit;
  const ry = rx * 0.84;
  if (rx < 4) return;
  const pulse = 1 + Math.sin(state.time * 5 + ring.spin) * 0.03;

  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(pulse, pulse);

  // Translucent membrane so the target reads as a gate, not a hoop.
  ctx.fillStyle = theme.fog;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Outer dashed halo ring counter-rotating against the chevrons.
  ctx.save();
  ctx.rotate(-ring.spin * 0.6);
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = Math.max(1.5, rx * 0.03);
  ctx.setLineDash([rx * 0.16, rx * 0.11]);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 1.13, ry * 1.13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  ctx.shadowColor = theme.ring;
  ctx.shadowBlur = Math.min(42, rx * 0.45);
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = Math.max(3.5, rx * 0.105);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.lineWidth = Math.max(1.2, rx * 0.028);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx * 0.93, ry * 0.93, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Rotating chevrons pointing pilots through the middle.
  ctx.fillStyle = theme.ring;
  for (let i = 0; i < 4; i++) {
    const angle = ring.spin + (i * Math.PI) / 2;
    const cx = Math.cos(angle) * rx;
    const cy = Math.sin(angle) * ry;
    const size = Math.max(3, rx * 0.11);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle + Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(0, -size);
    ctx.lineTo(size * 0.8, size * 0.7);
    ctx.lineTo(-size * 0.8, size * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Centre diamond: the exact spot to aim for.
  const d = Math.max(3, rx * 0.09);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(0, -d);
  ctx.lineTo(d, 0);
  ctx.lineTo(0, d);
  ctx.lineTo(-d, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPillar(ctx, state, theme, pillar) {
  const plane = state.plane;
  const base = project(plane, { x: pillar.x, y: 0, z: pillar.z });
  const top = project(plane, { x: pillar.x, y: pillar.height, z: pillar.z });
  const halfBase = pillar.width * base.pxPerUnit;
  const halfTop = halfBase * 0.52;
  if (halfBase < 2) return;
  const jag = (n) => Math.sin(pillar.seed + n * 2.7) * halfBase * 0.16;

  const rock = ctx.createLinearGradient(base.x - halfBase, 0, base.x + halfBase, 0);
  rock.addColorStop(0, theme.rockNear);
  rock.addColorStop(0.5, theme.rockFar);
  rock.addColorStop(1, theme.rockNear);
  ctx.fillStyle = rock;
  ctx.beginPath();
  ctx.moveTo(base.x - halfBase, base.y);
  ctx.lineTo(top.x - halfTop + jag(1), top.y + halfBase * 0.1);
  ctx.lineTo(top.x + jag(2), top.y - halfBase * 0.08);
  ctx.lineTo(top.x + halfTop + jag(3), top.y + halfBase * 0.12);
  ctx.lineTo(base.x + halfBase, base.y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,200,170,0.5)';
  ctx.lineWidth = Math.max(1, halfBase * 0.03);
  ctx.stroke();

  // Strata bands and a warning beacon on top.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = theme.strata;
  for (let i = 1; i <= 3; i++) {
    const t = i / 4;
    const y = base.y + (top.y - base.y) * t;
    const half = halfBase + (halfTop - halfBase) * t;
    ctx.lineWidth = Math.max(1, halfBase * 0.035);
    ctx.beginPath();
    ctx.moveTo(base.x - half * 0.92, y);
    ctx.lineTo(base.x + half * 0.92, y - halfBase * 0.04);
    ctx.stroke();
  }
  ctx.restore();
  if (Math.sin(state.time * 4 + pillar.seed) > 0.2) {
    ctx.save();
    ctx.shadowColor = '#ff3b57';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ff3b57';
    ctx.beginPath();
    ctx.arc(top.x, top.y - halfBase * 0.1, Math.max(2.5, halfBase * 0.07), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawDrone(ctx, state, theme, drone) {
  const p = project(state.plane, drone);
  const s = Math.max(0.12, p.pxPerUnit / 620);
  if (s < 0.14) return;
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(state.time * 3 + drone.phase) * 4 * s);
  ctx.scale(s, s);
  ctx.strokeStyle = 'rgba(200,225,255,0.85)';
  ctx.lineWidth = 4;
  for (const [rx, ry] of [[-34, -14], [34, -14], [-34, 16], [34, 16]]) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(rx, ry);
    ctx.stroke();
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.fillStyle = '#cfe6ff';
    ctx.beginPath();
    ctx.ellipse(rx, ry - 4, 22, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const body = ctx.createLinearGradient(-24, 0, 24, 0);
  body.addColorStop(0, '#232c52');
  body.addColorStop(0.5, '#5a6cb4');
  body.addColorStop(1, '#141b38');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 26, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = theme.neon;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.save();
  ctx.shadowColor = '#ff3b57';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#ff3b57';
  ctx.beginPath();
  ctx.arc(0, 1, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 1, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFuel(ctx, state, theme, fuel) {
  const p = project(state.plane, fuel);
  const s = Math.max(0.1, p.pxPerUnit / 620);
  if (s < 0.13) return;
  // Beacon beam so a canister reads from far down the canyon.
  ctx.save();
  const beam = ctx.createLinearGradient(0, p.y - 190 * s, 0, p.y + 60 * s);
  beam.addColorStop(0, 'rgba(255,179,71,0)');
  beam.addColorStop(0.75, 'rgba(255,179,71,0.35)');
  beam.addColorStop(1, 'rgba(255,179,71,0)');
  ctx.fillStyle = beam;
  ctx.fillRect(p.x - 13 * s, p.y - 190 * s, 26 * s, 250 * s);
  ctx.restore();
  ctx.save();
  ctx.translate(p.x, p.y + Math.sin(state.time * 2.4 + fuel.x * 9) * 6 * s);
  ctx.scale(s, s);
  ctx.shadowColor = '#ffb347';
  ctx.shadowBlur = 26;
  const can = ctx.createLinearGradient(-24, 0, 24, 0);
  can.addColorStop(0, '#b45f06');
  can.addColorStop(0.5, '#ffb347');
  can.addColorStop(1, '#8a4703');
  ctx.fillStyle = can;
  ctx.beginPath();
  ctx.roundRect(-25, -34, 50, 68, 9);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#ffe2b0';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#5c2e02';
  ctx.fillRect(-14, -46, 28, 13);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 19px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FUEL', 0, 7);
  ctx.font = '900 24px "Segoe UI", sans-serif';
  ctx.fillText('+', 0, 32);
  ctx.restore();
}

function drawRunway(ctx, state, theme, runway) {
  const plane = state.plane;
  const nearZ = Math.max(runway.z, -30);
  const farZ = runway.z + runway.length;
  const corners = [
    project(plane, { x: -runway.width, y: 0, z: nearZ }),
    project(plane, { x: runway.width, y: 0, z: nearZ }),
    project(plane, { x: runway.width, y: 0, z: farZ }),
    project(plane, { x: -runway.width, y: 0, z: farZ }),
  ];
  // Asphalt slab.
  ctx.fillStyle = '#1c2036';
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  ctx.lineTo(corners[1].x, corners[1].y);
  ctx.lineTo(corners[2].x, corners[2].y);
  ctx.lineTo(corners[3].x, corners[3].y);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Approach light bars leading the eye to the threshold.
  for (let i = 1; i <= 5; i++) {
    const z = runway.z - i * 68;
    if (z < -10) continue;
    const left = project(plane, { x: -0.16, y: 0.01, z });
    const right = project(plane, { x: 0.16, y: 0.01, z });
    ctx.save();
    ctx.shadowColor = '#ffffff';
    ctx.shadowBlur = 12;
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = Math.max(1.5, 0.012 * left.pxPerUnit);
    ctx.beginPath();
    ctx.moveTo(left.x, left.y);
    ctx.lineTo(right.x, right.y);
    ctx.stroke();
    ctx.restore();
  }
  // Threshold piano keys.
  if (runway.z > -30 && runway.z < 1100) {
    for (let i = 0; i < 8; i++) {
      const kx = -runway.width * 0.82 + i * runway.width * 0.235;
      const a = project(plane, { x: kx, y: 0.005, z: runway.z + 26 });
      const b = project(plane, { x: kx + runway.width * 0.12, y: 0.005, z: runway.z + 26 });
      const c = project(plane, { x: kx + runway.width * 0.12, y: 0.005, z: runway.z + 118 });
      const d = project(plane, { x: kx, y: 0.005, z: runway.z + 118 });
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      ctx.beginPath();
      ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
    }
    // PAPI glide-path lights beside the touchdown zone.
    for (let i = 0; i < 4; i++) {
      const papi = project(plane,
        { x: -(runway.width + 0.10), y: 0.02, z: runway.z + 150 + i * 26 });
      ctx.save();
      ctx.shadowBlur = 14;
      ctx.shadowColor = i < 2 ? '#ffffff' : '#ff3b57';
      ctx.fillStyle = i < 2 ? '#ffffff' : '#ff3b57';
      ctx.beginPath();
      ctx.arc(papi.x, papi.y, Math.max(2, 0.018 * papi.pxPerUnit), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Threshold stripes, centreline dashes and edge lights marching away.
  for (let i = 0; i < 12; i++) {
    const z = runway.z + 40 + i * 62;
    if (z < -20) continue;
    const centre = project(plane, { x: 0, y: 0, z });
    const dashW = Math.max(1.5, 0.022 * centre.pxPerUnit);
    const dashH = Math.max(2, 26 * (140 / (z + 140)));
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.fillRect(centre.x - dashW / 2, centre.y - dashH, dashW, dashH);
    for (const side of [-1, 1]) {
      const light = project(plane, { x: side * (runway.width + 0.045), y: 0.012, z });
      ctx.save();
      ctx.shadowColor = theme.neon;
      ctx.shadowBlur = 12;
      ctx.fillStyle = theme.neon;
      ctx.beginPath();
      ctx.arc(light.x, light.y, Math.max(1.8, 0.016 * light.pxPerUnit), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  if (runway.z > -20 && runway.z < 900) {
    const num = project(plane, { x: 0, y: 0, z: runway.z + 130 });
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = '900 ' + Math.max(14, 0.11 * num.pxPerUnit) + 'px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('27', num.x, num.y);
    ctx.restore();
  }
}

function drawEntities(ctx, state, theme) {
  const sorted = [...state.entities].sort((a, b) => b.z - a.z);
  for (const entity of sorted) {
    if (entity.z < -40 && entity.kind !== 'runway') continue;
    if (entity.kind === 'ring') drawRing(ctx, state, theme, entity);
    else if (entity.kind === 'pillar') drawPillar(ctx, state, theme, entity);
    else if (entity.kind === 'drone') drawDrone(ctx, state, theme, entity);
    else if (entity.kind === 'fuel') drawFuel(ctx, state, theme, entity);
    else if (entity.kind === 'runway') drawRunway(ctx, state, theme, entity);
  }
}

function drawParticles(ctx, state) {
  for (const particle of state.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, particle.life / particle.maxLife);
    ctx.shadowColor = particle.colour;
    ctx.shadowBlur = 10;
    ctx.fillStyle = particle.colour;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawSpeedLines(ctx, state) {
  if (!state.boosting) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 26; i++) {
    const angle = (i / 26) * Math.PI * 2 + state.time * 0.7;
    const inner = 330 + ((i * 53 + state.distance * 2.2) % 190);
    const cx = VIEW.width / 2;
    const cy = 380;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner * 0.62);
    ctx.lineTo(cx + Math.cos(angle) * (inner + 74), cy + Math.sin(angle) * (inner + 74) * 0.62);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawScene(ctx, state, theme) {
  drawSky(ctx, state, theme);
  drawCanyon(ctx, state, theme);
  drawEntities(ctx, state, theme);
  drawParticles(ctx, state);
  drawSpeedLines(ctx, state);

  const pos = planeScreenPosition(state.plane);
  const bob = Math.sin(state.time * 2.1) * 3;
  drawAircraft(ctx, { x: pos.x, y: pos.y + bob }, state.plane, theme,
               state.time, state.boosting);

  // Damage / ring flash wash.
  if (state.flash > 0.01) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.4, state.flash);
    ctx.fillStyle = state.flashColour;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.restore();
  }

  // Vignette to keep eyes on the canyon.
  const vignette = ctx.createRadialGradient(
    VIEW.width / 2, 360, 330, VIEW.width / 2, 360, 820);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(5,2,16,0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  drawHud(ctx, state, theme);
}

export function drawTitleCard(ctx, state, theme) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,26,0.45)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';

  ctx.shadowColor = theme.neon;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 84px "Segoe UI", sans-serif';
  ctx.fillText('NEON CANYON', VIEW.width / 2, 196);
  ctx.fillStyle = theme.ring;
  ctx.fillText('RUNNER', VIEW.width / 2, 282);
  ctx.shadowBlur = 0;

  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = '600 23px "Segoe UI", sans-serif';
  ctx.fillText('Thread the rings. Dodge the pillars. Land before the fuel runs dry.',
               VIEW.width / 2, 338);

  ctx.font = '700 20px "Segoe UI", sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('MOUSE or ← → ↑ ↓  steer      W / S  throttle      SPACE  boost',
               VIEW.width / 2, 404);
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('P pause · M mute · R restart', VIEW.width / 2, 438);

  const pulse = 0.72 + Math.sin(state.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 30px "Segoe UI", sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO FLY', VIEW.width / 2, 512);
  ctx.restore();
}

export function drawEndCard(ctx, state, theme, heading, lines) {
  ctx.save();
  ctx.fillStyle = 'rgba(10,4,26,0.58)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.shadowColor = theme.neon;
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 68px "Segoe UI", sans-serif';
  ctx.fillText(heading, VIEW.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.font = '700 26px "Segoe UI", sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffd166' : 'rgba(255,255,255,0.92)';
    ctx.fillText(line, VIEW.width / 2, 330 + i * 44);
  });
  ctx.restore();
}
