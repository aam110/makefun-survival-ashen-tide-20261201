/* render.js — every pixel of ASHEN TIDE: sky, volcanic ground, entities,
   living light, the full side-panel HUD, minimap, annotations, craft panel. */

'use strict';

var VIEW_W = 880;          /* world viewport width (HUD takes the rest) */
var VIEW_H = 720;
var HUD_X = 880;
var HUD_W = 400;
var CAM_W = 900;           /* world units visible across the viewport */
var SCALE = VIEW_W / CAM_W;

/* World (x, y) -> screen (x, y). Ground band starts at y 360. */
function toScreen(cam, wx, wy) {
  return { x: (wx - cam.x) * SCALE, y: 360 + (wy / WORLD_H) * 350 };
}

/* Sky palette keyframes by minute of day. */
function skyFor(minute) {
  const t = minute;
  if (t >= 360 && t < 1020) {           /* day 06:00-17:00 */
    return { top: '#7fb2d9', mid: '#cfe3ee', low: '#f2d9a0', sun: '#ffd94a', light: 1, night: false, phase: 'SIANG' };
  }
  if (t >= 1020 && t < 1170) {         /* dusk 17:00-19:30 */
    return { top: '#4a2c4d', mid: '#c65f33', low: '#f08a3c', sun: '#ff7a2a', light: 0.55, night: false, phase: 'SENJA' };
  }
  if (t >= 1170 || t < 330) {          /* night 19:30-05:30 */
    return { top: '#070a18', mid: '#131a33', low: '#2a2338', sun: '#e8ecff', light: 0.12, night: true, phase: 'MALAM' };
  }
  return { top: '#5a4a6e', mid: '#d98a5f', low: '#f2c078', sun: '#ffb347', light: 0.7, night: false, phase: 'FAJAR' }; /* dawn */
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, bg, label, valueText) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.strokeStyle = '#00000088';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 4, y + h - 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 4, y + h - 4);
  ctx.textAlign = 'left';
}

function panel(ctx, x, y, w, h, title) {
  ctx.fillStyle = '#221812';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  if (title) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(title, x + 8, y + 16);
    ctx.strokeStyle = '#5a4028';
    ctx.beginPath();
    ctx.moveTo(x + 8, y + 21);
    ctx.lineTo(x + w - 8, y + 21);
    ctx.stroke();
  }
}

function drawStar(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

/* ------------------------------------------------------------------ sky */

function drawSky(ctx, state, tick) {
  const sky = skyFor(state.minute);
  const g = ctx.createLinearGradient(0, 0, 0, 380);
  g.addColorStop(0, sky.top);
  g.addColorStop(0.55, sky.mid);
  g.addColorStop(1, sky.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, 380);

  /* Sun or moon on its arc. */
  const dayFrac = ((state.minute - 360 + 1440) % 1440) / 1440;
  const sunX = 60 + dayFrac * 760;
  const sunY = 300 - Math.sin(dayFrac * Math.PI) * 210;
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sunX, Math.max(40, sunY), sky.night ? 26 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sky.night) {
    ctx.fillStyle = '#0a0e22';
    ctx.beginPath();
    ctx.arc(sunX - 12, Math.max(40, sunY) - 6, 22, 0, Math.PI * 2);
    ctx.fill();
    /* Stars. */
    const rnd = mulberry32(99);
    for (let i = 0; i < 90; i++) {
      const sx = rnd() * VIEW_W;
      const sy = rnd() * 300;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(tick * 0.02 + i));
      ctx.fillStyle = 'rgba(255,255,255,' + tw.toFixed(2) + ')';
      ctx.fillRect(sx, sy, 1.6, 1.6);
    }
  } else {
    /* Sun halo. */
    const hg = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 120);
    hg.addColorStop(0, 'rgba(255,220,120,0.55)');
    hg.addColorStop(1, 'rgba(255,220,120,0)');
    ctx.fillStyle = hg;
    ctx.fillRect(sunX - 120, sunY - 120, 240, 240);
  }

  /* Ash clouds drifting. */
  const rnd = mulberry32(7);
  ctx.fillStyle = sky.night ? 'rgba(40,40,60,0.55)' : 'rgba(120,90,70,0.4)';
  for (let i = 0; i < 8; i++) {
    const cx = ((rnd() * 900 + tick * (2 + i)) % 1000) - 60;
    const cy = 40 + rnd() * 180;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 70 + rnd() * 60, 14 + rnd() * 10, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  /* Distant volcano with a smoke plume. */
  ctx.fillStyle = sky.night ? '#0d0a14' : '#3a2430';
  ctx.beginPath();
  ctx.moveTo(560, 360);
  ctx.lineTo(660, 150);
  ctx.lineTo(700, 150);
  ctx.lineTo(800, 360);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a1e';
  ctx.beginPath();
  ctx.moveTo(660, 150);
  ctx.lineTo(700, 150);
  ctx.lineTo(688, 178);
  ctx.lineTo(672, 178);
  ctx.closePath();
  ctx.fill();
  /* Smoke plume. */
  for (let i = 0; i < 6; i++) {
    const px = 680 + Math.sin(tick * 0.01 + i * 1.3) * 14 - i * 8;
    const py = 140 - i * 22;
    ctx.fillStyle = 'rgba(90,80,80,' + (0.5 - i * 0.06) + ')';
    ctx.beginPath();
    ctx.arc(px, py, 12 + i * 5, 0, Math.PI * 2);
    ctx.fill();
  }
  /* Far ridge line. */
  ctx.fillStyle = sky.night ? '#120e1c' : '#4a2f28';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, 330 + Math.sin(x * 0.02 + 3) * 14);
  }
  ctx.lineTo(VIEW_W, 380);
  ctx.lineTo(0, 380);
  ctx.closePath();
  ctx.fill();
}

/* ---------------------------------------------------------------- ground */

function drawGround(ctx, world, cam, state, tick) {
  const sky = skyFor(state.minute);
  /* Ground base. */
  const g = ctx.createLinearGradient(0, 360, 0, VIEW_H);
  g.addColorStop(0, sky.night ? '#191411' : '#2b2019');
  g.addColorStop(1, sky.night ? '#0e0b09' : '#1a130e');
  ctx.fillStyle = g;
  ctx.fillRect(0, 360, VIEW_W, VIEW_H - 360);

  /* Zone washes on the ground, each labelled once where it is visible. */
  for (const z of ZONES) {
    const a = toScreen(cam, z.x, 700);
    const b = toScreen(cam, z.x + z.w, 700);
    if (b.x < 0 || a.x > VIEW_W) continue;
    ctx.fillStyle = z.tint;
    ctx.globalAlpha = 0.35;
    ctx.fillRect(Math.max(0, a.x), 360, Math.min(VIEW_W, b.x) - Math.max(0, a.x), VIEW_H - 360);
    ctx.globalAlpha = 1;
    const labelY = z.id === 'shore' ? 700 : 376;
    if (a.x >= 0 && a.x < VIEW_W - 140) {
      ctx.fillStyle = '#d8c9a8';
      ctx.font = 'italic 11px Georgia, serif';
      ctx.fillText(z.name.toUpperCase(), a.x + 6, labelY);
    }
  }

  /* Speckle texture. */
  for (const s of world.speckles) {
    const p = toScreen(cam, s.x, s.y);
    if (p.x < -4 || p.x > VIEW_W + 4 || p.y < 358) continue;
    ctx.fillStyle = s.color;
    ctx.fillRect(p.x, p.y, s.r, s.r);
  }

  /* Obsidian shards. */
  for (const sh of world.shards) {
    const p = toScreen(cam, sh.x, sh.y);
    if (p.x < 0 || p.x > VIEW_W) continue;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(sh.a);
    ctx.fillStyle = '#3a3f4a';
    ctx.fillRect(-sh.s / 2, -sh.s / 4, sh.s, sh.s / 2);
    ctx.fillStyle = '#6a7488';
    ctx.fillRect(-sh.s / 2, -sh.s / 4, sh.s, 1.5);
    ctx.restore();
  }

  /* Lava cracks, glowing. */
  for (const c of world.cracks) {
    ctx.save();
    ctx.strokeStyle = '#ff6a1e';
    ctx.lineWidth = c.w;
    ctx.shadowColor = '#ff5a00';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    for (let i = 0; i < c.pts.length; i++) {
      const p = toScreen(cam, c.pts[i].x, c.pts[i].y);
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  /* Tide pool on the shore. */
  const w = world.water;
  const wp = toScreen(cam, w.x + w.w / 2, w.y + w.h / 2);
  if (wp.x > -300 && wp.x < VIEW_W + 300) {
    ctx.fillStyle = sky.night ? '#0e2233' : '#1d4a5e';
    ctx.beginPath();
    ctx.ellipse(wp.x, wp.y, (w.w / 2) * SCALE, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(180,230,255,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(wp.x, wp.y, (w.w / 2 - 30 - i * 40) * SCALE, 34 - i * 9, 0, 0.3 + tick * 0.001 * (i + 1), 2.4 + tick * 0.001 * (i + 1));
      ctx.stroke();
    }
    ctx.fillStyle = '#cfe8ff';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('Tide Pool — clean water', wp.x - 70, wp.y - 52);
  }
}

/* --------------------------------------------------------------- entities */

function drawTree(ctx, cam, t, tick) {
  const p = toScreen(cam, t.x, t.y);
  if (p.x < -60 || p.x > VIEW_W + 60) return;
  const h = t.h;
  ctx.strokeStyle = '#241407';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(p.x, p.y);
  ctx.lineTo(p.x + 3, p.y - h * 0.55);
  ctx.stroke();
  const flick = Math.sin(tick * 0.05 + t.x) * 0.08;
  const blobs = [
    { dx: 0, dy: -h * 0.72, r: h * 0.34, c: '#e8541a' },
    { dx: -h * 0.22, dy: -h * 0.6, r: h * 0.24, c: '#c73e10' },
    { dx: h * 0.22, dy: -h * 0.62, r: h * 0.26, c: '#f07020' },
    { dx: 0, dy: -h * 0.88, r: h * 0.2, c: '#ff8a2a' }
  ];
  for (const b of blobs) {
    ctx.fillStyle = b.c;
    ctx.globalAlpha = 0.92;
    ctx.beginPath();
    ctx.arc(p.x + b.dx, p.y + b.dy, b.r * (1 + flick), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath();
  ctx.arc(p.x - h * 0.08, p.y - h * 0.78, 2.5, 0, Math.PI * 2);
  ctx.arc(p.x + h * 0.12, p.y - h * 0.66, 2, 0, Math.PI * 2);
  ctx.fill();
  if (t.chopped) {
    ctx.fillStyle = '#ffb347';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText('CHOPPED', p.x - 26, p.y - h - 8);
  }
}

function drawRock(ctx, cam, r) {
  const p = toScreen(cam, r.x, r.y);
  if (p.x < -40 || p.x > VIEW_W + 40) return;
  ctx.fillStyle = '#4a4640';
  ctx.beginPath();
  ctx.moveTo(p.x - r.r, p.y);
  ctx.lineTo(p.x - r.r * 0.6, p.y - r.r * 0.9);
  ctx.lineTo(p.x + r.r * 0.5, p.y - r.r * 0.8);
  ctx.lineTo(p.x + r.r, p.y);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#6e6a62';
  ctx.beginPath();
  ctx.moveTo(p.x - r.r * 0.6, p.y - r.r * 0.9);
  ctx.lineTo(p.x + r.r * 0.5, p.y - r.r * 0.8);
  ctx.lineTo(p.x + r.r * 0.2, p.y - r.r * 0.4);
  ctx.lineTo(p.x - r.r * 0.3, p.y - r.r * 0.4);
  ctx.closePath();
  ctx.fill();
}

function drawBush(ctx, cam, b, tick) {
  const p = toScreen(cam, b.x, b.y);
  if (p.x < -40 || p.x > VIEW_W + 40) return;
  ctx.fillStyle = '#2c4a22';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 10, b.r, 0, Math.PI * 2);
  ctx.arc(p.x - b.r * 0.6, p.y - 4, b.r * 0.7, 0, Math.PI * 2);
  ctx.arc(p.x + b.r * 0.6, p.y - 4, b.r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < b.berries; i++) {
    const a = (i / Math.max(1, b.berries)) * Math.PI * 2 + tick * 0.001;
    ctx.fillStyle = '#e83a3a';
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * b.r * 0.55, p.y - 10 + Math.sin(a) * b.r * 0.45, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawFire(ctx, cam, fire, tick, night) {
  const p = toScreen(cam, fire.x, fire.y);
  if (p.x < -120 || p.x > VIEW_W + 120) return;
  /* Stone ring. */
  ctx.fillStyle = '#5a564e';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 8, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  /* Logs. */
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 16, p.y + 4);
  ctx.lineTo(p.x + 16, p.y - 4);
  ctx.moveTo(p.x + 16, p.y + 4);
  ctx.lineTo(p.x - 16, p.y - 4);
  ctx.stroke();
  if (fire.lit) {
    const fl = 1 + Math.sin(tick * 0.25) * 0.12 + Math.sin(tick * 0.11) * 0.08;
    ctx.fillStyle = '#ff7a1a';
    ctx.beginPath();
    ctx.moveTo(p.x - 14, p.y);
    ctx.quadraticCurveTo(p.x - 10, p.y - 44 * fl, p.x, p.y - 52 * fl);
    ctx.quadraticCurveTo(p.x + 10, p.y - 44 * fl, p.x + 14, p.y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.moveTo(p.x - 8, p.y);
    ctx.quadraticCurveTo(p.x - 5, p.y - 26 * fl, p.x, p.y - 32 * fl);
    ctx.quadraticCurveTo(p.x + 5, p.y - 26 * fl, p.x + 8, p.y);
    ctx.closePath();
    ctx.fill();
    /* Smoke. */
    for (let i = 0; i < 4; i++) {
      const sy = p.y - 56 - ((tick * 0.35 + i * 26) % 90);
      ctx.fillStyle = 'rgba(120,110,105,' + (0.4 - (p.y - 56 - sy) / 260) + ')';
      ctx.beginPath();
      ctx.arc(p.x + Math.sin(tick * 0.03 + i) * 8, sy, 7 + i * 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = 'rgba(10,8,6,0.8)';
  ctx.fillRect(p.x - 58, p.y + 14, 116, 16);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('Campfire — fuel ' + fire.fuel + '%', p.x - 52, p.y + 26);
}

function drawShelter(ctx, cam, sh) {
  const p = toScreen(cam, sh.x, sh.y);
  if (p.x < -120 || p.x > VIEW_W + 120) return;
  const h = 64 * sh.built + 8;
  ctx.strokeStyle = '#4a3018';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 34, p.y);
  ctx.lineTo(p.x, p.y - h);
  ctx.lineTo(p.x + 34, p.y);
  ctx.stroke();
  ctx.fillStyle = '#7a5a30';
  ctx.beginPath();
  ctx.moveTo(p.x - 30, p.y - 4);
  ctx.lineTo(p.x, p.y - h);
  ctx.lineTo(p.x + 30, p.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c1c0c';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(p.x - 30 + i * 15, p.y - 6);
    ctx.lineTo(p.x - 6 + i * 4, p.y - h + 6);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(10,8,6,0.8)';
  ctx.fillRect(p.x - 54, p.y + 6, 112, 16);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('Shelter — ' + Math.round(sh.built * 100) + '% built', p.x - 48, p.y + 18);
}

function drawSnares(ctx, cam, snares) {
  for (const s of snares) {
    const p = toScreen(cam, s.x, s.y);
    if (p.x < -40 || p.x > VIEW_W + 40) continue;
    ctx.strokeStyle = '#c9a86a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y - 4, 12, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(p.x, p.y - 4);
    ctx.lineTo(p.x + 14, p.y - 16);
    ctx.stroke();
    if (s.caught) {
      ctx.fillStyle = '#8a8078';
      ctx.beginPath();
      ctx.ellipse(p.x + 4, p.y - 10, 9, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(10,8,6,0.8)';
      ctx.fillRect(p.x - 30, p.y - 30, 62, 16);
      ctx.fillStyle = '#ffb347';
      ctx.font = 'bold 11px Georgia, serif';
      ctx.fillText('CAUGHT!', p.x - 26, p.y - 18);
    }
  }
}

function drawWolf(ctx, cam, w, tick) {
  const p = toScreen(cam, w.x, w.y);
  if (p.x < -60 || p.x > VIEW_W + 60) return;
  const bob = Math.sin(tick * 0.08 + w.x * 0.01) * 1.5;
  ctx.fillStyle = '#5a5a62';
  ctx.beginPath();
  ctx.ellipse(p.x, p.y - 14 + bob, 26, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(p.x + 24, p.y - 22 + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x + 18, p.y - 30 + bob);
  ctx.lineTo(p.x + 22, p.y - 38 + bob);
  ctx.lineTo(p.x + 26, p.y - 29 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(p.x + 26, p.y - 30 + bob);
  ctx.lineTo(p.x + 30, p.y - 38 + bob);
  ctx.lineTo(p.x + 32, p.y - 29 + bob);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a5a62';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(p.x - 24, p.y - 16 + bob);
  ctx.quadraticCurveTo(p.x - 36, p.y - 26 + bob, p.x - 30, p.y - 34 + bob);
  ctx.stroke();
  ctx.strokeStyle = '#3a3a42';
  ctx.lineWidth = 3;
  const legSwing = Math.sin(tick * 0.15 + w.x) * 3;
  for (const lx of [-16, -6, 8, 18]) {
    ctx.beginPath();
    ctx.moveTo(p.x + lx, p.y - 6);
    ctx.lineTo(p.x + lx + legSwing * (lx < 0 ? 1 : -1), p.y + 2);
    ctx.stroke();
  }
  /* Glowing eyes. */
  ctx.fillStyle = '#ff8a1e';
  ctx.beginPath();
  ctx.arc(p.x + 26, p.y - 24 + bob, 2, 0, Math.PI * 2);
  ctx.arc(p.x + 30, p.y - 24 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
}

/* A wolf's name + alert meter, drawn in the top pass so rocks never cover it. */
function drawWolfLabel(ctx, cam, w) {
  const p = toScreen(cam, w.x, w.y);
  if (p.x < -60 || p.x > VIEW_W + 60) return;
  const lx = clamp(p.x - 34, 4, VIEW_W - 76);
  ctx.fillStyle = 'rgba(10,8,6,0.85)';
  ctx.fillRect(lx, p.y + 8, 72, 26);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText(w.name + ' — ' + w.state, lx + 4, p.y + 18);
  bar(ctx, lx + 8, p.y + 24, 52, 6, w.alert / 100,
    w.alert > 70 ? '#ff3a1e' : '#ffb347', '#00000088', '', '');
}

function drawPlayer(ctx, cam, player, tick) {
  const p = toScreen(cam, player.x, player.y);
  const swing = player.chopping ? Math.sin(tick * 0.5) * 0.9 : 0;
  /* Legs. */
  ctx.strokeStyle = '#2c2620';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p.x - 3, p.y - 16);
  ctx.lineTo(p.x - 6, p.y);
  ctx.moveTo(p.x + 3, p.y - 16);
  ctx.lineTo(p.x + 7, p.y);
  ctx.stroke();
  /* Parka body. */
  ctx.fillStyle = '#e8541a';
  roundRect(ctx, p.x - 11, p.y - 40, 22, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.fillRect(p.x - 11, p.y - 22, 22, 3);
  /* Hooded head. */
  ctx.fillStyle = '#c73e10';
  ctx.beginPath();
  ctx.arc(p.x + (player.dir >= 0 ? 2 : -2), p.y - 46, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath();
  ctx.arc(p.x + (player.dir >= 0 ? 5 : -5), p.y - 46, 5, 0, Math.PI * 2);
  ctx.fill();
  /* Axe, swinging when chopping. */
  ctx.save();
  ctx.translate(p.x + (player.dir >= 0 ? 10 : -10), p.y - 30);
  ctx.rotate((player.dir >= 0 ? -0.7 : 0.7) + swing * (player.dir >= 0 ? 1 : -1));
  ctx.strokeStyle = '#6a4a22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -22);
  ctx.stroke();
  ctx.fillStyle = '#9aa2ad';
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(10, -20);
  ctx.lineTo(0, -15);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  /* Torch light in hand at night. */
  if (player.torch) {
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(p.x - 14, p.y - 34, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  /* Chop chips. */
  if (player.chopping) {
    ctx.fillStyle = '#d8a05a';
    for (let i = 0; i < 6; i++) {
      const a = (tick * 0.2 + i) % 6;
      ctx.fillRect(p.x + 18 + a * 3, p.y - 30 - a * 4, 3, 3);
    }
  }
  /* Name tag with a dark backing so it reads over trees and fire. */
  ctx.fillStyle = 'rgba(10,8,6,0.8)';
  ctx.fillRect(p.x - 30, p.y - 74, 62, 16);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.fillText('Kara — you', p.x - 26, p.y - 62);
}

/* ------------------------------------------------------------------ ash */

function drawAsh(ctx, motes, cam, tick, storm) {
  const n = storm > 0.3 ? motes.length : Math.floor(motes.length * 0.4);
  for (let i = 0; i < n; i++) {
    const m = motes[i];
    const drift = ((m.x + tick * m.v * 0.06 + m.drift * Math.sin(tick * 0.01 + i)) % WORLD_W + WORLD_W) % WORLD_W;
    const p = toScreen(cam, drift, m.y);
    if (p.x < 0 || p.x > VIEW_W) continue;
    const a = storm > 0.3 ? 0.85 : 0.4;
    ctx.fillStyle = storm > 0.3 ? 'rgba(255,200,140,' + a + ')' : 'rgba(200,190,180,' + a + ')';
    ctx.fillRect(p.x, p.y - 360 + ((m.y * 0.3 + tick * m.v * 0.05) % 360), m.s * (storm > 0.3 ? 1.8 : 1), m.s * (storm > 0.3 ? 1.8 : 1));
  }
  if (storm > 0.3) {
    /* Storm streaks. */
    ctx.strokeStyle = 'rgba(255,180,110,0.35)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 26; i++) {
      const x = (i * 97 + tick * 3) % (VIEW_W + 80) - 40;
      const y = (i * 53) % 360;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 26, y + 34);
      ctx.stroke();
    }
  }
}

/* -------------------------------------------------------------- lighting */

function drawLighting(ctx, state, cam, tick) {
  const sky = skyFor(state.minute);
  if (sky.night || state.storm > 0.3) {
    ctx.fillStyle = sky.night ? 'rgba(6,8,26,0.42)' : 'rgba(70,40,20,0.25)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    /* Campfire light pool. */
    const fp = toScreen(cam, state.world.fire.x, state.world.fire.y);
    const fg = ctx.createRadialGradient(fp.x, fp.y - 20, 10, fp.x, fp.y - 20, 260);
    fg.addColorStop(0, 'rgba(255,150,40,0.5)');
    fg.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = fg;
    ctx.fillRect(fp.x - 260, fp.y - 280, 520, 520);
    /* Torch pool around the player. */
    if (state.player.torch) {
      const pp = toScreen(cam, state.player.x, state.player.y);
      const tg = ctx.createRadialGradient(pp.x, pp.y - 20, 6, pp.x, pp.y - 20, 130);
      tg.addColorStop(0, 'rgba(255,200,90,0.45)');
      tg.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = tg;
      ctx.fillRect(pp.x - 130, pp.y - 150, 260, 260);
    }
    /* Vignette. */
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 220, VIEW_W / 2, VIEW_H / 2, 620);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  if (state.storm > 0.3) {
    ctx.fillStyle = 'rgba(160,90,40,0.12)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

/* ----------------------------------------------------------- annotations */

function drawAnnotations(ctx, annotations, cam) {
  for (const a of annotations) {
    const p = toScreen(cam, a.x, a.y);
    if (p.x < -20 || p.x > VIEW_W + 20) continue;
    const bx = clamp(p.x + a.dx, 8, VIEW_W - 190);
    const by = clamp(p.y + a.dy, 8, VIEW_H - 30);
    ctx.strokeStyle = '#ffd23e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(bx + 8, by + 10);
    ctx.stroke();
    ctx.fillStyle = '#ff5a1e';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(10,8,6,0.88)';
    const w = 178;
    roundRect(ctx, bx, by, w, 20, 4);
    ctx.fill();
    ctx.strokeStyle = '#ffd23e';
    ctx.stroke();
    ctx.fillStyle = '#ffe9b0';
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillText(a.text, bx + 7, by + 14);
  }
}

/* ------------------------------------------------------------------- HUD */

function drawMinimap(ctx, state, x, y, w, h) {
  panel(ctx, x, y, w, h, 'PETA — BLACKSAND ISLE');
  const mx = x + 10;
  const my = y + 28;
  const mw = w - 20;
  const mh = h - 36;
  const sx = mw / WORLD_W;
  const sy = mh / WORLD_H;
  ctx.fillStyle = '#14100c';
  ctx.fillRect(mx, my, mw, mh);
  for (const z of ZONES) {
    ctx.fillStyle = z.tint;
    ctx.fillRect(mx + z.x * sx, my + z.y * sy, z.w * sx, z.h * sy);
    ctx.fillStyle = '#d8c9a8';
    ctx.font = '9px Georgia, serif';
    ctx.fillText(z.name, mx + z.x * sx + 3, my + z.y * sy + 10);
  }
  const wp = state.world.water;
  ctx.fillStyle = '#1d4a5e';
  ctx.beginPath();
  ctx.ellipse(mx + (wp.x + wp.w / 2) * sx, my + (wp.y + wp.h / 2) * sy, (wp.w / 2) * sx, (wp.h / 2) * sy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(mx + state.world.fire.x * sx, my + state.world.fire.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c8a3a';
  for (const t of state.world.trees) ctx.fillRect(mx + t.x * sx - 1, my + t.y * sy - 1, 2, 2);
  for (const w of state.world.wolves) {
    ctx.fillStyle = '#ff3a1e';
    ctx.beginPath();
    ctx.arc(mx + w.x * sx, my + w.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(mx + state.player.x * sx, my + state.player.y * sy - 6);
  ctx.lineTo(mx + state.player.x * sx - 5, my + state.player.y * sy + 4);
  ctx.lineTo(mx + state.player.x * sx + 5, my + state.player.y * sy + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a4028';
  ctx.strokeRect(mx + 0.5, my + 0.5, mw, mh);
}

function drawHUD(ctx, state, tick) {
  ctx.fillStyle = '#171009';
  ctx.fillRect(HUD_X, 0, HUD_W, VIEW_H);
  ctx.fillStyle = '#241a12';
  ctx.fillRect(HUD_X, 0, 4, VIEW_H);
  let y = 0;

  /* Header. */
  ctx.fillStyle = '#e8541a';
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillText('ASHEN TIDE', HUD_X + 16, y + 30);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('7 hari · 12 resep · 3 bioma', HUD_X + 16, y + 48);
  const sky = skyFor(state.minute);
  const hh = Math.floor(state.minute / 60);
  const mm = state.minute % 60;
  const timeText = 'HARI ' + state.day + ' / 7 — ' + String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText(timeText, HUD_X + 16, y + 68);
  /* Day-night arc. */
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(HUD_X + 340, y + 34, 24, Math.PI, 0);
  ctx.stroke();
  const dayFrac = ((state.minute - 360 + 1440) % 1440) / 1440;
  const ax = HUD_X + 340 + Math.cos(Math.PI + dayFrac * Math.PI) * 24;
  const ay = y + 34 - Math.sin(dayFrac * Math.PI) * 24;
  ctx.fillStyle = sky.night ? '#e8ecff' : '#ffd94a';
  ctx.beginPath();
  ctx.arc(ax, ay, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '11px Georgia, serif';
  ctx.fillText(sky.phase, HUD_X + 322, y + 68);
  y = 78;

  /* Objective. */
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 44, 'TUJUAN — ' + state.objective.title);
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px Georgia, serif';
  ctx.fillText(state.objective.text, HUD_X + 20, y + 34);
  y += 50;

  /* Vitals. */
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 70, 'KONDISI');
  bar(ctx, HUD_X + 20, y + 26, HUD_W - 40, 12, state.health / 100, '#d83a2a', '#3a1410', 'HEALTH', state.health + ' HP');
  bar(ctx, HUD_X + 20, y + 42, HUD_W - 40, 12, state.hunger / 100, '#e8862a', '#3a2410', 'HUNGER', state.hunger + '%');
  bar(ctx, HUD_X + 20, y + 58, HUD_W - 40, 12, state.warmth / 100, '#3a8ad8', '#10243a', 'WARMTH', state.warmth + '%');
  y += 70;

  /* Danger system. */
  const maxAlert = Math.max.apply(null, state.world.wolves.map(function (w) { return w.alert; }));
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 72, 'BAHAYA — SISTEM ANCAMAN');
  bar(ctx, HUD_X + 20, y + 26, HUD_W - 40, 13, maxAlert / 100,
    maxAlert > 70 ? '#ff3a1e' : '#ffb347', '#3a1410', 'WOLF ALERT', maxAlert + '%');
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Hunger drain −2/mnt · Cold −1/mnt at night', HUD_X + 20, y + 52);
  ctx.fillText('Ash-storm: visibility ' + Math.round((1 - state.storm) * 100) + '% · 3 threats live', HUD_X + 20, y + 66);
  y += 72;

  /* Inventory + tools. */
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 104, 'INVENTORY & TOOLS');
  const inv = [
    { name: 'Emberwood', n: state.inventory.wood, c: '#8a5a2a' },
    { name: 'Stone', n: state.inventory.stone, c: '#8a8a8a' },
    { name: 'Berries', n: state.inventory.berries, c: '#e83a3a' },
    { name: 'Flint', n: state.inventory.flint, c: '#3a3a3a' },
    { name: 'Fiber', n: state.inventory.fiber, c: '#6a8a3a' },
    { name: 'Cooked fish', n: state.inventory.fish, c: '#d8a05a' }
  ];
  for (let i = 0; i < inv.length; i++) {
    const cx = HUD_X + 20 + (i % 3) * 120;
    const cy = y + 28 + Math.floor(i / 3) * 30;
    ctx.fillStyle = '#2c2118';
    ctx.fillRect(cx, cy, 112, 24);
    ctx.strokeStyle = '#5a4028';
    ctx.strokeRect(cx + 0.5, cy + 0.5, 112, 24);
    ctx.fillStyle = inv[i].c;
    ctx.fillRect(cx + 5, cy + 6, 12, 12);
    ctx.fillStyle = '#fff';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(inv[i].name, cx + 22, cy + 16);
    ctx.textAlign = 'right';
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('×' + inv[i].n, cx + 106, cy + 16);
    ctx.textAlign = 'left';
  }
  const tools = [
    { name: 'Axe', n: state.tools.axe },
    { name: 'Torch', n: state.tools.torch },
    { name: 'Snare', n: state.tools.snare },
    { name: 'Bandage', n: state.tools.bandage },
    { name: 'Arrows', n: state.tools.arrows }
  ];
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Tools: ' + tools.map(function (t) { return t.name + ' ×' + t.n; }).join('  ·  '), HUD_X + 20, y + 94);
  y += 104;

  /* Minimap. */
  drawMinimap(ctx, state, HUD_X + 12, y, HUD_W - 24, 124);
  y += 124;

  /* Legend: everything named. */
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 68, 'LEGEND — SEMUA BERNAMA');
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('Wolves: Ashfang · Cinder · Smoketail', HUD_X + 20, y + 32);
  ctx.fillText('Trees: Old Ember · Ashmother · Cinderwood', HUD_X + 20, y + 46);
  ctx.fillText('Snares A/B/C · Zones: Grove · Shore · Ridge', HUD_X + 20, y + 60);
  y += 68;

  /* Campaign: 7 expeditions. */
  panel(ctx, HUD_X + 12, y, HUD_W - 24, 110, 'EKSPEDISI — 7 HARI');
  for (let i = 0; i < EXPEDITIONS.length; i++) {
    const e = EXPEDITIONS[i];
    const ey = y + 30 + i * 11;
    if (e.medal === 'done') drawStar(ctx, HUD_X + 26, ey - 3, 5, '#ffd23e');
    else if (e.medal === 'active') drawStar(ctx, HUD_X + 26, ey - 3, 5, '#ff8a2a');
    else {
      ctx.fillStyle = '#5a4028';
      ctx.font = 'bold 10px Georgia, serif';
      ctx.fillText('·', HUD_X + 24, ey);
    }
    ctx.fillStyle = e.medal === 'locked' ? '#8a7a68' : '#ffe9b0';
    ctx.font = (e.medal === 'active' ? 'bold ' : '') + '11px Georgia, serif';
    ctx.fillText('H' + e.day + ' ' + e.name + ' — ' + e.goal, HUD_X + 36, ey);
  }
  y += 110;

  /* Footer: controls + log. */
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '11px Georgia, serif';
  ctx.fillText('WASD gerak · E kumpul · Q craft · F makan · Spasi serang', HUD_X + 16, y + 12);
  ctx.fillStyle = '#ffb347';
  ctx.font = 'italic 11px Georgia, serif';
  const log = state.log[state.log.length - 1] || '';
  ctx.fillText(log, HUD_X + 16, y + 28);
}

/* ------------------------------------------------------------ craft panel */

function drawCraftPanel(ctx, state) {
  const px = 60;
  const py = 120;
  const pw = 560;
  const ph = 300;
  ctx.fillStyle = 'rgba(10,8,6,0.88)';
  roundRect(ctx, px, py, pw, ph, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffb347';
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('CRAFTING — 12 resep, 5 di tangan', px + 18, py + 34);
  ctx.fillStyle = '#d8c9a8';
  ctx.font = '12px Georgia, serif';
  ctx.fillText('Tekan 1–5 untuk membuat · Q untuk tutup', px + 18, py + 54);
  let ry = py + 72;
  for (const r of RECIPES) {
    const costText = Object.keys(r.cost).map(function (k) {
      return r.cost[k] + ' ' + k;
    }).join(' + ');
    const afford = Object.keys(r.cost).every(function (k) {
      return (state.inventory[k] || 0) >= r.cost[k];
    });
    ctx.fillStyle = afford ? '#2c2118' : '#241a14';
    ctx.fillRect(px + 14, ry, pw - 28, 36);
    ctx.strokeStyle = afford ? '#ffb347' : '#5a4028';
    ctx.strokeRect(px + 14.5, ry + 0.5, pw - 28, 36);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px Georgia, serif';
    ctx.fillText('[' + r.key + '] ' + r.name, px + 26, ry + 22);
    ctx.fillStyle = afford ? '#8aff8a' : '#ff8a7a';
    ctx.font = '12px Georgia, serif';
    ctx.fillText(costText, px + 200, ry + 22);
    ctx.fillStyle = '#d8c9a8';
    ctx.fillText(r.gives, px + 380, ry + 22);
    ry += 42;
  }
  ctx.fillStyle = '#ffb347';
  ctx.font = 'italic 12px Georgia, serif';
  ctx.fillText('Gathered pile: wood ×6 · stone ×4 · berries ×3 — labelled, ready to craft.', px + 18, py + ph - 14);
}

/* ------------------------------------------------------------ results strip */

function drawResultsStrip(ctx, state) {
  const px = 40;
  const py = VIEW_H - 104;
  const pw = VIEW_W - 80;
  ctx.fillStyle = 'rgba(10,8,6,0.9)';
  roundRect(ctx, px, py, pw, 88, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 16px Georgia, serif';
  ctx.fillText('DAY 7 — THE LAST DAWN · Survival rating', px + 16, py + 24);
  const ratings = ['H1 Landfall ★', 'H2 First Fire ★', 'H3 The Chop ★', 'H4 Wolf Night ★', 'H5 Shelter ★', 'H6 Ash Storm ★'];
  ctx.fillStyle = '#ffe9b0';
  ctx.font = '12px Georgia, serif';
  for (let i = 0; i < ratings.length; i++) {
    ctx.fillText(ratings[i], px + 16 + (i % 3) * 250, py + 44 + Math.floor(i / 3) * 16);
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText('6/6 medals · 7 days survived', px + 16, py + 78);
}

/* ------------------------------------------------------------------ main */

function renderGame(ctx, state, tick) {
  const cam = state.cam;
  ctx.clearRect(0, 0, 1280, VIEW_H);
  drawSky(ctx, state, tick);
  drawGround(ctx, state.world, cam, state, tick);
  /* Depth-sorted entities: trees, rocks, bushes, structures, wolves, player. */
  const draws = [];
  for (const t of state.world.trees) draws.push({ y: t.y, fn: function () { drawTree(ctx, cam, t, tick); } });
  for (const r of state.world.rocks) draws.push({ y: r.y, fn: function () { drawRock(ctx, cam, r); } });
  for (const b of state.world.bushes) draws.push({ y: b.y, fn: function () { drawBush(ctx, cam, b, tick); } });
  draws.push({ y: state.world.fire.y, fn: function () { drawFire(ctx, cam, state.world.fire, tick, skyFor(state.minute).night); } });
  draws.push({ y: state.world.shelter.y, fn: function () { drawShelter(ctx, cam, state.world.shelter); } });
  draws.push({ y: state.world.rack.y, fn: function () { drawSnares(ctx, cam, state.world.snares); } });
  for (const w of state.world.wolves) draws.push({ y: w.y, fn: function () { drawWolf(ctx, cam, w, tick); } });
  draws.push({ y: state.player.y, fn: function () { drawPlayer(ctx, cam, state.player, tick); } });
  draws.sort(function (a, b) { return a.y - b.y; });
  for (const d of draws) d.fn();
  drawAsh(ctx, state.ash, cam, tick, state.storm);
  drawLighting(ctx, state, cam, tick);
  drawAnnotations(ctx, state.annotations, cam);
  for (const w of state.world.wolves) drawWolfLabel(ctx, cam, w);
  if (state.craftOpen) drawCraftPanel(ctx, state);
  if (state.showResults) drawResultsStrip(ctx, state);
  drawHUD(ctx, state, tick);
}
