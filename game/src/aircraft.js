// aircraft.js — the player's jet, drawn from a chase camera.
// One job: one recognisable aircraft, big in frame, banking and pitching
// with the flight model, engines lit and nav lights blinking.

export function drawAircraft(ctx, pos, plane, theme, time, boosting) {
  const bank = plane.bank;                 // radians, + = right wing down
  const pitch = plane.pitch;               // -1 nose down .. 1 nose up
  const scale = 1 + pitch * 0.05;

  ctx.save();
  ctx.translate(pos.x, pos.y);
  ctx.rotate(bank);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.08));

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
