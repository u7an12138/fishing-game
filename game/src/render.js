// Lantern Cove — all of the painting. A canvas scene that turns through dawn,
// day, dusk and night, with weather, a lantern-lit dock, hand-drawn fish and
// panels for the catch log, the shop and the end of the day. No images: every
// pixel is drawn from code, so the game plays offline from its own files.

import { DAY_END, DAY_START, H, LINE_NAMES, RARITY_COLOR, RARITY_LABEL, ROD_NAMES, SHOP, SPECIES, W, WATER_Y, WEATHERS, clockLabel } from './data.js';
import { GOAL_CATCHES, GOAL_VALUE, basketValue, discovered, phase } from './game.js';
import { isMuted } from './audio.js';

// ---------- colour helpers ----------
function hexRgb(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
function mix(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
// Sky/water keyframes across the day: [minute, skyTop, skyLow, waterTop, waterDeep, hill]
const KEYS = [
  [360, '#2c3e63', '#e8907c', '#3d6a86', '#16324a', '#33455e'],
  [480, '#5f9fd6', '#f6d9a8', '#4d93ad', '#1d4c66', '#4a6b74'],
  [720, '#4aa3df', '#cfeef5', '#3f9db8', '#175a78', '#527d72'],
  [1020, '#5b8fc4', '#f2d5a0', '#47849c', '#1c4e66', '#4c6a68'],
  [1140, '#3c4470', '#f08a5d', '#3a5f7d', '#142f47', '#37455c'],
  [1230, '#141d38', '#3d4a75', '#24455e', '#0b2236', '#232f45'],
  [1320, '#0d1528', '#2c3a5e', '#1d3a52', '#081a2c', '#1b273d'],
];
function palette(minutes) {
  let i = 0;
  while (i < KEYS.length - 2 && minutes > KEYS[i + 1][0]) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const t = Math.min(1, Math.max(0, (minutes - a[0]) / (b[0] - a[0])));
  return { skyTop: mix(a[1], b[1], t), skyLow: mix(a[2], b[2], t), waterTop: mix(a[3], b[3], t), waterDeep: mix(a[4], b[4], t), hill: mix(a[5], b[5], t) };
}
const nightAmount = (m) => Math.min(1, Math.max(0, (m - 1140) / 110)) + Math.min(1, Math.max(0, (430 - m) / 70)) * 0.7;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function panel(ctx, x, y, w, h, alpha = 0.86) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(ctx, x, y, w, h, 16);
  ctx.fillStyle = `rgba(13,26,40,${alpha})`; ctx.fill();
  ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,214,150,0.45)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.restore();
}
function text(ctx, str, x, y, { size = 16, color = '#fff', align = 'left', weight = 600, font = 'system-ui, sans-serif', alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

// ---------- the fish themselves ----------
export function drawFish(ctx, sp, x, y, len, dir = 1, t = 0, alpha = 1, silhouette = false) {
  const hgt = len * (sp.id === 'eel' ? 0.16 : sp.id === 'turtle' ? 0.52 : 0.34);
  const wag = Math.sin(t * 7 + x * 0.01) * len * 0.05;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y); ctx.scale(dir, 1);
  const body = silhouette ? '#22384a' : sp.body;
  const belly = silhouette ? '#22384a' : sp.belly;
  const fin = silhouette ? '#1b2d3d' : sp.fin;

  if (sp.id === 'turtle') {
    ctx.fillStyle = fin;
    for (const [fx, fy] of [[-len * 0.32, hgt * 0.42], [len * 0.3, hgt * 0.45]]) {
      ctx.beginPath(); ctx.ellipse(fx, fy, len * 0.14, hgt * 0.16, 0.6, 0, 6.29); ctx.fill();
    }
    ctx.beginPath(); ctx.ellipse(len * 0.52, -hgt * 0.05, len * 0.13, hgt * 0.2, 0, 0, 6.29); ctx.fillStyle = body; ctx.fill();
    ctx.beginPath(); ctx.ellipse(0, 0, len * 0.48, hgt * 0.55, 0, 0, 6.29);
    const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
    g.addColorStop(0, body); g.addColorStop(1, belly); ctx.fillStyle = g; ctx.fill();
    if (!silhouette) {
      ctx.strokeStyle = 'rgba(30,45,30,0.55)'; ctx.lineWidth = Math.max(1.5, len * 0.012);
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * len * 0.17, -hgt * 0.05, len * 0.09, hgt * 0.3, 0, 0, 6.29); ctx.stroke(); }
      ctx.fillStyle = '#5f7a4a';
      for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-len * 0.3 + i * len * 0.1, -hgt * 0.42 - Math.sin(i * 2.2) * 3, len * 0.045, 0, 6.29); ctx.fill(); }
      ctx.fillStyle = '#12202c'; ctx.beginPath(); ctx.arc(len * 0.56, -hgt * 0.12, Math.max(1.6, len * 0.02), 0, 6.29); ctx.fill();
    }
    ctx.restore(); return;
  }

  // tail
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.75 + wag, -len * 0.66, -hgt * 0.8 + wag);
  ctx.quadraticCurveTo(-len * 0.54, 0, -len * 0.66, hgt * 0.8 + wag);
  ctx.quadraticCurveTo(-len * 0.58, hgt * 0.4, -len * 0.38, 0);
  ctx.fill();
  // dorsal fin
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 0.78, len * 0.24, -hgt * 0.4);
  ctx.quadraticCurveTo(0, -hgt * 0.3, -len * 0.18, -hgt * 0.42);
  ctx.fill();
  // body
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.62, len * 0.28, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.12, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.14, len * 0.26, hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.6, -len * 0.42, 0);
  const g = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  g.addColorStop(0, body); g.addColorStop(0.62, body); g.addColorStop(1, belly);
  ctx.fillStyle = g; ctx.fill();
  ctx.save(); ctx.clip();
  if (!silhouette) {
    if (sp.pattern === 'stripe') {
      ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.75;
      ctx.fillRect(-len * 0.45, -hgt * 0.1, len, hgt * 0.2);
    } else if (sp.pattern === 'bands') {
      ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.19, -hgt * 0.6, len * 0.075, hgt * 1.2);
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.6;
      for (let i = 0; i < 26; i++) {
        const px = -len * 0.38 + ((i * 37) % 80) / 80 * len * 0.8;
        const py = -hgt * 0.4 + ((i * 53) % 70) / 70 * hgt * 0.75;
        ctx.beginPath(); ctx.arc(px, py, Math.max(1.4, len * 0.016), 0, 6.29); ctx.fill();
      }
    } else if (sp.pattern === 'scales') {
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = Math.max(1, len * 0.008);
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) {
        ctx.beginPath(); ctx.arc(-len * 0.34 + c * len * 0.12 + (r % 2) * len * 0.06, -hgt * 0.3 + r * hgt * 0.2, len * 0.065, 0.15, Math.PI - 0.15); ctx.stroke();
      }
    } else if (sp.pattern === 'patches') {
      ctx.fillStyle = sp.fin; ctx.globalAlpha = alpha * 0.9;
      for (const [px, py, pr] of [[-0.22, -0.18, 0.16], [0.05, 0.12, 0.2], [0.3, -0.22, 0.13], [-0.02, -0.34, 0.11]]) {
        ctx.beginPath(); ctx.ellipse(px * len, py * hgt * 1.6, pr * len, pr * hgt * 1.15, 0.4, 0, 6.29); ctx.fill();
      }
    }
    ctx.globalAlpha = alpha;
    // gill curve
    ctx.strokeStyle = 'rgba(20,35,45,0.35)'; ctx.lineWidth = Math.max(1.2, len * 0.01);
    ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1); ctx.stroke();
  }
  ctx.restore();
  // pectoral fin
  ctx.fillStyle = fin; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(len * 0.12, hgt * 0.18);
  ctx.quadraticCurveTo(-len * 0.05, hgt * 0.62 + wag * 0.4, len * 0.02, hgt * 0.66);
  ctx.quadraticCurveTo(len * 0.16, hgt * 0.42, len * 0.12, hgt * 0.18);
  ctx.fill(); ctx.globalAlpha = alpha;
  if (sp.id === 'catfish' && !silhouette) {
    ctx.strokeStyle = belly; ctx.lineWidth = Math.max(1.2, len * 0.008);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(len * 0.5, s * hgt * 0.08);
      ctx.quadraticCurveTo(len * 0.72, s * hgt * 0.3, len * 0.84, s * hgt * 0.12); ctx.stroke();
    }
  }
  if (!silhouette) {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, Math.max(2, len * 0.032), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#12202c'; ctx.beginPath(); ctx.arc(len * 0.395, -hgt * 0.14, Math.max(1.2, len * 0.019), 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(20,35,45,0.5)'; ctx.lineWidth = Math.max(1, len * 0.008);
    ctx.beginPath(); ctx.arc(len * 0.5, hgt * 0.06, len * 0.035, 0.4, 2.2); ctx.stroke();
  }
  ctx.restore();
}

// ---------- scene ----------
function drawSky(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop); g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, WATER_Y + 2);
  const night = nightAmount(state.minutes);
  if (night > 0.03) {
    for (let i = 0; i < 110; i++) {
      const x = (i * 173) % W, y = (i * 97) % 330;
      ctx.globalAlpha = night * (0.35 + 0.65 * Math.abs(Math.sin(state.time * 0.7 + i)));
      ctx.fillStyle = '#eaf2ff'; ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }
  // sun / moon travelling their arcs
  const dayT = (state.minutes - DAY_START) / (DAY_END - DAY_START);
  if (state.minutes < 19.6 * 60) {
    const sx = 130 + dayT * 1020, sy = 400 - Math.sin(Math.min(1, dayT * 1.12) * Math.PI) * 300;
    const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, 130);
    glow.addColorStop(0, 'rgba(255,224,150,0.85)'); glow.addColorStop(1, 'rgba(255,224,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(sx - 140, sy - 140, 280, 280);
    ctx.fillStyle = state.minutes > 17.5 * 60 || state.minutes < 8 * 60 ? '#ffb066' : '#ffe9a8';
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 6.29); ctx.fill();
  }
  if (night > 0.05) {
    const mx = 1050, my = 108;
    const glow = ctx.createRadialGradient(mx, my, 10, mx, my, 110);
    glow.addColorStop(0, `rgba(220,232,255,${0.5 * night})`); glow.addColorStop(1, 'rgba(220,232,255,0)');
    ctx.fillStyle = glow; ctx.fillRect(mx - 120, my - 120, 240, 240);
    ctx.fillStyle = '#eef3ff'; ctx.beginPath(); ctx.arc(mx, my, 27, 0, 6.29); ctx.fill();
    ctx.fillStyle = pal.skyTop; ctx.beginPath(); ctx.arc(mx - 13, my - 7, 23, 0, 6.29); ctx.fill();
  }
  // clouds
  ctx.fillStyle = state.weather === 'rain' ? 'rgba(70,84,104,0.85)' : 'rgba(255,255,255,0.82)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + state.time * (state.weather === 'breeze' ? 16 : 6)) % 1500) - 120;
    const cy = 56 + (i % 3) * 52 + Math.sin(i * 2.4) * 10;
    const s = 0.75 + (i % 3) * 0.28;
    ctx.globalAlpha = 0.88;
    ctx.beginPath();
    ctx.ellipse(cx, cy + 8 * s, 66 * s, 17 * s, 0, 0, 6.29);
    ctx.arc(cx - 34 * s, cy + 4 * s, 24 * s, 0, 6.29);
    ctx.arc(cx - 4 * s, cy - 8 * s, 31 * s, 0, 6.29);
    ctx.arc(cx + 32 * s, cy + 2 * s, 25 * s, 0, 6.29);
    ctx.fill(); ctx.globalAlpha = 1;
  }
  // birds
  ctx.strokeStyle = 'rgba(25,40,55,0.75)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (const b of state.birds) {
    const f = Math.sin(b.flap) * 6;
    ctx.beginPath();
    ctx.moveTo(b.x - 11, b.y + f); ctx.quadraticCurveTo(b.x - 4, b.y - 4, b.x, b.y);
    ctx.quadraticCurveTo(b.x + 4, b.y - 4, b.x + 11, b.y + f);
    ctx.stroke();
  }
  // far hills + pines
  ctx.fillStyle = pal.hill;
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, 300, 520, 392); ctx.quadraticCurveTo(760, 318, 1010, 398);
  ctx.quadraticCurveTo(1160, 352, W, 404); ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.55; ctx.fillStyle = '#1d3448';
  ctx.beginPath(); ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(420, 356, 820, 416); ctx.quadraticCurveTo(1080, 380, W, 424);
  ctx.lineTo(W, WATER_Y); ctx.closePath(); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = 'rgba(18,38,44,0.9)';
  for (let i = 0; i < 26; i++) {
    const x = 30 + i * 50 + ((i * 37) % 23);
    const base = 424 - Math.sin(i * 0.7) * 12 - (x > 900 ? 8 : 0);
    const hgt = 34 + ((i * 53) % 30);
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 11, base); ctx.lineTo(x + 11, base); ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 2, base - 4, 4, 8);
  }
  // the little cove hut on the far shore, window lit at dusk
  ctx.fillStyle = '#5a4232'; ctx.fillRect(1108, 384, 74, 44);
  ctx.fillStyle = '#3d2c22';
  ctx.beginPath(); ctx.moveTo(1098, 386); ctx.lineTo(1145, 358); ctx.lineTo(1192, 386); ctx.closePath(); ctx.fill();
  ctx.fillStyle = nightAmount(state.minutes) > 0.15 || phase(state) === 'dusk' ? '#ffd98a' : '#9fc6d8';
  ctx.fillRect(1122, 398, 16, 18); ctx.fillRect(1152, 398, 16, 18);
}

function drawWater(ctx, state, pal) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.waterTop); g.addColorStop(0.25, mix(pal.waterTop.startsWith('#') ? pal.waterTop : '#3f9db8', '#1d5a78', 0.4)); g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g; ctx.fillRect(0, WATER_Y, W, H - WATER_Y);
  // sun/moon road on the water
  const dayT = (state.minutes - DAY_START) / (DAY_END - DAY_START);
  const roadX = state.minutes > 19.6 * 60 ? 1050 : 130 + dayT * 1020;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 42; i++) {
    const y = WATER_Y + 8 + i * 6.4;
    const wob = Math.sin(state.time * 1.6 + i * 1.7) * (8 + i * 0.7);
    const wdt = 26 + i * 2.6 + Math.sin(i * 3.1 + state.time * 2) * 12;
    ctx.globalAlpha = 0.16 * (1 - i / 46);
    ctx.fillStyle = state.minutes > 17.5 * 60 ? '#ffb066' : '#fff3c4';
    ctx.fillRect(roadX + wob - wdt / 2, y, wdt, 2.6);
  }
  ctx.restore();
  // surface shimmer
  ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const x = (i * 197 + Math.sin(state.time * 0.8 + i) * 22 + 1280) % 1280;
    const y = WATER_Y + 10 + (i * 61) % 230;
    ctx.globalAlpha = 0.1 + 0.16 * Math.abs(Math.sin(state.time + i * 1.3));
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 26 + (i % 4) * 12, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // underwater: weed, rocks, ambient fish shadows
  ctx.strokeStyle = 'rgba(46,110,84,0.65)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const x = 380 + i * 56 + ((i * 41) % 30);
    const sway = Math.sin(state.time * 1.1 + i * 1.4) * 9;
    ctx.beginPath(); ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway, H - 52, x + sway * 1.7, H - 92 - (i % 4) * 18); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(24,44,58,0.8)';
  for (const [x, y, r] of [[470, 706, 44], [760, 714, 58], [1080, 708, 50], [930, 718, 36]]) {
    ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.42, 0, 0, 6.29); ctx.fill();
  }
  for (const s of state.shadows) {
    const sp = SPECIES[1];
    ctx.save();
    ctx.translate(s.x, s.y + Math.sin(s.wob) * 5);
    drawFish(ctx, { ...sp, body: s.hue, belly: s.hue, fin: s.hue, pattern: 'plain' }, 0, 0, 54 * s.size, s.dir, state.time, 0.4);
    ctx.restore();
  }
  // ripples
  for (const r of state.ripples) {
    ctx.globalAlpha = Math.max(0, r.life) * 0.55;
    ctx.strokeStyle = '#eaf7ff'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 6.29); ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawDockAndAngler(ctx, state) {
  const night = nightAmount(state.minutes);
  const lanternGlow = Math.max(night, phase(state) === 'dusk' ? 0.75 : phase(state) === 'dawn' ? 0.4 : 0.12);
  // posts + deck
  ctx.fillStyle = '#4a3423';
  for (const x of [36, 150, 262, 344]) ctx.fillRect(x, 420, 17, 120);
  ctx.fillStyle = 'rgba(20,40,55,0.35)';
  for (const x of [36, 150, 262, 344]) ctx.fillRect(x, WATER_Y, 17, 100);
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = i % 2 ? '#7a5636' : '#86603c';
    ctx.fillRect(-6, 408 + i * 0, 386, 15);
    break;
  }
  ctx.fillStyle = '#6d4c2e'; ctx.fillRect(-6, 423, 386, 7);
  ctx.strokeStyle = 'rgba(50,32,18,0.55)'; ctx.lineWidth = 1.4;
  for (let x = 24; x < 380; x += 44) { ctx.beginPath(); ctx.moveTo(x, 408); ctx.lineTo(x, 423); ctx.stroke(); }
  // crates, basket, bucket
  ctx.fillStyle = '#8a6a42'; ctx.fillRect(58, 372, 52, 38);
  ctx.strokeStyle = '#5f4527'; ctx.strokeRect(58, 372, 52, 38);
  ctx.beginPath(); ctx.moveTo(58, 372); ctx.lineTo(110, 410); ctx.moveTo(110, 372); ctx.lineTo(58, 410); ctx.stroke();
  ctx.fillStyle = '#a9805a';
  ctx.beginPath(); ctx.moveTo(150, 384); ctx.lineTo(206, 384); ctx.lineTo(196, 410); ctx.lineTo(160, 410); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d4c2e'; ctx.beginPath(); ctx.arc(178, 384, 27, Math.PI, 0); ctx.stroke();
  if (state.basket.length) {
    const sp = state.basket[state.basket.length - 1].species;
    drawFish(ctx, sp, 178, 380, 56, 1, state.time * 0.4);
    text(ctx, `×${state.basket.length}`, 214, 392, { size: 15, color: '#ffe9b8' });
  }
  // lantern posts
  for (const x of [96, 356]) {
    ctx.fillStyle = '#3d2c1e'; ctx.fillRect(x - 3, 300, 6, 110);
    const glow = ctx.createRadialGradient(x, 292, 4, x, 292, 92);
    glow.addColorStop(0, `rgba(255,196,100,${0.75 * lanternGlow})`); glow.addColorStop(1, 'rgba(255,196,100,0)');
    ctx.fillStyle = glow; ctx.fillRect(x - 96, 196, 192, 192);
    ctx.fillStyle = '#2c2118'; rr(ctx, x - 11, 276, 22, 30, 5); ctx.fill();
    ctx.fillStyle = `rgba(255,214,140,${0.35 + 0.65 * lanternGlow})`; rr(ctx, x - 7, 280, 14, 22, 4); ctx.fill();
    ctx.fillStyle = '#2c2118';
    ctx.beginPath(); ctx.moveTo(x - 14, 278); ctx.lineTo(x, 264); ctx.lineTo(x + 14, 278); ctx.closePath(); ctx.fill();
  }
  // reeds at the dock edge
  ctx.strokeStyle = '#3f6b4a'; ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const x = 392 + i * 13, sway = Math.sin(state.time * 1.3 + i) * 5;
    ctx.beginPath(); ctx.moveTo(x, 470); ctx.quadraticCurveTo(x + sway, 428, x + sway * 1.6, 392 - (i % 4) * 13); ctx.stroke();
    if (i % 3 === 0) { ctx.fillStyle = '#6b4a2e'; ctx.beginPath(); ctx.ellipse(x + sway * 1.6, 398 - (i % 4) * 13, 4, 12, sway * 0.03, 0, 6.29); ctx.fill(); }
  }

  // ---- the angler ----
  const ax = 268, feet = 408;
  const bob = Math.sin(state.time * 1.8) * 1.6;
  const lean = state.mode === 'fighting' ? -7 - state.fish.tension * 0.05 : state.mode === 'charging' ? 4 : 0;
  ctx.save(); ctx.translate(ax + lean, feet + bob);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.beginPath(); ctx.ellipse(4, 4, 40, 7, 0, 0, 6.29); ctx.fill();
  // legs + boots
  ctx.strokeStyle = '#37506b'; ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-4, -52); ctx.lineTo(-13, -8); ctx.moveTo(8, -52); ctx.lineTo(19, -8); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(-26, -11, 24, 9); ctx.fillRect(10, -11, 26, 9);
  // jacket
  const jg = ctx.createLinearGradient(0, -118, 0, -46);
  jg.addColorStop(0, '#2e7d74'); jg.addColorStop(1, '#1f5a54');
  ctx.fillStyle = jg;
  ctx.beginPath();
  ctx.moveTo(-19, -48); ctx.quadraticCurveTo(-24, -104, -8, -118);
  ctx.quadraticCurveTo(12, -124, 20, -108); ctx.quadraticCurveTo(24, -74, 17, -48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e4572e'; ctx.fillRect(-13, -122, 30, 10);           // scarf
  ctx.beginPath(); ctx.moveTo(12, -114); ctx.lineTo(26 + Math.sin(state.time * 3) * 3, -88); ctx.lineTo(15, -84); ctx.lineTo(6, -110); ctx.closePath(); ctx.fill();
  // head + straw hat
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(3, -136, 17, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#3a2a20'; ctx.beginPath(); ctx.arc(11, -138, 2.4, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#b07a52'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(12, -128, 6, 0.3, 1.7); ctx.stroke();
  ctx.fillStyle = '#e8c877';
  ctx.beginPath(); ctx.ellipse(2, -149, 31, 7.5, -0.06, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, -155, 17, 10, 0, Math.PI, 0); ctx.fill();
  ctx.fillStyle = '#c96a2e'; ctx.fillRect(-17, -152, 34, 5);
  ctx.restore();

  // ---- rod + line ----
  const hand = { x: ax + lean + 26, y: feet + bob - 88 };
  let tip = { x: 452, y: 238 };
  if (state.mode === 'charging') tip = { x: 452 - state.power * 1.15, y: 238 - state.power * 0.55 };
  else if (state.mode === 'casting') { const t = state.cast.t / state.cast.dur; tip = { x: 340 + t * 190, y: 190 + Math.sin(t * Math.PI) * -46 + t * 70 }; }
  else if (state.mode === 'fighting') tip = { x: 452 - state.fish.tension * 0.35, y: 238 + state.fish.tension * 0.42 };
  else if (state.mode === 'bite') tip = { x: 458, y: 262 + Math.sin(state.time * 40) * 4 };
  else if (state.mode === 'caught') tip = { x: 430, y: 210 };
  const bend = state.mode === 'fighting' ? state.fish.tension * 0.55 : state.mode === 'charging' ? state.power * 0.3 : 8;
  const ctrl = { x: (hand.x + tip.x) / 2, y: (hand.y + tip.y) / 2 - bend };
  // arms to the rod
  ctx.strokeStyle = '#25665e'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax + lean + 12, feet + bob - 104); ctx.lineTo(hand.x, hand.y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + lean + 6, feet + bob - 96); ctx.lineTo(hand.x - 14, hand.y + 16); ctx.stroke();
  ctx.fillStyle = '#f2c49b'; ctx.beginPath(); ctx.arc(hand.x, hand.y, 6.5, 0, 6.29); ctx.fill();
  // reel
  ctx.fillStyle = '#c9a24e'; ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 13, 9, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#7a5c22'; ctx.beginPath(); ctx.arc(hand.x + 4, hand.y + 13, 4, 0, 6.29); ctx.fill();
  // rod blank
  ctx.strokeStyle = state.rodTier === 2 ? '#33404f' : state.rodTier === 1 ? '#8a6a42' : '#b59a5e';
  ctx.lineWidth = 4.6;
  ctx.beginPath(); ctx.moveTo(hand.x - 22, hand.y + 20); ctx.quadraticCurveTo(ctrl.x, ctrl.y, tip.x, tip.y); ctx.stroke();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath(); ctx.moveTo(hand.x - 22, hand.y + 18); ctx.quadraticCurveTo(ctrl.x, ctrl.y - 2, tip.x, tip.y - 1); ctx.stroke();

  // line to whatever is on the end of it
  let end = null, sag = 42;
  if (state.mode === 'casting' && state.cast) {
    const c = state.cast, t = c.t / c.dur;
    end = { x: c.fromX + (c.toX - c.fromX) * t, y: c.fromY + (c.toY - c.fromY) * t - Math.sin(t * Math.PI) * (120 + c.depth * 90) };
    sag = 12;
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(end.x, end.y, 6, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(end.x, end.y - 3, 4, 0, 6.29); ctx.fill();
  } else if (state.bobber) {
    const dip = state.mode === 'bite' ? 9 + Math.sin(state.time * 30) * 3 : state.mode === 'waiting' && state.wait?.nibbled ? Math.sin(state.time * 6) * 2.4 : Math.sin(state.time * 2.2) * 2;
    end = { x: state.bobber.x, y: state.bobber.y + dip };
    sag = state.mode === 'bite' ? 6 : 46;
    ctx.fillStyle = '#e4572e'; ctx.beginPath(); ctx.arc(end.x, end.y, 7.5, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(end.x, end.y - 3.5, 5, 0, 6.29); ctx.fill();
    if (state.useGlow && state.mode === 'waiting') {
      ctx.globalAlpha = 0.5 + Math.sin(state.time * 4) * 0.2;
      ctx.fillStyle = '#aef2c8'; ctx.beginPath(); ctx.arc(end.x, end.y + 6, 10, 0, 6.29); ctx.fill(); ctx.globalAlpha = 1;
    }
  } else if (state.fish) {
    end = { x: state.fish.x + 30, y: state.fish.y - 8 };
    sag = Math.max(2, 30 - state.fish.tension * 0.32);
  } else if (state.mode === 'caught') {
    end = { x: 372, y: 356 }; sag = 18;
  }
  if (end) {
    const vib = state.mode === 'fighting' && state.fish.tension > 65 ? Math.sin(state.time * 55) * 2.2 : 0;
    ctx.strokeStyle = 'rgba(240,248,255,0.85)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag + vib, end.x, end.y);
    ctx.stroke();
  }
  return { tip, hand };
}

function drawWeather(ctx, state) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,245,0.55)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 149 + state.time * 260) % 1360 - 40;
      const y = (i * 211 + state.time * 620) % 760 - 20;
      ctx.moveTo(x, y); ctx.lineTo(x - 7, y + 22);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(40,60,85,0.14)'; ctx.fillRect(0, 0, W, H);
  } else if (state.weather === 'mist') {
    for (let i = 0; i < 5; i++) {
      const y = 350 + i * 42;
      const x = Math.sin(state.time * 0.14 + i * 1.8) * 130;
      const g = ctx.createLinearGradient(0, y - 26, 0, y + 26);
      g.addColorStop(0, 'rgba(235,244,248,0)'); g.addColorStop(0.5, 'rgba(235,244,248,0.34)'); g.addColorStop(1, 'rgba(235,244,248,0)');
      ctx.fillStyle = g; ctx.fillRect(x - 160, y - 26, W + 320, 52);
    }
  } else if (state.weather === 'breeze') {
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < 7; i++) {
      const x = (i * 311 + state.time * 190) % 1500 - 140;
      const y = 130 + (i * 67) % 260;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 42, y - 9, x + 88, y); ctx.stroke();
    }
  }
  const night = nightAmount(state.minutes);
  if (night > 0.25) {
    for (let i = 0; i < 26; i++) {
      const x = 360 + ((i * 167 + Math.sin(state.time * 0.6 + i * 2.1) * 46 + 900) % 900);
      const y = 380 + Math.sin(state.time * 0.9 + i * 1.7) * 42 + (i % 4) * 16;
      ctx.globalAlpha = night * (0.25 + 0.75 * Math.abs(Math.sin(state.time * 1.4 + i * 2.4)));
      ctx.fillStyle = '#d8f7a0'; ctx.beginPath(); ctx.arc(x, y, 2.2, 0, 6.29); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------- HUD & panels ----------
function drawHud(ctx, state) {
  panel(ctx, 18, 16, 430, 58, 0.72);
  text(ctx, '🏮 Lantern Cove', 36, 38, { size: 21, color: '#ffe9b8', font: 'Georgia, serif', weight: 700 });
  text(ctx, `Day ${state.day} · ${ROD_NAMES[state.rodTier]} · ${LINE_NAMES[state.lineTier]}`, 36, 61, { size: 13, color: '#bcd6e4', weight: 500 });

  panel(ctx, 462, 16, 356, 58, 0.72);
  text(ctx, `🪙 ${state.coins}`, 482, 38, { size: 19, color: '#ffd166' });
  text(ctx, `🪱 ${state.worms}`, 578, 38, { size: 19, color: '#e8f4f2' });
  text(ctx, `✨ ${state.glow}${state.useGlow ? ' on' : ''}`, 656, 38, { size: 19, color: state.useGlow ? '#aef2c8' : '#9fb6c4' });
  text(ctx, `🎣 ${state.dayCatches} today · basket ${basketValue(state)}c · log ${discovered(state)}/${SPECIES.length}`, 482, 61, { size: 13, color: '#bcd6e4', weight: 500 });

  panel(ctx, 832, 16, 430, 58, 0.72);
  const w = WEATHERS[state.weather];
  text(ctx, `${clockLabel(state.minutes)}  ${w.icon} ${w.label}`, 852, 38, { size: 19, color: '#fff' });
  text(ctx, phase(state) === 'night' ? 'Night — lantern fish stir' : phase(state) === 'dusk' ? 'Dusk — golden hour' : phase(state) === 'dawn' ? 'Dawn — first bites' : 'Daytime on the cove', 1022, 38, { size: 13.5, color: '#bcd6e4', weight: 500 });
  // day progress + goal
  rr(ctx, 852, 56, 250, 8, 4); ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fill();
  const dayFrac = (state.minutes - DAY_START) / (DAY_END - DAY_START);
  rr(ctx, 852, 56, 250 * Math.min(1, dayFrac), 8, 4); ctx.fillStyle = '#f2c14e'; ctx.fill();
  text(ctx, `goal ${Math.min(state.dayValue, GOAL_VALUE)}/${GOAL_VALUE}c`, 1114, 60, { size: 13, color: '#ffe9b8' });
  if (state.streak > 1) text(ctx, `🔥 streak ${state.streak}`, 1246, 38, { size: 14, color: '#ffb066', align: 'right' });
  if (isMuted()) text(ctx, 'muted (M)', 1196, 60, { size: 12, color: '#9fb6c4' });

  // contextual hint
  const hints = {
    title: 'ENTER or click — start the day',
    idle: 'HOLD Space / mouse — charge cast · L catch log · B shop · S sell basket · G glow-bait · M sound',
    charging: 'Release to cast — farther reaches deeper, rarer fish!',
    casting: '…',
    waiting: 'Wait for the bobber to plunge… pressing early scares the fish',
    bite: 'NOW! Press Space / click to strike!',
    fighting: 'HOLD to reel · release when it surges · keep tension out of the red',
    caught: 'ENTER / click — back to the dock',
    log: 'L / ESC — close the log',
    shop: '↑ ↓ choose · ENTER buy · S sell basket · B / ESC close',
    dayend: 'ENTER — sleep, sell the basket, fish tomorrow',
  };
  const hint = hints[state.mode] ?? '';
  if (hint) {
    ctx.font = '600 15px system-ui, sans-serif';
    const wdt = ctx.measureText(hint).width + 36;
    panel(ctx, (W - wdt) / 2, H - 46, wdt, 34, 0.66);
    text(ctx, hint, W / 2, H - 28, { size: 15, color: '#eaf4fa', align: 'center' });
  }
}

function drawMeters(ctx, state) {
  if (state.mode === 'charging') {
    const x = 470, y = 560, w = 360, h = 26;
    panel(ctx, x - 16, y - 42, w + 32, 86, 0.8);
    text(ctx, 'CAST POWER', x, y - 22, { size: 14, color: '#ffe9b8' });
    text(ctx, state.power < 34 ? 'shallows' : state.power < 72 ? 'open water' : 'the deep!', x + w, y - 22, { size: 14, color: '#aef2c8', align: 'right' });
    rr(ctx, x, y, w, h, 8); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#6fb7e8'); grad.addColorStop(0.6, '#8fd0a8'); grad.addColorStop(1, '#f2c14e');
    rr(ctx, x, y, w * state.power / 100, h, 8); ctx.fillStyle = grad; ctx.fill();
    text(ctx, `${Math.round(state.power)}%`, x + w / 2, y + h / 2 + 1, { size: 15, color: '#0d1a28', align: 'center' });
  }
  if (state.mode === 'fighting' && state.fish) {
    const f = state.fish;
    const limit = 100 + state.lineTier * 20;
    const x = 690, y = 96, w = 520;
    panel(ctx, x - 18, y - 14, w + 36, 118, 0.82);
    text(ctx, 'LINE TENSION', x, y + 8, { size: 14, color: '#ffe9b8' });
    const label = f.surgePhase === 'surge' ? '⚠ IT SURGES — ease off!' : f.surgePhase === 'warn' ? 'It shudders… get ready…' : f.stamina <= 0 ? 'It is tiring — reel it in!' : 'Steady… reel in the green';
    text(ctx, label, x + w, y + 8, { size: 14.5, color: f.surgePhase === 'surge' ? '#ff9d76' : '#aef2c8', align: 'right' });
    // tension bar with sweet zone and red zone
    rr(ctx, x, y + 22, w, 24, 8); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    rr(ctx, x + w * 0.32 / (limit / 100), y + 22, w * 0.48 / (limit / 100), 24, 6); ctx.fillStyle = 'rgba(120,220,150,0.4)'; ctx.fill();
    rr(ctx, x + w * 0.82 / (limit / 100), y + 22, w * (limit / 100 - 0.82) / (limit / 100), 24, 6); ctx.fillStyle = 'rgba(255,90,70,0.45)'; ctx.fill();
    const frac = Math.min(1, f.tension / limit);
    rr(ctx, x, y + 22, w * frac, 24, 8);
    ctx.fillStyle = frac > 0.82 ? '#ff5a46' : frac > 0.62 ? '#f2c14e' : '#7fd4a8'; ctx.fill();
    // fish stamina + distance
    text(ctx, 'fish stamina', x, y + 64, { size: 12.5, color: '#bcd6e4', weight: 500 });
    rr(ctx, x + 104, y + 57, 180, 13, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    rr(ctx, x + 104, y + 57, 180 * Math.max(0, f.stamina / f.maxStamina), 13, 6); ctx.fillStyle = '#c39bf0'; ctx.fill();
    text(ctx, 'to the dock', x + 308, y + 64, { size: 12.5, color: '#bcd6e4', weight: 500 });
    rr(ctx, x + 392, y + 57, 128, 13, 6); ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.fill();
    rr(ctx, x + 392, y + 57, 128 * (1 - f.dist), 13, 6); ctx.fillStyle = '#6fb7e8'; ctx.fill();
    text(ctx, `Something ${f.species.rarity >= 4 ? 'remarkable' : f.species.rarity >= 3 ? 'strong' : 'lively'} is on the line…`, x, y + 90, { size: 13.5, color: '#eaf4fa', weight: 500 });
  }
  if (state.mode === 'bite' && state.bobber) {
    const bounce = Math.abs(Math.sin(state.time * 9)) * 14;
    text(ctx, '!', state.bobber.x, 368 - bounce, { size: 74, color: '#ffd166', align: 'center', weight: 900, font: 'Georgia, serif' });
    text(ctx, 'STRIKE!', state.bobber.x, 404 - bounce, { size: 19, color: '#fff', align: 'center', weight: 800 });
  }
}

function drawTitle(ctx, state) {
  panel(ctx, 596, 128, 612, 392, 0.78);
  text(ctx, 'Lantern Cove', 902, 196, { size: 64, color: '#ffe9b8', align: 'center', font: 'Georgia, serif', weight: 700 });
  text(ctx, 'one dock · one rod · a whole day of fish', 902, 238, { size: 17, color: '#bcd6e4', align: 'center', font: 'Georgia, serif', weight: 500 });
  const lines = [
    ['🎣  Cast', 'hold to charge, release — far casts reach deep, rare fish'],
    ['🫧  Wait', 'ignore the nibble; strike the instant the bobber plunges'],
    ['💪  Fight', 'hold to reel, ease off on the surge, mind the red'],
    ['📖  Log & sell', '12 species to discover; the shop turns fish into gear'],
    ['🌙  All day', 'dawn mist to lantern night — weather changes the bite'],
  ];
  lines.forEach(([a, b], i) => {
    text(ctx, a, 648, 288 + i * 34, { size: 16.5, color: '#ffd166' });
    text(ctx, b, 772, 288 + i * 34, { size: 15, color: '#eaf4fa', weight: 500 });
  });
  const pulse = 0.75 + Math.sin(state.time * 3.4) * 0.25;
  text(ctx, '▶  Press ENTER or click to start Day 1', 902, 480, { size: 19, color: '#aef2c8', align: 'center', alpha: pulse });
}

function drawCaught(ctx, state) {
  const c = state.lastCatch;
  if (!c) return;
  const sp = c.species;
  // the fish itself, leaping by the dock
  const leap = Math.sin(Math.min(1, state.time % 10) * 0) ;
  drawFish(ctx, sp, 372, 356 + Math.sin(state.time * 2.4) * 5, 190, -1, state.time);
  panel(ctx, 560, 150, 600, 386, 0.9);
  text(ctx, c.trophy ? '🏆 TROPHY CATCH!' : '🎣 Caught!', 860, 192, { size: 34, color: '#ffe9b8', align: 'center', font: 'Georgia, serif', weight: 700 });
  // portrait water
  const g = ctx.createLinearGradient(0, 220, 0, 356);
  g.addColorStop(0, '#2c6a8a'); g.addColorStop(1, '#123a56');
  rr(ctx, 606, 220, 508, 136, 14); ctx.fillStyle = g; ctx.fill();
  ctx.save(); rr(ctx, 606, 220, 508, 136, 14); ctx.clip();
  for (let i = 0; i < 14; i++) {
    ctx.globalAlpha = 0.25; ctx.fillStyle = '#dff4ff';
    ctx.beginPath(); ctx.arc(630 + (i * 83) % 470, 240 + (i * 47) % 100, 2.4, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawFish(ctx, sp, 860, 288, Math.min(380, 190 + c.weight * 16), 1, state.time);
  ctx.restore();
  text(ctx, sp.name, 860, 388, { size: 31, color: '#fff', align: 'center', font: 'Georgia, serif', weight: 700 });
  text(ctx, `${sp.latin} · ${RARITY_LABEL[sp.rarity]}${c.isNew ? ' · ★ NEW' : ''}`, 860, 416, { size: 15, color: RARITY_COLOR[sp.rarity], align: 'center' });
  text(ctx, `${c.weight.toFixed(2)} kg`, 700, 452, { size: 21, color: '#eaf4fa', align: 'center' });
  text(ctx, `worth ${c.value} coins`, 860, 452, { size: 21, color: '#ffd166', align: 'center' });
  text(ctx, c.perfect ? 'perfect hook ✦' : `basket ×${state.basket.length}`, 1020, 452, { size: 17, color: '#aef2c8', align: 'center' });
  text(ctx, sp.blurb, 860, 488, { size: 14.5, color: '#bcd6e4', align: 'center', weight: 500 });
  text(ctx, `Today: ${state.dayCatches} fish · ${state.dayValue}c of value · log ${discovered(state)}/${SPECIES.length}`, 860, 516, { size: 14, color: '#8fb0c2', align: 'center', weight: 500 });
}

function drawLog(ctx, state) {
  panel(ctx, 96, 92, 1088, 536, 0.93);
  text(ctx, '📖 Catch Log', 136, 132, { size: 32, color: '#ffe9b8', font: 'Georgia, serif', weight: 700 });
  text(ctx, `${discovered(state)} of ${SPECIES.length} species discovered · ${state.totalCatches} fish landed all-time · ${state.totalEarned} coins earned`, 1144, 132, { size: 15, color: '#bcd6e4', align: 'right', weight: 500 });
  SPECIES.forEach((sp, i) => {
    const col = i % 4, row = (i / 4) | 0;
    const x = 128 + col * 266, y = 162 + row * 128, w = 250, h = 116;
    const entry = state.log[sp.id];
    rr(ctx, x, y, w, h, 12);
    ctx.fillStyle = entry ? 'rgba(38,74,96,0.85)' : 'rgba(22,38,54,0.85)'; ctx.fill();
    ctx.strokeStyle = entry ? RARITY_COLOR[sp.rarity] : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = entry ? 1.8 : 1; ctx.stroke();
    drawFish(ctx, sp, x + w / 2, y + 38, entry ? 128 : 112, 1, state.time * 0.6 + i, entry ? 1 : 0.85, !entry);
    if (entry) {
      text(ctx, sp.name, x + w / 2, y + 76, { size: 16, color: '#fff', align: 'center' });
      text(ctx, `${RARITY_LABEL[sp.rarity]} · caught ×${entry.count} · best ${entry.best.toFixed(2)} kg`, x + w / 2, y + 97, { size: 12.5, color: RARITY_COLOR[sp.rarity], align: 'center', weight: 500 });
    } else {
      text(ctx, '???', x + w / 2, y + 76, { size: 16, color: '#7d97a8', align: 'center' });
      const hint = `${sp.phase} · ${sp.weather === 'any' ? 'any sky' : WEATHERS[sp.weather].label.toLowerCase()} · ${sp.depth > 0.7 ? 'deep casts' : sp.depth > 0.4 ? 'open water' : 'shallows'}`;
      text(ctx, hint, x + w / 2, y + 97, { size: 12.5, color: '#7d97a8', align: 'center', weight: 500 });
    }
  });
  text(ctx, `Basket: ${state.basket.length} fish worth ${basketValue(state)} coins (S sells) · Today ${state.dayCatches} fish, ${state.dayValue}c · Goal ${GOAL_VALUE}c or ${GOAL_CATCHES} fish`, 640, 576, { size: 15, color: '#ffe9b8', align: 'center' });
  text(ctx, 'Undiscovered fish whisper their habits: the hour, the sky and the depth they love.', 640, 602, { size: 13.5, color: '#8fb0c2', align: 'center', weight: 500 });
}

function drawShop(ctx, state) {
  panel(ctx, 236, 84, 808, 552, 0.93);
  text(ctx, '🏮 Dockside Shop', 276, 124, { size: 32, color: '#ffe9b8', font: 'Georgia, serif', weight: 700 });
  text(ctx, `🪙 ${state.coins} coins`, 1004, 124, { size: 20, color: '#ffd166', align: 'right' });
  text(ctx, `Basket: ${state.basket.length} fish worth ${basketValue(state)} coins — press S to sell it all`, 276, 156, { size: 15, color: '#aef2c8', weight: 500 });
  SHOP.forEach((item, i) => {
    const y = 182 + i * 52;
    const owned = (item.kind === 'rod' && state.rodTier >= item.tier) || (item.kind === 'line' && state.lineTier >= item.tier)
      || (item.id === 'lantern' && state.lantern) || (item.id === 'charm' && state.charm);
    const afford = state.coins >= item.price;
    if (i === state.shopSel) { rr(ctx, 262, y - 6, 756, 48, 10); ctx.fillStyle = 'rgba(255,209,102,0.16)'; ctx.fill(); ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 1.6; ctx.stroke(); }
    text(ctx, i === state.shopSel ? '▶' : '·', 284, y + 18, { size: 16, color: '#ffd166', align: 'center' });
    text(ctx, item.name, 306, y + 10, { size: 17, color: owned ? '#8fb0c2' : '#fff' });
    text(ctx, item.desc, 306, y + 31, { size: 13, color: '#9fc0d2', weight: 500 });
    text(ctx, owned ? 'OWNED' : `${item.price} 🪙`, 992, y + 18, { size: 16, color: owned ? '#8fd0a8' : afford ? '#ffd166' : '#ff9d76', align: 'right' });
  });
  text(ctx, `You carry: ${state.worms} worms · ${state.glow} glow-bait · ${ROD_NAMES[state.rodTier]} · ${LINE_NAMES[state.lineTier]}${state.lantern ? ' · cove lantern' : ''}${state.charm ? ' · kingfisher charm' : ''}`, 640, 612, { size: 14, color: '#bcd6e4', align: 'center', weight: 500 });
}

function drawDayEnd(ctx, state) {
  const s = state.summary;
  if (!s) return;
  ctx.fillStyle = 'rgba(6,12,22,0.45)'; ctx.fillRect(0, 0, W, H);
  panel(ctx, 360, 108, 560, 470, 0.94);
  text(ctx, `🌙 Day ${s.day} at the cove`, 640, 158, { size: 34, color: '#ffe9b8', align: 'center', font: 'Georgia, serif', weight: 700 });
  text(ctx, s.grade, 640, 252, { size: 104, color: s.grade === 'S' ? '#ffd166' : s.grade === 'A' ? '#8fd0a8' : '#bcd6e4', align: 'center', font: 'Georgia, serif', weight: 700 });
  text(ctx, s.grade === 'S' ? 'A legendary day — the lanterns bow to you.' : s.grade === 'A' ? 'Goal reached. The cove is proud.' : s.grade === 'B' ? 'A fine day\'s fishing.' : 'The fish were wiser today. Tomorrow, then.', 640, 318, { size: 16, color: '#eaf4fa', align: 'center', weight: 500 });
  const rows = [
    ['Fish caught', `${s.catches}`],
    ['Value of the day', `${s.value} coins`],
    ['Still in the basket', `${s.basket} coins (sells overnight)`],
    ['Best catch', s.best ? `${s.best.species.name} · ${s.best.weight.toFixed(2)} kg · ${s.best.value}c` : '—'],
    ['Species in the log', `${s.discovered} / ${SPECIES.length}`],
    ['Coins in pocket', `${state.coins}`],
  ];
  rows.forEach(([a, b], i) => {
    text(ctx, a, 430, 360 + i * 31, { size: 15.5, color: '#9fc0d2', weight: 500 });
    text(ctx, b, 850, 360 + i * 31, { size: 15.5, color: '#fff', align: 'right' });
  });
  if (s.best) drawFish(ctx, s.best.species, 640, 540, 150, 1, state.time);
}

export function render(ctx, state) {
  const pal = palette(state.minutes);
  drawSky(ctx, state, pal);
  drawWater(ctx, state, pal);
  // hooked fish under the surface, fighting
  if (state.fish) {
    const f = state.fish;
    const len = 90 + Math.min(150, f.weight * 13);
    drawFish(ctx, f.species, f.x, f.y, len, -1, state.time * (f.surgePhase === 'surge' ? 1.9 : 1), 0.96);
    if (f.surgePhase === 'warn') text(ctx, '!', f.x, f.y - 62, { size: 34, color: '#ffb066', align: 'center', weight: 900, font: 'Georgia, serif' });
  }
  drawDockAndAngler(ctx, state);
  // particles above everything in the scene
  for (const p of state.particles) {
    ctx.globalAlpha = Math.min(1, p.life * 2);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawWeather(ctx, state);

  if (state.mode === 'title') drawTitle(ctx, state);
  if (state.mode === 'caught') drawCaught(ctx, state);
  if (state.mode === 'log') drawLog(ctx, state);
  if (state.mode === 'shop') drawShop(ctx, state);
  if (state.mode === 'dayend') drawDayEnd(ctx, state);

  drawHud(ctx, state);
  drawMeters(ctx, state);

  if (state.banner && !['caught', 'log', 'shop', 'dayend'].includes(state.mode)) {
    const a = Math.min(1, state.banner.t / 0.5);
    const bx = state.mode === 'fighting' ? 352 : W / 2;
    const by = state.mode === 'fighting' ? 128 : 122;
    text(ctx, state.banner.text, bx, by, { size: state.mode === 'fighting' ? 34 : 40, color: state.banner.color, align: 'center', font: 'Georgia, serif', weight: 700, alpha: a });
    if (state.banner.sub) text(ctx, state.banner.sub, bx, by + 32, { size: 16, color: '#fff', align: 'center', alpha: a });
  }
  if (state.message && !['log', 'shop', 'dayend'].includes(state.mode)) {
    ctx.font = '600 16.5px system-ui, sans-serif';
    const wdt = ctx.measureText(state.message.text).width + 40;
    panel(ctx, (W - wdt) / 2, H - 96, wdt, 38, 0.78);
    text(ctx, state.message.text, W / 2, H - 76, { size: 16.5, color: state.message.color, align: 'center' });
  }
}
