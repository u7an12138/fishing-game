// Lantern Cove — the rules of the cove: casting, the bite, the fight on the
// line, the catch log, the shop and the turning of the day. Rendering lives in
// render.js; this file only moves numbers and tells the story through messages.

import { DAY_END, DAY_SECONDS, DAY_START, SPECIES, SHOP, WEATHERS, makeRng, phaseOf } from './data.js';
import { sfx } from './audio.js';

export const GOAL_VALUE = 350;   // the day is "won" at this much fish in the basket
export const GOAL_CATCHES = 12;

export function newGame(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const state = {
    rng, seed,
    mode: 'title', returnMode: 'idle',
    time: 0, minutes: DAY_START + 35, day: 1,
    weather: 'sun', weatherTimer: 80,
    coins: 30, worms: 12, glow: 0, useGlow: false,
    rodTier: 0, lineTier: 0, lantern: false, charm: false,
    basket: [],               // today's unsold catches
    log: {},                  // speciesId -> { count, best, totalValue }
    totalCatches: 0, totalEarned: 0, streak: 0, bestStreak: 0,
    dayValue: 0, dayCatches: 0, dayBest: null,
    power: 0, powerDir: 1,
    cast: null, bobber: null, wait: null, fish: null, lastCatch: null,
    message: null, banner: null,
    particles: [], ripples: [], shadows: [], birds: [],
    shopSel: 0, summary: null, reelTick: 0, creakTick: 0,
    started: false,
  };
  for (let i = 0; i < 8; i++) {
    state.shadows.push({
      x: 380 + rng() * 820, y: 500 + rng() * 170, dir: rng() < 0.5 ? -1 : 1,
      speed: 14 + rng() * 30, size: 0.5 + rng() * 1.1, wob: rng() * 6.28,
      hue: ['#2e5f74', '#3a6b7a', '#27506b', '#47707a'][i % 4],
    });
  }
  for (let i = 0; i < 5; i++) state.birds.push({ x: rng() * 1280, y: 70 + rng() * 130, speed: 18 + rng() * 22, flap: rng() * 6.28 });
  say(state, 'The cove is waking up. Hold to charge a cast.', '#ffe9b8');
  return state;
}

export function say(state, text, color = '#ffffff', seconds = 3.2) {
  state.message = { text, color, t: seconds };
}
function banner(state, text, sub, color = '#ffd166') {
  state.banner = { text, sub, color, t: 2.6 };
}

export const phase = (state) => phaseOf(state.minutes);
export const basketValue = (state) => state.basket.reduce((sum, c) => sum + c.value, 0);
export const discovered = (state) => Object.keys(state.log).length;

function splash(state, x, y, n = 16, color = '#dff4ff') {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (state.rng() - 0.5) * 1.7;
    const v = 60 + state.rng() * 190;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 520, life: 0.45 + state.rng() * 0.4, size: 1.5 + state.rng() * 2.6, color });
  }
  state.ripples.push({ x, y: y + 2, r: 4, life: 1 });
}
function sparkle(state, x, y, n = 22, color = '#ffd166') {
  for (let i = 0; i < n; i++) {
    const a = state.rng() * 6.283, v = 30 + state.rng() * 130;
    state.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, g: 130, life: 0.6 + state.rng() * 0.6, size: 1.6 + state.rng() * 2.4, color });
  }
}

// ---------- which fish is out there? ----------
function pickSpecies(state, castDepth) {
  const ph = phase(state);
  let total = 0;
  const weights = SPECIES.map((sp) => {
    let w = [0, 100, 56, 29, 14, 5.5, 2.2][sp.rarity];
    if (sp.phase === ph) w *= 3.1;
    if (sp.weather === state.weather) w *= 2.6;
    const gap = sp.depth - castDepth;
    w *= Math.exp(-(gap * gap) / 0.09) + 0.04;          // far casts reach deep fish
    if (state.useGlow && state.glow > 0 && sp.rarity >= 3) w *= 1.8;
    if (state.lantern && ph === 'night' && sp.rarity >= 3) w *= 1.7;
    if (state.charm && sp.rarity >= 3) w *= 1.4;
    total += w;
    return w;
  });
  let roll = state.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) { roll -= weights[i]; if (roll <= 0) return SPECIES[i]; }
  return SPECIES[0];
}

function rollCatch(state, sp) {
  const t = Math.pow(state.rng(), 1.55);
  const weight = sp.weight[0] + (sp.weight[1] - sp.weight[0]) * t;
  const trophy = t > 0.86;
  // Price is per kilo for a modest fish; giants pay well but not linearly,
  // so one lucky sturgeon is a story, not the whole economy.
  const value = Math.max(2, Math.round(sp.price * Math.pow(weight, 0.72) * 0.55 * (trophy ? 1.5 : 1)));
  return { species: sp, weight, value, trophy };
}

// ---------- player actions ----------
export function press(state) {
  switch (state.mode) {
    case 'title': state.mode = 'idle'; state.started = true; say(state, 'Hold SPACE or mouse to charge, release to cast.'); break;
    case 'idle': startCharge(state); break;
    case 'waiting': tooEarly(state); break;
    case 'bite': hookFish(state); break;
    case 'caught': dismissCatch(state); break;
    case 'dayend': nextDay(state); break;
    default: break;
  }
}

export function release(state) {
  if (state.mode === 'charging') throwCast(state);
}

function startCharge(state) {
  if (state.worms <= 0) {
    say(state, 'Out of worms! Press B for the shop, S to sell your basket.', '#ffb3a0');
    sfx.denied();
    return;
  }
  state.mode = 'charging';
  state.power = 0; state.powerDir = 1;
}

function throwCast(state) {
  state.worms -= 1;
  const glowUsed = state.useGlow && state.glow > 0;
  if (glowUsed) state.glow -= 1;
  const depth = state.power / 100;
  const targetX = 430 + depth * 740 + (state.rng() - 0.5) * 26;
  state.cast = { t: 0, dur: 0.65 + depth * 0.45, fromX: 352, fromY: 300, toX: targetX, toY: 442, depth, glowUsed };
  state.mode = 'casting';
  sfx.cast();
}

function landCast(state) {
  const { toX, depth, glowUsed } = state.cast;
  state.bobber = { x: toX, y: 442, depth };
  state.cast = null;
  splash(state, toX, 442, 14);
  sfx.splash(0.8);
  const biteBoost = WEATHERS[state.weather].bite * (glowUsed ? 1.7 : 1) * (state.lantern && phase(state) === 'night' ? 1.3 : 1);
  const biteAt = (2.4 + state.rng() * 4.6) / biteBoost;
  state.wait = { t: 0, biteAt, nibbleAt: biteAt * (0.35 + state.rng() * 0.3), nibbled: false, depth, glowUsed };
  state.mode = 'waiting';
  say(state, depth > 0.75 ? 'A long cast into deep water…' : depth < 0.3 ? 'A gentle cast in the shallows…' : 'The bobber settles. Watch it…', '#cfe8ff', 2.2);
}

function tooEarly(state) {
  state.mode = 'idle'; state.bobber = null; state.wait = null; state.streak = 0;
  say(state, 'Too soon — you yanked the bait away from curious lips.', '#ffb3a0');
  sfx.escape();
}

function startBite(state) {
  state.mode = 'bite';
  const window = 0.85 + state.rodTier * 0.2;
  state.wait.window = window; state.wait.windowLeft = window;
  splash(state, state.bobber.x, 442, 20);
  sfx.bite();
}

function hookFish(state) {
  const frac = state.wait.windowLeft / state.wait.window;
  const perfect = frac > 0.62;
  const sp = pickSpecies(state, state.wait.depth);
  const rolled = rollCatch(state, sp);
  const dist = 0.25 + state.wait.depth * 0.75;
  state.fish = {
    ...rolled, dist, x: state.bobber.x, y: 500 + state.rng() * 60,
    stamina: sp.stamina * (0.8 + rolled.weight / sp.weight[1] * 0.5) * (perfect ? 0.82 : 1),
    tension: 18, surgePhase: 'calm', surgeT: 1 + state.rng() * 1.2, fightT: 0, perfect,
    dart: 0,
  };
  state.fish.maxStamina = state.fish.stamina;
  state.bobber = null; state.wait = null;
  state.mode = 'fighting';
  if (perfect) { state.streak += 1; state.bestStreak = Math.max(state.bestStreak, state.streak); banner(state, 'PERFECT HOOK!', state.streak > 1 ? `${state.streak} in a row — the cove approves` : 'Right on the bite', '#ffd166'); }
  else state.streak = 0;
  splash(state, state.fish.x, 442, 26);
  sfx.hook();
  say(state, 'Fish on! Hold to reel — ease off when it surges!', '#ffe9b8', 2.6);
}

function landFish(state) {
  const f = state.fish;
  const isNew = !state.log[f.species.id];
  const entry = state.log[f.species.id] ?? { count: 0, best: 0, totalValue: 0 };
  entry.count += 1; entry.best = Math.max(entry.best, f.weight); entry.totalValue += f.value;
  state.log[f.species.id] = entry;
  const caught = { species: f.species, weight: f.weight, value: f.value, trophy: f.trophy, perfect: f.perfect, isNew, day: state.day, when: state.minutes };
  state.basket.push(caught);
  state.lastCatch = caught;
  state.totalCatches += 1; state.dayCatches += 1; state.dayValue += f.value;
  if (!state.dayBest || f.value > state.dayBest.value) state.dayBest = caught;
  state.fish = null;
  state.mode = 'caught';
  splash(state, 360, 442, 34); sparkle(state, 360, 400, f.species.rarity >= 4 ? 42 : 20, f.species.rarity >= 5 ? '#ff9d76' : '#ffd166');
  sfx.catchJingle(f.species.rarity);
  say(state, `${f.species.name} in the basket — worth ${f.value} coins.`, '#ffe9b8', 3.4);
  if (isNew) banner(state, 'NEW SPECIES!', `${f.species.name} joins your catch log (${discovered(state)}/${SPECIES.length})`, '#8fd0a8');
}

function loseFish(state, reason) {
  const name = state.fish ? state.fish.species.name : 'The fish';
  state.fish = null; state.bobber = null; state.wait = null; state.streak = 0;
  state.mode = 'idle';
  if (reason === 'snap') { say(state, `SNAP! The line parted — the ${name} keeps your hook as a souvenir.`, '#ff9d76', 4); sfx.snap(); }
  else { say(state, `The ${name} shook free and melted into the deep.`, '#ffb3a0', 4); sfx.escape(); }
}

function dismissCatch(state) {
  state.lastCatch = null;
  if (state.minutes >= DAY_END) endDay(state);
  else { state.mode = 'idle'; say(state, 'Cast again, or press L for the log, B for the shop.'); }
}

// ---------- panels, shop, day ----------
export function openPanel(state, which) {
  if (!['idle', 'title'].includes(state.mode)) return;
  state.returnMode = state.mode === 'title' ? 'idle' : state.mode;
  state.mode = which;
}
export function closePanel(state) {
  if (state.mode === 'log' || state.mode === 'shop') state.mode = state.returnMode;
}
export function moveShop(state, delta) {
  state.shopSel = (state.shopSel + delta + SHOP.length) % SHOP.length;
}
export function sellAll(state) {
  const value = basketValue(state);
  if (value <= 0) { say(state, 'The basket is empty — catch something first!', '#ffb3a0'); sfx.denied(); return; }
  state.coins += value; state.totalEarned += value;
  const n = state.basket.length;
  state.basket = [];
  say(state, `Sold ${n} fish for ${value} coins. The shopkeeper nods, impressed.`, '#ffe9b8', 3.6);
  sfx.coin();
}
export function buySelected(state) {
  const item = SHOP[state.shopSel];
  const owned = (item.kind === 'rod' && state.rodTier >= item.tier)
    || (item.kind === 'line' && state.lineTier >= item.tier)
    || (item.id === 'lantern' && state.lantern)
    || (item.id === 'charm' && state.charm);
  if (owned) { say(state, 'You already own that.', '#cfe8ff'); sfx.denied(); return; }
  if (state.coins < item.price) { say(state, `Not enough coins — ${item.name} costs ${item.price}. Sell your basket with S.`, '#ffb3a0'); sfx.denied(); return; }
  state.coins -= item.price;
  if (item.id === 'worms') state.worms += 10;
  else if (item.id === 'glowbait') { state.glow += 5; state.useGlow = true; }
  else if (item.kind === 'rod') state.rodTier = item.tier;
  else if (item.kind === 'line') state.lineTier = item.tier;
  else if (item.id === 'lantern') state.lantern = true;
  else if (item.id === 'charm') state.charm = true;
  say(state, `Bought: ${item.name}.`, '#8fd0a8');
  sfx.buy();
}
export function toggleGlow(state) {
  state.useGlow = !state.useGlow;
  say(state, state.useGlow ? `Glow-bait ON (${state.glow} left) — bites faster, rarer fish.` : 'Glow-bait off. Plain worms it is.', '#cfe8ff', 2.4);
}

function endDay(state) {
  const value = state.dayValue;
  const grade = value >= 900 || state.dayCatches >= 20 ? 'S' : value >= GOAL_VALUE || state.dayCatches >= GOAL_CATCHES ? 'A' : value >= 180 ? 'B' : value >= 60 ? 'C' : 'D';
  state.summary = { day: state.day, catches: state.dayCatches, value, basket: basketValue(state), best: state.dayBest, grade, discovered: discovered(state) };
  state.mode = 'dayend';
  sfx.fanfare();
}
function nextDay(state) {
  // The shop buys whatever is left in the basket overnight.
  const leftover = basketValue(state);
  if (leftover > 0) { state.coins += leftover; state.totalEarned += leftover; state.basket = []; }
  state.day += 1;
  state.minutes = DAY_START + 20;
  state.dayValue = 0; state.dayCatches = 0; state.dayBest = null; state.summary = null;
  state.weather = ['sun', 'breeze', 'mist', 'rain'][(state.rng() * 4) | 0];
  state.weatherTimer = 80;
  if (state.worms < 5) state.worms = 5;   // the cove provides, a little
  state.mode = 'idle';
  banner(state, `DAY ${state.day}`, 'A new tide, a new sky. The log remembers everything.', '#ffd166');
  say(state, leftover > 0 ? `Yesterday's basket sold overnight for ${leftover} coins.` : 'Dawn again. The water is glass.');
}

// ---------- the tick ----------
export function update(state, dt, holding) {
  state.time += dt;
  if (state.message) { state.message.t -= dt; if (state.message.t <= 0) state.message = null; }
  if (state.banner) { state.banner.t -= dt; if (state.banner.t <= 0) state.banner = null; }

  for (const p of state.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const r of state.ripples) { r.r += 46 * dt; r.life -= dt * 0.8; }
  state.ripples = state.ripples.filter((r) => r.life > 0);
  for (const s of state.shadows) {
    s.x += s.dir * s.speed * dt; s.wob += dt * 2;
    if (s.x < 330) s.dir = 1; if (s.x > 1240) s.dir = -1;
  }
  for (const b of state.birds) { b.x += b.speed * dt; b.flap += dt * 9; if (b.x > 1340) { b.x = -60; b.y = 60 + state.rng() * 140; } }
  if (state.weather === 'rain' && state.rng() < 0.5) {
    state.ripples.push({ x: 340 + state.rng() * 900, y: 444 + state.rng() * 30, r: 2, life: 0.55 });
  }

  const paused = ['title', 'log', 'shop', 'dayend'].includes(state.mode);
  if (!paused) {
    state.minutes += dt * ((DAY_END - DAY_START) / DAY_SECONDS);
    state.weatherTimer -= dt;
    if (state.weatherTimer <= 0) {
      state.weatherTimer = 70 + state.rng() * 50;
      const next = ['sun', 'sun', 'breeze', 'breeze', 'mist', 'rain'][(state.rng() * 6) | 0];
      if (next !== state.weather) {
        state.weather = next;
        say(state, `The sky turns: ${WEATHERS[next].label.toLowerCase()} over the cove.`, '#cfe8ff', 2.8);
      }
    }
    if (state.minutes >= DAY_END && ['idle', 'waiting', 'charging'].includes(state.mode)) {
      state.bobber = null; state.wait = null;
      endDay(state);
      return;
    }
  }

  switch (state.mode) {
    case 'charging': {
      state.power += state.powerDir * dt * 95;
      if (state.power >= 100) { state.power = 100; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      if (!holding) throwCast(state);
      break;
    }
    case 'casting': {
      state.cast.t += dt;
      if (state.cast.t >= state.cast.dur) landCast(state);
      break;
    }
    case 'waiting': {
      state.wait.t += dt;
      if (!state.wait.nibbled && state.wait.t >= state.wait.nibbleAt) {
        state.wait.nibbled = true;
        state.ripples.push({ x: state.bobber.x, y: 444, r: 3, life: 0.8 });
        sfx.nibble();
        say(state, 'A nibble… not yet. Wait for the plunge!', '#cfe8ff', 1.6);
      }
      if (state.wait.t >= state.wait.biteAt) startBite(state);
      break;
    }
    case 'bite': {
      state.wait.windowLeft -= dt;
      if (state.wait.windowLeft <= 0) {
        state.mode = 'idle'; state.bobber = null; state.wait = null; state.streak = 0;
        say(state, 'It spat the hook and left. The bobber bobs, innocent.', '#ffb3a0');
        sfx.escape();
      }
      break;
    }
    case 'fighting': updateFight(state, dt, holding); break;
    default: break;
  }
}

function updateFight(state, dt, holding) {
  const f = state.fish;
  const sp = f.species;
  f.fightT += dt;
  const tired = f.stamina <= 0;
  const limit = 100 + state.lineTier * 20;

  // The fish's temper: calm, a telegraphed shudder, then the surge.
  f.surgeT -= dt;
  if (f.surgeT <= 0) {
    if (f.surgePhase === 'calm') { f.surgePhase = 'warn'; f.surgeT = 0.45; }
    else if (f.surgePhase === 'warn') {
      f.surgePhase = 'surge'; f.surgeT = (0.65 + state.rng() * 0.55) * (tired ? 0.55 : 1);
      splash(state, f.x, 442, 12);
    } else { f.surgePhase = 'calm'; f.surgeT = (1.1 + state.rng() * 1.5) / (0.6 + sp.surge * 0.55); }
  }
  const surging = f.surgePhase === 'surge';

  if (holding) {
    const reelRate = (0.055 + state.rodTier * 0.018) * (tired ? 1.9 : 1) * (surging ? 0.25 : 1);
    f.dist -= reelRate * dt * (f.tension > 82 ? 0.45 : 1);
    f.tension += (24 + sp.strength * 17) * (surging ? 1.85 : 1) * (tired ? 0.55 : 1) * dt;
    if (f.tension >= 32 && f.tension <= 80) f.stamina -= dt * (0.16 + state.rodTier * 0.03);
    state.reelTick -= dt;
    if (state.reelTick <= 0) { state.reelTick = 0.09; sfx.reel(); }
  } else {
    f.tension -= 42 * dt;
    if (surging && !tired) f.dist += 0.028 * sp.strength * dt;   // it steals line back
    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 0.012);
  }
  f.tension = Math.max(0, f.tension);
  if (f.tension > 68) {
    state.creakTick -= dt;
    if (state.creakTick <= 0) { state.creakTick = 0.16; sfx.creak(f.tension); }
  }
  f.dart = Math.sin(state.time * (surging ? 13 : 5)) * (surging ? 16 : 6);
  f.x = 400 + f.dist * 720 + f.dart;
  f.y = 492 + Math.sin(state.time * 1.7) * 26 + (1 - f.dist) * -18;
  if (state.rng() < dt * (surging ? 7 : 1.6)) splash(state, f.x, 442, 5);

  if (f.tension >= limit) { loseFish(state, 'snap'); return; }
  if (f.fightT > 50) { loseFish(state, 'escape'); return; }
  if (f.dist <= 0.015) landFish(state);
}

// ---------- screenshot staging: real state, posed for the camera ----------
export function stageShot(state, name) {
  state.started = true;
  // A day's worth of history so HUD, log and shop all have something to say.
  const history = [
    ['sunperch', 0.62], ['carp', 2.1], ['trout', 1.15], ['bass', 2.8],
    ['koi', 3.4], ['minnow', 0.18], ['sunperch', 0.44], ['eel', 1.6],
  ];
  for (const [id, weight] of history) {
    const sp = SPECIES.find((s) => s.id === id);
    const value = Math.max(2, Math.round(sp.price * Math.pow(weight, 0.72) * 0.55));
    const entry = state.log[id] ?? { count: 0, best: 0, totalValue: 0 };
    entry.count += 1; entry.best = Math.max(entry.best, weight); entry.totalValue += value;
    state.log[id] = entry;
    state.basket.push({ species: sp, weight, value, trophy: false, perfect: false, isNew: false, day: 1, when: 600 });
    state.dayValue += value; state.dayCatches += 1; state.totalCatches += 1;
  }
  state.coins = 186; state.worms = 9; state.glow = 3; state.useGlow = true;
  state.rodTier = 1; state.lantern = true; state.streak = 3;

  if (name === 'wait') {
    state.minutes = 7 * 60 + 12; state.weather = 'mist';
    state.mode = 'waiting';
    state.bobber = { x: 905, y: 442, depth: 0.64 };
    state.wait = { t: 2, biteAt: 9, nibbleAt: 1, nibbled: true, depth: 0.64, glowUsed: true };
    say(state, 'A nibble… not yet. Wait for the plunge!', '#cfe8ff', 99);
  } else if (name === 'caught') {
    state.minutes = 18 * 60 + 42; state.weather = 'breeze';
    const sp = SPECIES.find((s) => s.id === 'koi');
    state.lastCatch = { species: sp, weight: 4.62, value: 236, trophy: true, perfect: true, isNew: true, day: 1, when: state.minutes };
    state.mode = 'caught';
    banner(state, 'NEW SPECIES!', `Lantern Koi joins your catch log (${discovered(state)}/${SPECIES.length})`, '#8fd0a8');
    state.banner.t = 99;
    say(state, 'Lantern Koi in the basket — worth 236 coins.', '#ffe9b8', 99);
  } else if (name === 'log') {
    state.minutes = 20 * 60 + 5; state.weather = 'sun';
    state.mode = 'log'; state.returnMode = 'idle';
  } else { // cover: dusk, a koi on the line, tension singing
    state.minutes = 18 * 60 + 47; state.weather = 'breeze';
    const sp = SPECIES.find((s) => s.id === 'koi');
    state.fish = {
      species: sp, weight: 4.62, value: 236, trophy: true, perfect: true,
      dist: 0.42, x: 400 + 0.42 * 720, y: 500, stamina: 0.55, maxStamina: 1.5,
      tension: 71, surgePhase: 'surge', surgeT: 0.8, fightT: 9, dart: 10,
    };
    state.mode = 'fighting';
    banner(state, 'PERFECT HOOK!', '3 in a row — the cove approves', '#ffd166');
    state.banner.t = 99;
    say(state, 'Fish on! Hold to reel — ease off when it surges!', '#ffe9b8', 99);
    splash(state, state.fish.x, 442, 26);
    sparkle(state, state.fish.x, 430, 14);
  }
  state.message && (state.message.t = 99);
}
