// Lantern Cove — boot, input and the frame loop. Keyboard and mouse (touch
// works as a press), a fixed 1280×720 stage scaled to fit any desktop window,
// and ?shot=cover|wait|caught|log scenes that pose real game state so the
// entry screenshots are honest renders of this code.

import { H, W } from './data.js';
import { buySelected, closePanel, moveShop, newGame, openPanel, press, release, sellAll, stageShot, toggleGlow, update } from './game.js';
import { render } from './render.js';
import { ensureAudio, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || undefined;
const state = newGame(seed);
const shot = params.get('shot');
if (shot) stageShot(state, shot);

let holding = false;
let lastAnnounced = '';
function announce() {
  const msg = state.banner?.text ?? state.message?.text ?? '';
  if (msg && msg !== lastAnnounced) { lastAnnounced = msg; status.textContent = msg; }
}

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.width = Math.round(W * scale * devicePixelRatio);
  canvas.height = Math.round(H * scale * devicePixelRatio);
}
addEventListener('resize', fitCanvas);
fitCanvas();

function draw() {
  const sx = canvas.width / W, sy = canvas.height / H;
  ctx.setTransform(sx, 0, 0, sy, 0, 0);
  render(ctx, state);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(state, dt, holding);
  else { state.time += dt; }   // screenshot scenes: animate water, hold the pose
  draw();
  announce();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ---- input ----
function pressDown() {
  ensureAudio();
  if (holding) return;
  holding = true;
  if (state.mode === 'shop' || state.mode === 'log') return;
  press(state);
}
function pressUp() {
  holding = false;
  release(state);
}
canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); canvas.setPointerCapture?.(e.pointerId); pressDown(); });
canvas.addEventListener('pointerup', pressUp);
canvas.addEventListener('pointercancel', pressUp);

const ACTION_KEYS = new Set(['Space', 'Enter', 'KeyL', 'KeyB', 'KeyS', 'KeyG', 'KeyM', 'Escape', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyK', 'KeyJ']);
addEventListener('keydown', (e) => {
  if (ACTION_KEYS.has(e.code)) e.preventDefault();
  if (e.repeat) return;
  ensureAudio();
  switch (e.code) {
    case 'Space': pressDown(); break;
    case 'Enter':
      if (state.mode === 'shop') buySelected(state);
      else pressDown(), pressUp();
      break;
    case 'KeyL': state.mode === 'log' ? closePanel(state) : openPanel(state, 'log'); break;
    case 'KeyB': state.mode === 'shop' ? closePanel(state) : openPanel(state, 'shop'); break;
    case 'Escape': closePanel(state); break;
    case 'KeyS': if (['idle', 'shop', 'title'].includes(state.mode)) sellAll(state); break;
    case 'KeyG': if (state.mode === 'idle') toggleGlow(state); break;
    case 'KeyM': toggleMute(); break;
    case 'ArrowUp': case 'KeyW': case 'KeyK': if (state.mode === 'shop') moveShop(state, -1); break;
    case 'ArrowDown': case 'KeyJ': if (state.mode === 'shop') moveShop(state, 1); break;
    default: break;
  }
});
addEventListener('keyup', (e) => {
  if (e.code === 'Space') pressUp();
});
