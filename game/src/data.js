// Moonlit Catch — data tables: spots, times of day, the 18 fish, and the
// rarity-weighted draw + scoring rules. Everything game-balance lives here.
import { pickWeighted } from './rng.js';

export const RARITIES = {
  common:    { label: 'Common',    color: '#b8c7d9', baseWeight: 100, biteWindow: 0.88, fight: 1.0 },
  rare:      { label: 'Rare',      color: '#4fc3f7', baseWeight: 32,  biteWindow: 0.78, fight: 0.86 },
  epic:      { label: 'Epic',      color: '#ba68c8', baseWeight: 9,   biteWindow: 0.70, fight: 0.72 },
  legendary: { label: 'Legendary', color: '#ffd54f', baseWeight: 1.4, biteWindow: 0.62, fight: 0.58 },
};

export const SPOTS = [
  { id: 'pond', name: 'Willow Pond', sub: '柳塘 · calm shallows',
    blurb: 'Gentle water under the willows. Easy fish, and one golden legend of the pond.' },
  { id: 'pier', name: 'Coral Pier', sub: '珊瑚码头 · lighthouse',
    blurb: 'Salt spray by the lighthouse. Fast pelagics run the coral drop-off.' },
  { id: 'deep', name: 'Moonlit Deep', sub: '月下深渊 · open dark',
    blurb: 'Black water under a full moon. Things down there glow back.' },
];

// One cast advances the clock one step. Dawn, dusk and night stir the rare fish.
export const TIMES = [
  { id: 'dawn',  name: 'Dawn',  icon: '🌅', rareBonus: 1.4 },
  { id: 'noon',  name: 'Noon',  icon: '☀️', rareBonus: 1.0 },
  { id: 'dusk',  name: 'Dusk',  icon: '🌇', rareBonus: 1.6 },
  { id: 'night', name: 'Night', icon: '🌙', rareBonus: 2.2 },
];

// feature flags drive the procedural fish painter in render.js:
// stripes / whiskers / spear / lantern / glow / spots / long
export const FISH = [
  // Willow Pond
  { id: 'perch',    name: 'Willow Perch',    spot: 'pond', rarity: 'common', kg: [0.2, 1.4],  base: 40,  body: '#7fae5a', belly: '#d8e6b0', fin: '#4e7a3a', stripes: true },
  { id: 'carp',     name: 'Pond Carp',       spot: 'pond', rarity: 'common', kg: [0.8, 6.5],  base: 55,  body: '#b0894f', belly: '#e8d3a8', fin: '#7d5c30', whiskers: true },
  { id: 'sunfish',  name: 'Lotus Sunfish',   spot: 'pond', rarity: 'common', kg: [0.1, 0.9],  base: 45,  body: '#e0a458', belly: '#f7e3b8', fin: '#b9742f', spots: true },
  { id: 'pike',     name: 'Reed Pike',       spot: 'pond', rarity: 'rare',   kg: [1.5, 9.0],  base: 140, body: '#5d8a6a', belly: '#cfdcc0', fin: '#3c5f47', long: true, spots: true },
  { id: 'eel',      name: 'Moonshadow Eel',  spot: 'pond', rarity: 'rare',   kg: [0.6, 4.2],  base: 160, body: '#4a5570', belly: '#9aa7c4', fin: '#2e3648', long: true },
  { id: 'koi',      name: 'Golden Koi',      spot: 'pond', rarity: 'epic',   kg: [1.0, 7.5],  base: 420, body: '#f2b63c', belly: '#ffe9b0', fin: '#d98a1f', whiskers: true, glow: true },
  // Coral Pier
  { id: 'sardine',  name: 'Harbor Sardine',  spot: 'pier', rarity: 'common', kg: [0.05, 0.4], base: 35,  body: '#9fb6c9', belly: '#eef4f8', fin: '#6d8aa3' },
  { id: 'mullet',   name: 'Dockside Mullet', spot: 'pier', rarity: 'common', kg: [0.4, 3.0],  base: 50,  body: '#8a9a8b', belly: '#dde5d8', fin: '#5c6e5d', stripes: true },
  { id: 'snapper',  name: 'Coral Snapper',   spot: 'pier', rarity: 'common', kg: [0.6, 5.5],  base: 65,  body: '#d96f5a', belly: '#f6cdb4', fin: '#a84a38', spots: true },
  { id: 'mackerel', name: 'Striped Mackerel',spot: 'pier', rarity: 'rare',   kg: [0.5, 3.8],  base: 150, body: '#3f7fae', belly: '#d9ecf5', fin: '#2a5a80', stripes: true },
  { id: 'tuna',     name: 'Bluefin Tuna',    spot: 'pier', rarity: 'epic',   kg: [8, 42],     base: 480, body: '#2e5f8a', belly: '#cfe3ef', fin: '#1d4262', stripes: true },
  { id: 'marlin',   name: 'Spear Marlin',    spot: 'pier', rarity: 'legendary', kg: [25, 90], base: 1100, body: '#35507e', belly: '#bcd2ea', fin: '#22365a', spear: true, stripes: true },
  // Moonlit Deep
  { id: 'herring',  name: 'Midnight Herring',spot: 'deep', rarity: 'common', kg: [0.1, 0.8],  base: 45,  body: '#6d7fa8', belly: '#cdd8ee', fin: '#47567c' },
  { id: 'ray',      name: 'Starfall Ray',    spot: 'deep', rarity: 'rare',   kg: [2, 18],     base: 190, body: '#4b4e7a', belly: '#aab0d8', fin: '#33365c', spots: true, glow: true },
  { id: 'moray',    name: 'Velvet Moray',    spot: 'deep', rarity: 'rare',   kg: [1, 11],     base: 175, body: '#5a4a72', belly: '#b3a4cc', fin: '#3d3052', long: true },
  { id: 'angler',   name: 'Lantern Angler',  spot: 'deep', rarity: 'epic',   kg: [1.5, 14],   base: 520, body: '#3a3f5e', belly: '#8b93b8', fin: '#262a42', lantern: true, glow: true },
  { id: 'moonfish', name: 'Moonfish',        spot: 'deep', rarity: 'epic',   kg: [3, 26],     base: 560, body: '#c9d4e8', belly: '#f4f8ff', fin: '#93a7c9', glow: true, spots: true },
  { id: 'leviathan',name: 'The Pale Leviathan', spot: 'deep', rarity: 'legendary', kg: [40, 160], base: 1400, body: '#dfe6ee', belly: '#ffffff', fin: '#a9b8c9', long: true, glow: true },
];

// The pond's Golden Koi is its ceiling; legendaries live at the pier and deep.
// 18 fish total, six per spot.

export function poolFor(spotId) {
  return FISH.filter((f) => f.spot === spotId);
}

// Draw the fish that will bite. `power` is the cast power 0..100; the gold
// zone 68..88 is a perfect deep-water cast. A shallow cast (<40) mostly
// stirs up small common fish.
export function drawFish(rng, spotId, timeIdx, power) {
  const pool = poolFor(spotId);
  const perfect = power >= 68 && power <= 88;
  const shallow = power < 40;
  const timeBonus = TIMES[timeIdx].rareBonus;
  const weights = pool.map((f) => {
    let w = RARITIES[f.rarity].baseWeight;
    if (f.rarity !== 'common') {
      w *= timeBonus;
      if (perfect) w *= f.rarity === 'legendary' ? 5 : f.rarity === 'epic' ? 3 : 1.8;
      if (shallow) w *= 0.12;
    } else if (shallow) {
      w *= 1.6;
    }
    return w;
  });
  const fish = pool[pickWeighted(rng, weights)];
  // Big individuals are rare: weight skews toward the small end.
  const t = Math.pow(rng(), 2.2);
  const kg = fish.kg[0] + (fish.kg[1] - fish.kg[0]) * t;
  return { fish, kg: Math.round(kg * 10) / 10, perfect };
}

// Score = base + size bonus + streak bonus + perfect-cast bonus.
export function scoreCatch(fish, kg, streak, perfect) {
  const sizeBonus = Math.round(kg * (fish.rarity === 'legendary' ? 6 : fish.rarity === 'epic' ? 8 : 10));
  return fish.base + sizeBonus + streak * 15 + (perfect ? 50 : 0);
}
