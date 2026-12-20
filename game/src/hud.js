// hud.js — flight instruments: the top readouts and the lit panel.
// One job: altitude, speed and heading readable at a glance in any
// screenshot, plus score, combo, mission, fuel and hull.

import { VIEW } from './config.js';

function readoutBox(ctx, x, y, label, value, unit, accent) {
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, 158, 62, 10);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = accent;
  ctx.font = '700 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 14, y + 22);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 30px "Consolas", monospace';
  ctx.fillText(value, x + 14, y + 52);
  ctx.font = '700 14px "Segoe UI", sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  const valueWidth = ctx.measureText(value).width;
  ctx.fillText(unit, x + 20 + valueWidth, y + 52);
  ctx.restore();
}

function gauge(ctx, cx, cy, radius, fraction, label, valueText, colour) {
  ctx.save();
  ctx.fillStyle = '#0b1030';
  ctx.strokeStyle = 'rgba(150,190,255,0.8)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Lit tick ring.
  for (let i = 0; i <= 10; i++) {
    const angle = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
    const inner = radius - (i % 5 === 0 ? 11 : 7);
    ctx.strokeStyle = i / 10 <= fraction ? colour : 'rgba(140,160,220,0.4)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * inner, cy + Math.sin(angle) * inner);
    ctx.lineTo(cx + Math.cos(angle) * (radius - 3), cy + Math.sin(angle) * (radius - 3));
    ctx.stroke();
  }

  const needle = Math.PI * 0.75 + Math.max(0, Math.min(1, fraction)) * Math.PI * 1.5;
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(needle) * (radius - 13), cy + Math.sin(needle) * (radius - 13));
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = colour;
  ctx.font = '800 11.5px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, cy - radius + 17);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 17px "Consolas", monospace';
  ctx.fillText(valueText, cx, cy + 26);
  ctx.restore();
}

function bar(ctx, x, y, width, fraction, label, colour) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = '800 14px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.fillStyle = 'rgba(10,14,36,0.85)';
  ctx.strokeStyle = 'rgba(150,190,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(x, y, width, 15, 7);
  ctx.fill();
  ctx.stroke();
  const filled = Math.max(0, Math.min(1, fraction));
  ctx.save();
  ctx.shadowColor = colour;
  ctx.shadowBlur = 10;
  ctx.fillStyle = filled < 0.25 ? '#ff3b57' : colour;
  ctx.beginPath();
  ctx.roundRect(x + 2, y + 2, Math.max(0, (width - 4) * filled), 11, 5);
  ctx.fill();
  ctx.restore();
  ctx.restore();
}

export function drawHud(ctx, state, theme) {
  const plane = state.plane;
  const altitudeFt = Math.round(plane.y * 2400 + 120);
  const heading = ((Math.round(plane.heading) % 360) + 360) % 360;

  // The three flight readouts, top right, big enough to read shrunk.
  readoutBox(ctx, VIEW.width - 518, 18, 'ALTITUDE', String(altitudeFt), 'FT', theme.neon);
  readoutBox(ctx, VIEW.width - 346, 18, 'SPEED', String(Math.round(plane.speed)), 'KT', '#ffd166');
  readoutBox(ctx, VIEW.width - 174, 18, 'HEADING', String(heading).padStart(3, '0') + '°', '', '#ff7eb0');

  // Score and combo, top left.
  ctx.save();
  ctx.fillStyle = 'rgba(8,10,28,0.72)';
  ctx.strokeStyle = 'rgba(150,190,255,0.65)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(18, 18, 252, 86, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = theme.neon;
  ctx.font = '800 15px "Segoe UI", sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SCORE', 36, 44);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 34px "Consolas", monospace';
  ctx.fillText(String(state.score).padStart(6, '0'), 36, 80);
  if (state.combo > 1) {
    ctx.save();
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#ffd166';
    ctx.font = '900 30px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('x' + state.combo, 254, 80);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.font = '700 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('COMBO', 254, 44);
  }
  ctx.restore();

  // Mission banner, top centre, with progress pips.
  const mission = state.mission;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(8,10,28,0.66)';
  const label = mission.label;
  // The banner sits between the score card and the flight readouts.
  const bannerCentre = 512;
  ctx.font = '800 16.5px "Segoe UI", sans-serif';
  const bannerWidth = Math.min(452,
    Math.max(320, ctx.measureText(label).width + 56));
  ctx.beginPath();
  ctx.roundRect(bannerCentre - bannerWidth / 2, 18, bannerWidth, 58, 12);
  ctx.fill();
  ctx.strokeStyle = theme.ring;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = theme.ring;
  ctx.font = '800 12.5px "Segoe UI", sans-serif';
  ctx.fillText('MISSION · ' + theme.name, bannerCentre, 40);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 16.5px "Segoe UI", sans-serif';
  ctx.fillText(label, bannerCentre, 64);
  // Progress pips under the banner.
  const pips = Math.min(mission.goal, 10);
  for (let i = 0; i < pips; i++) {
    const px = bannerCentre + (i - (pips - 1) / 2) * 22;
    ctx.fillStyle = i < mission.progress ? theme.ring : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(px, 92, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Transient centre message (ring threaded, go-around, touchdown...).
  if (state.message && state.time < state.messageUntil) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = state.messageColour || '#ffffff';
    ctx.font = '900 40px "Segoe UI", sans-serif';
    ctx.fillText(state.message, VIEW.width / 2, 168);
    ctx.restore();
  }

  drawInstrumentPanel(ctx, state, theme, altitudeFt, heading);
}

function drawInstrumentPanel(ctx, state, theme, altitudeFt, heading) {
  const plane = state.plane;
  const panelY = VIEW.height - 104;

  // Panel slab with a lit top edge.
  const slab = ctx.createLinearGradient(0, panelY, 0, VIEW.height);
  slab.addColorStop(0, 'rgba(16,20,48,0.92)');
  slab.addColorStop(1, 'rgba(6,8,24,0.97)');
  ctx.fillStyle = slab;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.height);
  ctx.lineTo(0, panelY + 26);
  ctx.quadraticCurveTo(VIEW.width / 2, panelY - 22, VIEW.width, panelY + 26);
  ctx.lineTo(VIEW.width, VIEW.height);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.shadowColor = theme.neon;
  ctx.shadowBlur = 10;
  ctx.strokeStyle = theme.neon;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, panelY + 26);
  ctx.quadraticCurveTo(VIEW.width / 2, panelY - 22, VIEW.width, panelY + 26);
  ctx.stroke();
  ctx.restore();

  const cy = panelY + 58;
  gauge(ctx, 120, cy, 42, plane.speed / 340, 'SPEED KT', String(Math.round(plane.speed)), '#ffd166');
  gauge(ctx, 268, cy, 42, altitudeFt / 2600, 'ALT FT', String(altitudeFt), theme.neon);
  gauge(ctx, VIEW.width - 268, cy, 42, plane.throttle, 'THROTTLE',
        Math.round(plane.throttle * 100) + '%', '#7CFF6B');
  gauge(ctx, VIEW.width - 120, cy, 42, heading / 360, 'HEADING',
        String(heading).padStart(3, '0') + '°', '#ff7eb0');

  // Artificial horizon in the middle: sky, ground, pitch ladder.
  const hx = VIEW.width / 2;
  const hy = cy;
  const hr = 44;
  ctx.save();
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(hx, hy);
  ctx.rotate(-plane.bank * 0.85);
  const pitchShift = plane.pitch * 18;
  ctx.fillStyle = '#2e7fd9';
  ctx.fillRect(-hr - 8, -hr - 8, (hr + 8) * 2, hr + 8 + pitchShift);
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-hr - 8, pitchShift, (hr + 8) * 2, hr + 8);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-hr - 8, pitchShift);
  ctx.lineTo(hr + 8, pitchShift);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = 'rgba(150,190,255,0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(hx, hy, hr, 0, Math.PI * 2);
  ctx.stroke();
  // Fixed aircraft symbol over the horizon ball.
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(hx - 30, hy);
  ctx.lineTo(hx - 10, hy);
  ctx.lineTo(hx, hy + 8);
  ctx.lineTo(hx + 10, hy);
  ctx.lineTo(hx + 30, hy);
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(hx, hy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  bar(ctx, hx - 300, cy + 22, 168, state.fuel / 100, 'FUEL', '#ffb347');
  bar(ctx, hx + 132, cy + 22, 168, state.hull / 100, 'HULL', '#37f4c8');

  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.font = '700 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DIST ' + (state.distance / 1000).toFixed(1) + ' KM', hx, panelY + 24);
  ctx.restore();
}
