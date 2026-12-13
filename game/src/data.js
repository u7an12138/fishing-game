// Lantern Cove — the cove's fish, weather and dockside shop catalogue.
// Every species has its own hours, weather taste, temper on the line and price,
// so when and how far you cast genuinely changes what comes up.

export const W = 1280;
export const H = 720;
export const WATER_Y = 438;          // the waterline
export const DOCK_X = 268;           // where the angler stands
export const DAY_START = 6 * 60;     // 06:00, in game minutes
export const DAY_END = 22 * 60;      // 22:00 — the lanterns go out
export const DAY_SECONDS = 420;      // one real day at the cove: seven minutes

// phase: 'dawn' | 'day' | 'dusk' | 'night' — when the species feeds best.
// weather: the sky it loves most ('any' = no strong opinion).
// depth: 0 = hugs the dock shallows, 1 = only far, deep casts reach it.
// strength: how hard it pulls; surge: how violently it runs; stamina: how long.
export const SPECIES = [
  { id: 'minnow',  name: 'Reed Minnow',    latin: 'Phoxinus ripae',     rarity: 1, weight: [0.05, 0.3],  price: 14,  phase: 'day',   weather: 'any',   depth: 0.05, strength: 0.25, surge: 0.3, stamina: 0.5, body: '#9fc6d8', belly: '#e8f4f2', fin: '#5e93a8', pattern: 'stripe',  blurb: 'A silver flicker between the reeds. Small, brave, and always first to breakfast.' },
  { id: 'sunperch',name: 'Sunperch',       latin: 'Perca solis',        rarity: 1, weight: [0.2, 0.9],   price: 22,  phase: 'day',   weather: 'sun',   depth: 0.2,  strength: 0.4,  surge: 0.5, stamina: 0.7, body: '#e8a13c', belly: '#ffe3ae', fin: '#c96a2e', pattern: 'bands',   blurb: 'Wears the afternoon on its flank and fights like it owns the warm shallows.' },
  { id: 'carp',    name: 'Copper Carp',    latin: 'Cyprinus cuprum',    rarity: 2, weight: [0.8, 3.4],   price: 26,  phase: 'dawn',  weather: 'any',   depth: 0.35, strength: 0.65, surge: 0.45, stamina: 1.3, body: '#b87333', belly: '#f0c297', fin: '#7d4a21', pattern: 'scales',  blurb: 'An old coin of a fish, polished by years of slow laps around the dock posts.' },
  { id: 'trout',   name: 'Pearl Trout',    latin: 'Salmo margarita',    rarity: 2, weight: [0.4, 1.8],   price: 48,  phase: 'dawn',  weather: 'mist',  depth: 0.5,  strength: 0.6,  surge: 0.9, stamina: 0.9, body: '#c9d6dd', belly: '#fdf6ec', fin: '#8fa9b5', pattern: 'spots',   blurb: 'Leaps at first light through the mist, scattering pearls of spray.' },
  { id: 'bass',    name: 'Storm Bass',     latin: 'Dicentrarchus procella', rarity: 3, weight: [0.9, 4.2], price: 44, phase: 'dusk', weather: 'rain',  depth: 0.55, strength: 0.85, surge: 1.0, stamina: 1.2, body: '#4c6b5d', belly: '#cfe0d2', fin: '#2e463c', pattern: 'stripe',  blurb: 'Only truly awake when rain stipples the cove. It hits like a dropped bucket.' },
  { id: 'eel',     name: 'Mist Eel',       latin: 'Anguilla nebulae',   rarity: 3, weight: [0.5, 2.6],   price: 62,  phase: 'night', weather: 'mist',  depth: 0.6,  strength: 0.7,  surge: 0.7, stamina: 1.5, body: '#5b6e8c', belly: '#b9c7dd', fin: '#39496a', pattern: 'plain',   blurb: 'A ribbon of fog that learned to swim. It ties knots in careless lines.' },
  { id: 'koi',     name: 'Lantern Koi',    latin: 'Cyprinus lucerna',   rarity: 4, weight: [1.2, 5.0],   price: 95,  phase: 'dusk',  weather: 'any',   depth: 0.65, strength: 0.8,  surge: 0.6, stamina: 1.6, body: '#f4f0e6', belly: '#ffffff', fin: '#e4572e', pattern: 'patches', blurb: 'White as paper, patched with ember orange. The dock lanterns are lit in its honour.' },
  { id: 'pike',    name: 'Ember Pike',     latin: 'Esox favilla',       rarity: 4, weight: [1.5, 6.5],   price: 78,  phase: 'day',   weather: 'breeze',depth: 0.7,  strength: 1.05, surge: 1.25, stamina: 1.1, body: '#6d7c4f', belly: '#e6e3c3', fin: '#a33b20', pattern: 'spots',   blurb: 'A green torpedo with a furnace for a tail. Give it line or lose the lure.' },
  { id: 'catfish', name: 'Moon Catfish',   latin: 'Silurus lunae',      rarity: 4, weight: [2.0, 9.0],   price: 70,  phase: 'night', weather: 'any',   depth: 0.75, strength: 1.1,  surge: 0.55, stamina: 2.0, body: '#46536e', belly: '#aebad2', fin: '#2c3752', pattern: 'plain',   blurb: 'Whiskers first, it patrols the moon-road on the water and swallows baits whole.' },
  { id: 'tetra',   name: 'Glass Tetra',    latin: 'Pristella vitrea',   rarity: 5, weight: [0.03, 0.12], price: 420, phase: 'night', weather: 'sun',   depth: 0.85, strength: 0.35, surge: 1.4, stamina: 0.45, body: '#bfe8ea', belly: '#ffffff', fin: '#7fd4d9', pattern: 'stripe',  blurb: 'Almost not there at all — a heartbeat in a glass envelope. Collectors weep for it.' },
  { id: 'turtle',  name: 'Old Mossback',   latin: 'Testudo musci',      rarity: 5, weight: [3.0, 11.0],  price: 130, phase: 'day',   weather: 'rain',  depth: 0.8,  strength: 1.25, surge: 0.35, stamina: 2.4, body: '#5f7052', belly: '#d8dcb8', fin: '#44543c', pattern: 'shell',   blurb: 'Not a fish, strictly. The cove\'s oldest resident, wearing a garden on its back.' },
  { id: 'sturgeon',name: 'Abyss Sturgeon', latin: 'Acipenser abyssi',   rarity: 6, weight: [6.0, 24.0],  price: 160, phase: 'night', weather: 'rain',  depth: 0.95, strength: 1.5,  surge: 1.1, stamina: 2.8, body: '#33404f', belly: '#93a5b5', fin: '#1d2833', pattern: 'scales',  blurb: 'Armoured, ancient, and only rumoured — until the night your line starts to sing.' },
];

export const RARITY_LABEL = ['', 'Common', 'Uncommon', 'Rare', 'Very rare', 'Legendary', 'Mythic'];
export const RARITY_COLOR = ['', '#b8c7c2', '#8fd0a8', '#6fb7e8', '#c39bf0', '#f2c14e', '#ff7a59'];

export const WEATHERS = {
  sun:    { label: 'Sunny',   icon: '☀', bite: 1.0,  rare: 1.0 },
  breeze: { label: 'Breezy',  icon: '≋', bite: 1.15, rare: 1.1 },
  mist:   { label: 'Misty',   icon: '≡', bite: 0.9,  rare: 1.35 },
  rain:   { label: 'Rain',    icon: '☂', bite: 1.3,  rare: 1.2 },
};

// The dockside shop. Rods and line are one-off tiers; worms and glow-bait are
// consumables; the lantern and charm are permanent cove magic.
export const SHOP = [
  { id: 'worms',   name: 'Tin of worms ×10',   price: 12,  desc: 'Every cast eats one worm.',            kind: 'consumable' },
  { id: 'glowbait',name: 'Glow-bait ×5',       price: 45,  desc: 'Bites come faster; rarer fish notice.', kind: 'consumable' },
  { id: 'rod1',    name: 'Willow rod',         price: 90,  desc: 'Wider hook window, stronger reel.',     kind: 'rod', tier: 1 },
  { id: 'rod2',    name: 'Carbon lantern rod', price: 240, desc: 'Widest hook window, fastest reel.',     kind: 'rod', tier: 2 },
  { id: 'line1',   name: 'Braided line',       price: 80,  desc: 'Tension can climb higher before snapping.', kind: 'line', tier: 1 },
  { id: 'line2',   name: 'Moon-silk line',     price: 220, desc: 'Nearly unbreakable. Nearly.',           kind: 'line', tier: 2 },
  { id: 'lantern', name: 'Cove lantern',       price: 150, desc: 'Night fish gather to your light.',      kind: 'charm' },
  { id: 'charm',   name: 'Kingfisher charm',   price: 180, desc: 'A luckier cove: rare fish +40%.',       kind: 'charm' },
];

export const ROD_NAMES = ['Bamboo pole', 'Willow rod', 'Carbon lantern rod'];
export const LINE_NAMES = ['Twine line', 'Braided line', 'Moon-silk line'];

// Deterministic RNG so screenshot scenes (and curious players) can seed a day.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function phaseOf(minutes) {
  if (minutes < 8 * 60) return 'dawn';
  if (minutes < 17.5 * 60) return 'day';
  if (minutes < 19.5 * 60) return 'dusk';
  return 'night';
}

export function clockLabel(minutes) {
  const m = Math.floor(minutes);
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}
