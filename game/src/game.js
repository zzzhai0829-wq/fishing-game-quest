// Moonlit Catch — game state machine and input.
// One catch, three gates: cast timing -> bite reaction -> tension duel.
import { SPOTS, TIMES, FISH, RARITIES, drawFish, scoreCatch } from './data.js';
import { drawScene, W, H, WATER_Y } from './render.js';
import { makeRng, clamp, lerp } from './rng.js';
import { sfx, setMuted, isMuted } from './audio.js';

const $ = (id) => document.getElementById(id);
const canvas = $('scene');
const ctx = canvas.getContext('2d');
canvas.width = W;
canvas.height = H;

const SAVE_KEY = 'moonlit-catch-v1';
function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* private mode etc. — play without saving */ }
  return { best: 0, biggest: null, dex: {} };
}
const save = loadSave();
function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* ignore */ }
}

export const S = {
  phase: 'idle',            // idle | charging | casting | waiting | bite | reeling | caught
  spotIdx: 0,
  timeIdx: 0,
  get spotId() { return SPOTS[this.spotIdx].id; },
  get timeId() { return TIMES[this.timeIdx].id; },
  power: 0, powerDir: 1,
  castT: 0, bobberX: 640,
  hooked: null,             // { fish, kg, perfect }
  biteLeft: 0, waitLeft: 0, nibbleAt: 0, nibblePulse: 0,
  tension: 0, progress: 0, holding: false,
  surgeIn: 0, surgeLeft: 0, slackLeft: 2.4,
  fishX: 640, fishY: WATER_Y + 46, fishAngle: 0,
  score: 0, streak: 0,
  dex: { ...save.dex },
  best: save.best || 0,
  biggest: save.biggest || null,
  lastCatch: null,
  banner: '', bannerT: 0, bannerColor: '#fff',
  particles: [],
  shadows: [],
  rng: makeRng((Date.now() % 2147483647) || 7),
  frozen: false,            // screenshot scenes freeze the clock
};

export function seedShadows(rng) {
  S.shadows = Array.from({ length: 6 }, () => ({
    x: 340 + rng() * 560,
    y: WATER_Y + 44 + rng() * 150,
    len: 56 + rng() * 90,
    speed: 0.16 + rng() * 0.22,
    phase: rng() * 6.28,
  }));
}
seedShadows(S.rng);

function banner(text, color = '#ffffff') {
  S.banner = text;
  S.bannerColor = color;
  S.bannerT = 2.2;
}

function splash(x, y, n, color = 'rgba(220,240,255,0.9)') {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 190,
      vy: -60 - Math.random() * 170,
      r: 1.6 + Math.random() * 2.8,
      life: 0.55 + Math.random() * 0.5,
      color,
    });
  }
}

const MESSAGES = {
  idle: 'Hold to charge your cast — release in the gold zone (68–88) for a perfect deep-water throw.',
  charging: 'Release in the gold zone!',
  casting: '…',
  waiting: 'Watch the bobber. Nibbles are just teasing — strike only on the big bite!',
  bite: 'STRIKE! Press now!',
  reeling: 'Hold to reel, release to ease off. Keep tension in the green — and let go when it surges!',
  caught: 'Press to cast again.',
};

export function refreshHud() {
  $('score').textContent = S.score;
  $('best').textContent = Math.max(S.best, S.score);
  $('streak').textContent = S.streak > 1 ? `🔥 ×${S.streak}` : '—';
  const dexCount = Object.keys(S.dex).length;
  $('dexCount').textContent = `${dexCount}/${FISH.length}`;
  $('clock').textContent = `${TIMES[S.timeIdx].icon} ${TIMES[S.timeIdx].name}`;
  $('spotName').textContent = SPOTS[S.spotIdx].name;
  $('message').textContent = MESSAGES[S.phase] || '';
  $('powerFill').style.width = `${S.power}%`;
  $('tensionFill').style.width = `${S.tension}%`;
  $('tensionFill').style.background =
    S.tension >= 100 ? '#e53935' : S.tension >= 35 && S.tension <= 75 ? '#66bb6a'
    : S.tension > 75 ? '#ffb300' : '#78909c';
  $('progressFill').style.width = `${S.progress}%`;
  $('slackWarn').style.opacity = S.phase === 'reeling' && S.tension < 10 ? '1' : '0';
  document.querySelectorAll('.spot-btn').forEach((b, i) =>
    b.classList.toggle('active', i === S.spotIdx));
  if (S.lastCatch) {
    const { fish, kg, points } = S.lastCatch;
    $('lastCatch').innerHTML =
      `<span style="color:${RARITIES[fish.rarity].color}">●</span> <b>${fish.name}</b><br>` +
      `${kg.toFixed(1)} kg · +${points} pts`;
  }
  document.querySelectorAll('.dex-cell').forEach((cell) => {
    const id = cell.dataset.fish;
    const got = S.dex[id] || 0;
    cell.classList.toggle('got', got > 0);
    cell.querySelector('.dex-name').textContent =
      got > 0 ? FISH.find((f) => f.id === id).name : '???';
    cell.querySelector('.dex-count').textContent = got > 0 ? `×${got}` : '';
  });
}

function buildDex() {
  const grid = $('dexGrid');
  grid.innerHTML = '';
  for (const fish of FISH) {
    const cell = document.createElement('div');
    cell.className = 'dex-cell';
    cell.dataset.fish = fish.id;
    cell.style.borderColor = RARITIES[fish.rarity].color;
    cell.innerHTML = `<span class="dex-dot" style="background:${fish.body}"></span>` +
      `<span class="dex-name">???</span><span class="dex-count"></span>`;
    grid.appendChild(cell);
  }
}
buildDex();

export function showCard(html) {
  $('cardBody').innerHTML = html;
  $('card').classList.add('show');
}
export function hideCard() { $('card').classList.remove('show'); }

function endAttempt() {
  // Every cast moves the clock one step: dawn -> noon -> dusk -> night.
  S.timeIdx = (S.timeIdx + 1) % TIMES.length;
  S.phase = 'idle';
  S.power = 0;
  S.tension = 0;
  S.progress = 0;
  S.hooked = null;
  refreshHud();
}

function fail(text) {
  S.streak = 0;
  banner(text, '#ffab91');
  endAttempt();
}

function startCharge() {
  hideCard();
  S.phase = 'charging';
  S.power = 0;
  S.powerDir = 1;
  refreshHud();
}

function releaseCast() {
  const power = S.power;
  S.hooked = drawFish(S.rng, S.spotId, S.timeIdx, power);
  S.bobberX = clamp(430 + power * 4.6, 470, 884);
  S.castT = 0;
  S.phase = 'casting';
  sfx.cast();
  if (S.hooked.perfect) {
    banner('PERFECT CAST! +50', '#ffd54f');
    sfx.perfect();
  } else if (power < 40) {
    banner('Shallow cast…', '#b0bec5');
  }
  refreshHud();
}

function landCast() {
  S.phase = 'waiting';
  const wait = 2.2 + S.rng() * 3.3 - (S.hooked.perfect ? 0.7 : 0);
  S.waitLeft = Math.max(1.2, wait);
  S.nibbleAt = 0.7 + S.rng() * 1.2;
  splash(S.bobberX, WATER_Y + 6, 16);
  sfx.splash();
  refreshHud();
}

function hookFish() {
  S.phase = 'reeling';
  S.tension = 42;
  S.progress = 6;
  S.slackLeft = 2.4;
  S.surgeIn = 1.6 + S.rng() * 1.4;
  S.surgeLeft = 0;
  S.fishX = S.bobberX;
  S.fishY = WATER_Y + 46;
  splash(S.bobberX, WATER_Y + 8, 22);
  banner('HOOKED!', '#a5d6a7');
  refreshHud();
}

function landFish() {
  const { fish, kg, perfect } = S.hooked;
  const points = scoreCatch(fish, kg, S.streak, perfect);
  S.score += points;
  S.streak += 1;
  S.dex[fish.id] = (S.dex[fish.id] || 0) + 1;
  S.lastCatch = { fish, kg, points };
  if (S.score > S.best) S.best = S.score;
  if (!S.biggest || kg > S.biggest.kg) S.biggest = { name: fish.name, kg };
  save.best = S.best;
  save.biggest = S.biggest;
  save.dex = { ...S.dex };
  persist();
  S.phase = 'caught';
  S.fishX = 330;
  S.fishY = WATER_Y - 26;
  S.fishAngle = -0.35;
  splash(330, WATER_Y + 10, 30, 'rgba(255,236,170,0.95)');
  sfx.catch(fish.rarity);
  const r = RARITIES[fish.rarity];
  showCard(
    `<div class="card-rarity" style="color:${r.color}">${r.label.toUpperCase()}${perfect ? ' · PERFECT CAST' : ''}</div>` +
    `<div class="card-fish">${fish.name}</div>` +
    `<div class="card-stats">${kg.toFixed(1)} kg &nbsp;·&nbsp; <b>+${points}</b> points` +
    `${S.streak > 1 ? ` &nbsp;·&nbsp; streak ×${S.streak}` : ''}</div>` +
    `<div class="card-hint">Press Space / tap to cast again</div>`);
  refreshHud();
}

export function press() {
  if (S.frozen) return;
  if (S.phase === 'idle' || S.phase === 'caught') startCharge();
  else if (S.phase === 'waiting') { sfx.escape(); fail('Too soon — you scared it off!'); }
  else if (S.phase === 'bite') hookFish();
  else if (S.phase === 'reeling') S.holding = true;
}

export function release() {
  if (S.frozen) return;
  if (S.phase === 'charging') releaseCast();
  else if (S.phase === 'reeling') S.holding = false;
}

export function setSpot(i) {
  if (S.phase !== 'idle' && S.phase !== 'caught') return;
  S.spotIdx = clamp(i, 0, SPOTS.length - 1);
  hideCard();
  S.phase = 'idle';
  banner(`${SPOTS[S.spotIdx].name}`, '#cfe8ff');
  refreshHud();
}

function update(dt) {
  if (S.bannerT > 0) S.bannerT -= dt;
  if (S.nibblePulse > 0) S.nibblePulse -= dt;
  for (const p of S.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 520 * dt;
    p.life -= dt;
  }
  S.particles = S.particles.filter((p) => p.life > 0);

  switch (S.phase) {
    case 'charging': {
      S.power += S.powerDir * 62 * dt;
      if (S.power >= 100) { S.power = 100; S.powerDir = -1; }
      if (S.power <= 0) { S.power = 0; S.powerDir = 1; }
      break;
    }
    case 'casting': {
      S.castT += dt / 0.75;
      if (S.castT >= 1) landCast();
      break;
    }
    case 'waiting': {
      S.waitLeft -= dt;
      S.nibbleAt -= dt;
      if (S.nibbleAt <= 0 && S.waitLeft > 0.45) {
        S.nibblePulse = 0.4;
        S.nibbleAt = 0.8 + S.rng() * 1.5;
        splash(S.bobberX, WATER_Y + 6, 4);
        sfx.nibble();
      }
      // The biter's shadow closes in on the bobber.
      const sh = S.shadows[0];
      if (sh) { sh.x = lerp(sh.x, S.bobberX, dt * 0.55); sh.y = lerp(sh.y, WATER_Y + 52, dt * 0.55); }
      if (S.waitLeft <= 0) {
        S.phase = 'bite';
        S.biteLeft = RARITIES[S.hooked.fish.rarity].biteWindow;
        splash(S.bobberX, WATER_Y + 6, 18);
        sfx.bite();
        refreshHud();
      }
      break;
    }
    case 'bite': {
      S.biteLeft -= dt;
      if (S.biteLeft <= 0) { sfx.escape(); fail('Too slow — it spat the hook!'); }
      break;
    }
    case 'reeling': {
      const fight = RARITIES[S.hooked.fish.rarity].fight;
      // Surge cycle: the fish periodically lunges and leaps.
      if (S.surgeLeft > 0) {
        S.surgeLeft -= dt;
        if (S.surgeLeft <= 0) splash(S.fishX, WATER_Y + 8, 20);
      } else {
        S.surgeIn -= dt;
        if (S.surgeIn <= 0) {
          S.surgeLeft = 1.1;
          S.surgeIn = (2.2 + S.rng() * 1.6) * fight + 0.7;
          splash(S.fishX, WATER_Y + 8, 16);
          sfx.surge();
        }
      }
      const surging = S.surgeLeft > 0;
      if (S.holding) {
        S.tension += (38 + (surging ? 48 : 0)) * dt;
        if (Math.random() < dt * 14) sfx.reel();
      } else {
        S.tension -= 30 * dt;
      }
      if (surging && !S.holding) S.tension += 6 * dt;
      S.tension = clamp(S.tension, 0, 100);

      const inGreen = S.tension >= 35 && S.tension <= 75;
      const rate = (inGreen ? 16 : S.tension > 75 ? 9 : 6) * fight;
      if (S.holding) S.progress += rate * dt;
      else S.progress = Math.max(0, S.progress - 2.2 * dt);

      if (S.tension >= 100) { sfx.snap(); fail('SNAP! The line broke at full tension.'); break; }
      if (S.tension < 10) {
        S.slackLeft -= dt;
        if (S.slackLeft <= 0) { sfx.escape(); fail('Slack line — it shook free.'); break; }
      } else {
        S.slackLeft = 2.4;
      }

      const k = S.progress / 100;
      S.fishX = lerp(S.bobberX, 322, k);
      if (surging) {
        const arc = Math.sin((1 - S.surgeLeft / 1.1) * Math.PI);
        S.fishY = WATER_Y + 40 - arc * 118;
        S.fishAngle = -0.55 + (1 - S.surgeLeft / 1.1) * 1.0;
      } else {
        S.fishY = WATER_Y + 46 + Math.sin(performance.now() * 0.006) * 7;
        S.fishAngle = Math.sin(performance.now() * 0.004) * 0.12;
      }
      if (S.progress >= 100) landFish();
      break;
    }
    default:
      break;
  }
  refreshHud();
}

let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  if (!S.frozen) update(dt);
  drawScene(ctx, S, ts / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
refreshHud();

// ---- input: keyboard, mouse and touch all drive the same one button ----
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key === '1' || e.key === '2' || e.key === '3') setSpot(Number(e.key) - 1);
  else if (e.key === 'd' || e.key === 'D') $('dexPanel').classList.toggle('highlight');
  else if (e.key === 'm' || e.key === 'M') toggleMute();
  else if (e.key === 'h' || e.key === 'H') $('help').classList.toggle('show');
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') { e.preventDefault(); release(); }
});

function bindHold(el) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
  el.addEventListener('pointerup', (e) => { e.preventDefault(); release(); });
  el.addEventListener('pointerleave', () => release());
  el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
}
bindHold(canvas);
bindHold($('actionBtn'));

document.querySelectorAll('.spot-btn').forEach((b, i) =>
  b.addEventListener('click', () => setSpot(i)));

function toggleMute() {
  setMuted(!isMuted());
  $('muteBtn').textContent = isMuted() ? '🔇 Muted (M)' : '🔊 Sound (M)';
}
$('muteBtn').addEventListener('click', toggleMute);
$('helpBtn').addEventListener('click', () => $('help').classList.toggle('show'));
