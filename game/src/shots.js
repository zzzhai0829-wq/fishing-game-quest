// Deterministic screenshot scenes: ?shot=cover|start|bite|catch&seed=7
// Freezes the game in a composed state so the same URL always renders the
// same frame (seeded shadows, fixed score/dex/last catch).
import { S, seedShadows, refreshHud, showCard, hideCard } from './game.js';
import { FISH, RARITIES } from './data.js';
import { makeRng } from './rng.js';
import { WATER_Y } from './render.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || 7);

const fishById = (id) => FISH.find((f) => f.id === id);

function dexOf(ids) {
  const dex = {};
  ids.forEach((id, i) => { dex[id] = 1 + (i % 3); });
  return dex;
}

if (shot) {
  S.frozen = true;
  S.rng = makeRng(seed);
  seedShadows(makeRng(seed));
  hideCard();

  if (shot === 'start') {
    // Dawn at Willow Pond, title card up.
    S.spotIdx = 0; S.timeIdx = 0; S.phase = 'idle';
    S.score = 0; S.streak = 0; S.dex = {}; S.lastCatch = null;
    showCard(
      '<div class="card-rarity" style="color:#ffd54f">🌕 MOONLIT CATCH</div>' +
      '<div class="card-fish">Cast. Strike. Reel.</div>' +
      '<div class="card-stats">Three gates stand between you and every fish:<br>' +
      'a gold-zone cast, a split-second strike, a tension duel.</div>' +
      '<div class="card-hint">Hold Space / press &amp; hold to charge your first cast</div>');
  } else if (shot === 'bite') {
    // Noon at Coral Pier, the strike moment.
    S.spotIdx = 1; S.timeIdx = 1; S.phase = 'bite';
    S.score = 1240; S.streak = 2;
    S.dex = dexOf(['perch', 'carp', 'sardine', 'mullet', 'snapper', 'mackerel']);
    S.lastCatch = { fish: fishById('snapper'), kg: 3.4, points: 99 };
    S.hooked = { fish: fishById('tuna'), kg: 18.2, perfect: false };
    S.bobberX = 668;
    S.power = 74;
  } else if (shot === 'catch') {
    // Dusk catch card: an epic Bluefin Tuna.
    S.spotIdx = 1; S.timeIdx = 2; S.phase = 'caught';
    S.score = 2180; S.streak = 3;
    S.dex = dexOf(['perch', 'carp', 'sunfish', 'sardine', 'mullet', 'snapper', 'mackerel', 'tuna']);
    const tuna = fishById('tuna');
    S.hooked = { fish: tuna, kg: 24.6, perfect: true };
    S.lastCatch = { fish: tuna, kg: 24.6, points: 612 };
    S.fishX = 330; S.fishY = WATER_Y - 26; S.fishAngle = -0.35;
    S.tension = 58; S.progress = 100; S.power = 79;
    showCard(
      `<div class="card-rarity" style="color:${RARITIES.epic.color}">EPIC · PERFECT CAST</div>` +
      '<div class="card-fish">Bluefin Tuna</div>' +
      '<div class="card-stats">24.6 kg &nbsp;·&nbsp; <b>+612</b> points &nbsp;·&nbsp; streak ×3</div>' +
      '<div class="card-hint">Press Space / tap to cast again</div>');
  } else if (shot === 'cover') {
    // Night at the Moonlit Deep, mid-duel with the Pale Leviathan leaping.
    S.spotIdx = 2; S.timeIdx = 3; S.phase = 'reeling';
    S.score = 3460; S.streak = 4;
    S.dex = dexOf(['perch', 'carp', 'sunfish', 'pike', 'sardine', 'mullet',
      'snapper', 'mackerel', 'herring', 'ray', 'moonfish']);
    S.lastCatch = { fish: fishById('moonfish'), kg: 12.8, points: 714 };
    S.hooked = { fish: fishById('leviathan'), kg: 96.4, perfect: true };
    S.bobberX = 812;
    S.fishX = 606; S.fishY = WATER_Y - 74; S.fishAngle = -0.42;
    S.tension = 58; S.progress = 72; S.power = 81;
    S.banner = 'The Pale Leviathan!';
    S.bannerColor = '#ffd54f';
    S.bannerT = 99;
  }
  refreshHud();
}
