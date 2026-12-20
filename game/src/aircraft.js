// aircraft.js — the player's jet, drawn from a chase camera.
// One job: one recognisable aircraft, big in frame, banking and pitching
// with the flight model, engines lit and nav lights blinking.

export function drawAircraft(ctx, pos, plane, theme, time, boosting) {
  const bank = plane.bank;                 // radians, + = right wing down
  const pitch = plane.pitch;               // -1 nose down .. 1 nose up
  const scale = 1.22 + pitch * 0.05;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(bank);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.08));

  // Wingtip contrails streaming back and fading into the canyon air.
  for (const side of [-1, 1]) {
    const trail = ctx.createLinearGradient(side * 200, 44, side * 252, 190);
    trail.addColorStop(0, 'rgba(255,255,255,0.55)');
    trail.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = trail;
    ctx.beginPath();
    ctx.moveTo(side * 196, 40);
    ctx.lineTo(side * 208, 48);
    ctx.lineTo(side * 268, 196);
    ctx.lineTo(side * 232, 196);
    ctx.closePath();
    ctx.fill();
  }

  // Soft shadow glow under the airframe so it lifts off the terrain.
  const glow = ctx.createRadialGradient(0, 26, 10, 0, 26, 210);
  glow.addColorStop(0, 'rgba(0,0,0,0.35)');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.ellipse(0, 30, 215, 52, 0, 0, Math.PI * 2);
  ctx.fill();

  // Main wings: swept, with neon tip rails in the sector colour.
  for (const side of [-1, 1]) {
    const wing = ctx.createLinearGradient(0, 0, side * 205, 40);
    wing.addColorStop(0, '#3d4a7a');
    wing.addColorStop(0.55, '#232c52');
    wing.addColorStop(1, '#141b38');
    ctx.fillStyle = wing;
    ctx.beginPath();
    ctx.moveTo(side * 26, -6);
    ctx.lineTo(side * 198, 34 + pitch * 10);
    ctx.lineTo(side * 206, 48 + pitch * 10);
    ctx.lineTo(side * 44, 34);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,200,255,0.55)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Neon tip rail.
    ctx.save();
    ctx.shadowColor = theme.neon;
    ctx.shadowBlur = 16;
    ctx.strokeStyle = theme.neon;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(side * 150, 27 + pitch * 8);
    ctx.lineTo(side * 202, 44 + pitch * 10);
    ctx.stroke();
    ctx.restore();

    // Underwing pod.
    ctx.fillStyle = '#1b2347';
    ctx.beginPath();
    ctx.ellipse(side * 104, 34, 30, 10, side * 0.16, 0, Math.PI * 2);
    ctx.fill();

    // Wing panel lines and aileron hinge.
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = 'rgba(170,205,255,0.7)';
    ctx.lineWidth = 1.6;
    for (const t of [0.38, 0.62, 0.84]) {
      ctx.beginPath();
      ctx.moveTo(side * (26 + 172 * t), -6 + 40 * t + pitch * 10 * t);
      ctx.lineTo(side * (44 + 162 * t), 34 + 14 * t + pitch * 10 * t);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(side * 70, 22);
    ctx.lineTo(side * 188, 40 + pitch * 10);
    ctx.stroke();
    ctx.restore();

    // Underwing missile with fins and a lit seeker head.
    ctx.save();
    ctx.translate(side * 138, 44);
    ctx.rotate(side * 0.10);
    const missile = ctx.createLinearGradient(0, -7, 0, 7);
    missile.addColorStop(0, '#dfe9ff');
    missile.addColorStop(0.5, '#8fa5dd');
    missile.addColorStop(1, '#3d4a7a');
    ctx.fillStyle = missile;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff5e8a';
    ctx.beginPath();
    ctx.moveTo(side * 22, -7);
    ctx.lineTo(side * 34, 0);
    ctx.lineTo(side * 22, 7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#232c52';
    for (const finY of [-11, 11]) {
      ctx.beginPath();
      ctx.moveTo(-side * 24, 0);
      ctx.lineTo(-side * 36, finY);
      ctx.lineTo(-side * 30, 0);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Horizontal stabilizer behind the wing root.
    const stab = ctx.createLinearGradient(0, 30, side * 96, 58);
    stab.addColorStop(0, '#33427a');
    stab.addColorStop(1, '#141b38');
    ctx.fillStyle = stab;
    ctx.beginPath();
    ctx.moveTo(side * 18, 38);
    ctx.lineTo(side * 98, 62);
    ctx.lineTo(side * 102, 72);
    ctx.lineTo(side * 26, 58);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(160,200,255,0.5)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // Twin tail fins.
  for (const side of [-1, 1]) {
    const fin = ctx.createLinearGradient(0, -70, 0, 10);
    fin.addColorStop(0, '#4a5aa0');
    fin.addColorStop(1, '#1d2650');
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(side * 20, 8);
    ctx.lineTo(side * 52, -66 - pitch * 8);
    ctx.lineTo(side * 70, -62 - pitch * 8);
    ctx.lineTo(side * 44, 16);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,210,255,0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = theme.neon;
    ctx.beginPath();
    ctx.arc(side * 60, -60 - pitch * 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
    // Squadron chevron painted on each fin.
    ctx.save();
    ctx.shadowColor = theme.neon;
    ctx.shadowBlur = 8;
    ctx.strokeStyle = theme.neon;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(side * 34, -18);
    ctx.lineTo(side * 52, -42 - pitch * 6);
    ctx.lineTo(side * 60, -18);
    ctx.stroke();
    ctx.restore();
  }

  // Fuselage: a tapered body seen from behind and slightly above.
  const body = ctx.createLinearGradient(-46, 0, 46, 0);
  body.addColorStop(0, '#1a2148');
  body.addColorStop(0.32, '#5a6cb4');
  body.addColorStop(0.5, '#93a7e8');
  body.addColorStop(0.68, '#46569c');
  body.addColorStop(1, '#141b3d');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -96 - pitch * 14);
  ctx.bezierCurveTo(34, -70, 48, -18, 44, 34);
  ctx.bezierCurveTo(40, 62, 22, 76, 0, 78);
  ctx.bezierCurveTo(-22, 76, -40, 62, -44, 34);
  ctx.bezierCurveTo(-48, -18, -34, -70, 0, -96 - pitch * 14);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(190,220,255,0.75)';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Canopy glass with a sunset reflection streak.
  const glass = ctx.createLinearGradient(0, -88, 0, -18);
  glass.addColorStop(0, '#bfe9ff');
  glass.addColorStop(0.45, '#2e7fd9');
  glass.addColorStop(1, '#123a75');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -86 - pitch * 12);
  ctx.bezierCurveTo(20, -64, 25, -36, 18, -14);
  ctx.bezierCurveTo(8, -4, -8, -4, -18, -14);
  ctx.bezierCurveTo(-25, -36, -20, -64, 0, -86 - pitch * 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,250,255,0.9)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.ellipse(-6, -58 - pitch * 10, 5, 20, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Canopy frame arch and a diagonal sky reflection.
  ctx.strokeStyle = 'rgba(16,24,56,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-21, -34);
  ctx.quadraticCurveTo(0, -46, 21, -34);
  ctx.stroke();
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-13, -72 - pitch * 10);
  ctx.lineTo(9, -30);
  ctx.stroke();
  ctx.restore();

  // Fuselage panel seams, intake humps and spine rivet line.
  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.strokeStyle = 'rgba(190,220,255,0.8)';
  ctx.lineWidth = 1.7;
  for (const seamY of [-2, 24, 46]) {
    ctx.beginPath();
    ctx.ellipse(0, seamY, 42 - Math.abs(seamY - 20) * 0.22, 9, 0, 0.15, Math.PI - 0.15);
    ctx.stroke();
  }
  ctx.restore();
  for (const side of [-1, 1]) {
    const intake = ctx.createLinearGradient(side * 30, 0, side * 52, 0);
    intake.addColorStop(0, '#46569c');
    intake.addColorStop(1, '#141b3d');
    ctx.fillStyle = intake;
    ctx.beginPath();
    ctx.ellipse(side * 40, 20, 10, 24, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#101736';
    ctx.beginPath();
    ctx.ellipse(side * 42, 12, 5.5, 12, side * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(170,210,255,0.65)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }

  // Spine stripe in the sector neon.
  ctx.save();
  ctx.shadowColor = theme.neon;
  ctx.shadowBlur = 12;
  ctx.strokeStyle = theme.neon;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(0, 52);
  ctx.stroke();
  ctx.restore();

  // Engine nozzles with lit cores; boost stretches the flame.
  for (const side of [-1, 1]) {
    const ex = side * 24;
    const ey = 62;
    ctx.fillStyle = '#0c1026';
    ctx.beginPath();
    ctx.ellipse(ex, ey, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8fa5dd';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    const flame = boosting ? 46 + Math.sin(time * 40 + side) * 8 : 20;
    const fire = ctx.createRadialGradient(ex, ey, 1, ex, ey + flame * 0.4, flame);
    fire.addColorStop(0, '#ffffff');
    fire.addColorStop(0.25, '#9be7ff');
    fire.addColorStop(0.6, 'rgba(55,160,255,0.75)');
    fire.addColorStop(1, 'rgba(55,160,255,0)');
    ctx.fillStyle = fire;
    ctx.beginPath();
    ctx.ellipse(ex, ey + flame * 0.38, 10, flame * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shock diamonds marching down the exhaust plume.
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 3; i++) {
      const dy = ey + 12 + i * flame * 0.26;
      const dw = 6.5 - i * 1.6;
      ctx.beginPath();
      ctx.moveTo(ex, dy - 7);
      ctx.lineTo(ex + dw, dy);
      ctx.lineTo(ex, dy + 7);
      ctx.lineTo(ex - dw, dy);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Blinking nav lights: red left, green right, white strobe.
  const blink = (Math.sin(time * 6) > 0.55);
  const lights = [
    { x: -204, y: 42, colour: '#ff3b57', on: true },
    { x: 204, y: 42, colour: '#2eff8a', on: true },
    { x: 0, y: 76, colour: '#ffffff', on: blink },
  ];
  for (const light of lights) {
    if (!light.on) continue;
    ctx.save();
    ctx.shadowColor = light.colour;
    ctx.shadowBlur = 18;
    ctx.fillStyle = light.colour;
    ctx.beginPath();
    ctx.arc(light.x, light.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}
