// Procedural Canvas painting: sky, water, spots, angler, rod, bobber,
// underwater shadows and every fish body — no image assets at all.
import { makeRng, clamp, lerp } from './rng.js';

export const W = 960;
export const H = 600;
export const WATER_Y = 356;

const SKIES = {
  dawn:  { top: '#3d4a7a', mid: '#c97b6a', low: '#f2c184', water: ['#4a6a8a', '#233d57'], sun: '#ffd9a0', sunY: 0.62 },
  noon:  { top: '#3f8fd2', mid: '#7fc4e8', low: '#d8f0f7', water: ['#2e7fa8', '#174e73'], sun: '#fff3b0', sunY: 0.16 },
  dusk:  { top: '#2e2a5e', mid: '#a44a6e', low: '#f08a4b', water: ['#3d5578', '#1d2f4a'], sun: '#ffb26b', sunY: 0.70 },
  night: { top: '#070d24', mid: '#12204a', low: '#24406e', water: ['#16294a', '#081426'], sun: '#f4f7ff', sunY: 0.20 },
};

const stars = (() => {
  const r = makeRng(4242);
  return Array.from({ length: 150 }, () => ({ x: r(), y: r() * 0.55, s: 0.6 + r() * 1.7, p: r() * 6.28 }));
})();

function grad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

function drawSky(ctx, S, t) {
  const sky = SKIES[S.timeId];
  ctx.fillStyle = grad(ctx, 0, WATER_Y, [[0, sky.top], [0.55, sky.mid], [1, sky.low]]);
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  if (S.timeId === 'night' || S.timeId === 'dusk') {
    ctx.fillStyle = '#ffffff';
    for (const st of stars) {
      ctx.globalAlpha = (S.timeId === 'night' ? 0.9 : 0.35) * (0.55 + 0.45 * Math.sin(t * 2 + st.p));
      ctx.beginPath();
      ctx.arc(st.x * W, st.y * WATER_Y, st.s, 0, 6.29);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Sun, or a full moon with craters at night.
  const sx = W * 0.78;
  const sy = WATER_Y * sky.sunY;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, 130);
  glow.addColorStop(0, S.timeId === 'night' ? 'rgba(220,232,255,0.5)' : 'rgba(255,220,150,0.55)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 140, sy - 140, 280, 280);
  ctx.fillStyle = sky.sun;
  ctx.beginPath();
  ctx.arc(sx, sy, S.timeId === 'night' ? 34 : 30, 0, 6.29);
  ctx.fill();
  if (S.timeId === 'night') {
    ctx.fillStyle = 'rgba(170,185,210,0.55)';
    for (const [dx, dy, r] of [[-11, -6, 7], [9, 8, 5], [13, -13, 4], [-4, 14, 4]]) {
      ctx.beginPath(); ctx.arc(sx + dx, sy + dy, r, 0, 6.29); ctx.fill();
    }
  }

  // Distant hills.
  ctx.fillStyle = S.timeId === 'noon' ? 'rgba(70,130,110,0.55)' : 'rgba(24,34,64,0.75)';
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= W; x += 48) {
    ctx.lineTo(x, WATER_Y - 34 - 42 * Math.abs(Math.sin(x * 0.006 + 1.7)) - 14 * Math.sin(x * 0.021));
  }
  ctx.lineTo(W, WATER_Y);
  ctx.closePath();
  ctx.fill();
}

function drawSpotScenery(ctx, S, t) {
  if (S.spotId === 'pond') {
    // Willow on the left bank, trailing branches swaying.
    ctx.strokeStyle = '#3a2c22';
    ctx.lineWidth = 16;
    ctx.beginPath(); ctx.moveTo(58, WATER_Y + 6); ctx.quadraticCurveTo(74, 250, 108, 178); ctx.stroke();
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(92, 214); ctx.quadraticCurveTo(150, 160, 210, 150); ctx.stroke();
    ctx.strokeStyle = S.timeId === 'night' ? 'rgba(46,94,62,0.9)' : 'rgba(84,150,84,0.9)';
    ctx.lineWidth = 3;
    const r = makeRng(99);
    for (let i = 0; i < 42; i++) {
      const x = 40 + r() * 250;
      const y = 120 + r() * 60;
      const sway = Math.sin(t * 0.9 + i) * 7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + sway, y + 90, x + sway * 1.6, y + 150 + r() * 70);
      ctx.stroke();
    }
    // Lily pads.
    ctx.fillStyle = S.timeId === 'night' ? '#1f4d33' : '#3d8a52';
    const r2 = makeRng(7);
    for (let i = 0; i < 9; i++) {
      const x = 300 + r2() * 600;
      const y = WATER_Y + 26 + r2() * 150;
      const rad = 16 + r2() * 22;
      ctx.beginPath();
      ctx.ellipse(x, y, rad, rad * 0.32, 0, 0.4, 5.9);
      ctx.fill();
    }
  } else if (S.spotId === 'pier') {
    // Lighthouse on the right headland, beam sweeping at dusk/night.
    const lx = 856, base = WATER_Y + 4;
    ctx.fillStyle = '#20293e';
    ctx.beginPath(); ctx.moveTo(790, base); ctx.lineTo(960, base); ctx.lineTo(960, base - 46); ctx.lineTo(830, base - 58); ctx.closePath(); ctx.fill();
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i % 2 ? '#c94f42' : '#eef1f4';
      const wTop = 26 - i * 2.4, y = base - 52 - i * 34;
      ctx.beginPath();
      ctx.moveTo(lx - wTop - 2, y); ctx.lineTo(lx + wTop + 2, y);
      ctx.lineTo(lx + wTop, y - 34); ctx.lineTo(lx - wTop, y - 34);
      ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = '#2b3247';
    ctx.fillRect(lx - 15, base - 252, 30, 24);
    ctx.beginPath(); ctx.moveTo(lx - 19, base - 252); ctx.lineTo(lx, base - 276); ctx.lineTo(lx + 19, base - 252); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffe9a3';
    ctx.fillRect(lx - 9, base - 247, 18, 15);
    if (S.timeId === 'night' || S.timeId === 'dusk') {
      const ang = Math.sin(t * 0.45) * 0.5 - 2.75;
      const beam = ctx.createLinearGradient(lx, base - 240, lx + Math.cos(ang) * 560, base - 240 + Math.sin(ang) * 560);
      beam.addColorStop(0, 'rgba(255,238,170,0.34)');
      beam.addColorStop(1, 'rgba(255,238,170,0)');
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, base - 240);
      ctx.lineTo(lx + Math.cos(ang - 0.09) * 560, base - 240 + Math.sin(ang - 0.09) * 560);
      ctx.lineTo(lx + Math.cos(ang + 0.09) * 560, base - 240 + Math.sin(ang + 0.09) * 560);
      ctx.closePath(); ctx.fill();
    }
    // Coral silhouettes under the surface.
    ctx.strokeStyle = 'rgba(217,111,90,0.5)';
    ctx.lineWidth = 5;
    const r = makeRng(31);
    for (let i = 0; i < 8; i++) {
      const x = 380 + r() * 520;
      ctx.beginPath(); ctx.moveTo(x, H);
      ctx.quadraticCurveTo(x + 14, H - 44, x - 8 + r() * 30, H - 66 - r() * 40);
      ctx.stroke();
    }
  } else {
    // Moonlit Deep: rocky teeth and a glitter path under the moon.
    ctx.fillStyle = '#0b1526';
    const r = makeRng(55);
    for (let i = 0; i < 6; i++) {
      const x = 560 + i * 74 + r() * 26;
      const h = 34 + r() * 66;
      ctx.beginPath();
      ctx.moveTo(x - 30, WATER_Y + 4); ctx.lineTo(x, WATER_Y - h); ctx.lineTo(x + 34, WATER_Y + 4);
      ctx.closePath(); ctx.fill();
    }
  }
}

function drawWater(ctx, S, t) {
  const sky = SKIES[S.timeId];
  ctx.fillStyle = grad(ctx, WATER_Y, H, [[0, sky.water[0]], [1, sky.water[1]]]);
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun / moon glitter column.
  const gx = W * 0.78;
  const r = makeRng(1234);
  ctx.fillStyle = S.timeId === 'night' ? 'rgba(220,235,255,0.5)' : 'rgba(255,230,170,0.5)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + r() * (H - WATER_Y - 16);
    const spread = 14 + (y - WATER_Y) * 0.32;
    const x = gx + (r() - 0.5) * 2 * spread + Math.sin(t * 2.2 + i * 1.7) * 5;
    ctx.globalAlpha = 0.16 + 0.5 * Math.abs(Math.sin(t * 1.6 + i));
    ctx.fillRect(x, y, 10 + r() * 26, 2.2);
  }
  ctx.globalAlpha = 1;

  // Gentle wave strokes.
  ctx.strokeStyle = 'rgba(255,255,255,0.14)';
  ctx.lineWidth = 2;
  for (let row = 0; row < 5; row++) {
    const y = WATER_Y + 26 + row * 44;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 24) {
      const yy = y + Math.sin(x * 0.02 + t * 1.4 + row * 2) * 2.6;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
}

// A fish body painted from its data-table parameters.
export function drawFish(ctx, fish, x, y, len, angle, flip, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip ? -1 : 1, 1);
  const hgt = len * (fish.long ? 0.17 : 0.30);
  const wag = Math.sin(t * 7 + x * 0.01) * len * 0.05;

  if (fish.glow) {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, len * 0.85);
    g.addColorStop(0, 'rgba(255,240,190,0.40)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(0, 0, len * 0.85, 0, 6.29); ctx.fill();
  }

  // Tail.
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.66, -hgt * 1.15 + wag, -len * 0.72, -hgt * 1.25 + wag);
  ctx.quadraticCurveTo(-len * 0.60, wag * 0.5, -len * 0.72, hgt * 1.25 + wag);
  ctx.quadraticCurveTo(-len * 0.66, hgt * 1.15 + wag, -len * 0.42, 0);
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -hgt * 0.82);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 1.65, len * 0.22, -hgt * 0.72);
  ctx.closePath(); ctx.fill();

  // Body.
  const bodyGrad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  bodyGrad.addColorStop(0, fish.body);
  bodyGrad.addColorStop(0.62, fish.body);
  bodyGrad.addColorStop(1, fish.belly);
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.46, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 1.12, len * 0.30, -hgt * 0.62);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.18, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.30, len * 0.28, hgt * 0.66);
  ctx.quadraticCurveTo(-len * 0.1, hgt * 1.12, -len * 0.46, 0);
  ctx.fill();

  ctx.save();
  ctx.clip();
  if (fish.stripes) {
    ctx.fillStyle = 'rgba(20,34,52,0.35)';
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(-len * 0.28 + i * len * 0.15, 0);
      ctx.rotate(0.35);
      ctx.fillRect(-len * 0.028, -hgt * 1.2, len * 0.056, hgt * 2.4);
      ctx.restore();
    }
  }
  if (fish.spots) {
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    const r = makeRng(fish.id.length * 77 + 5);
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.4 + r() * len * 0.85, (r() - 0.5) * hgt * 1.4, 1.6 + r() * 3.2, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.restore();

  // Pectoral fin + gill curve.
  ctx.fillStyle = fish.fin;
  ctx.beginPath();
  ctx.moveTo(len * 0.10, hgt * 0.25);
  ctx.quadraticCurveTo(-len * 0.06, hgt * 1.05, len * 0.20, hgt * 0.72);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,20,34,0.35)';
  ctx.lineWidth = Math.max(1.4, len * 0.016);
  ctx.beginPath();
  ctx.arc(len * 0.24, 0, hgt * 0.72, -1.1, 1.1);
  ctx.stroke();

  // Eye.
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.28, Math.max(2.4, len * 0.045), 0, 6.29); ctx.fill();
  ctx.fillStyle = '#101826';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.28, Math.max(1.3, len * 0.024), 0, 6.29); ctx.fill();

  if (fish.whiskers) {
    ctx.strokeStyle = fish.fin;
    ctx.lineWidth = Math.max(1.3, len * 0.014);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.5, hgt * 0.12 * s);
      ctx.quadraticCurveTo(len * 0.68, hgt * 0.5 * s, len * 0.62, hgt * 0.95 * s);
      ctx.stroke();
    }
  }
  if (fish.spear) {
    ctx.fillStyle = fish.fin;
    ctx.beginPath();
    ctx.moveTo(len * 0.48, -hgt * 0.16);
    ctx.lineTo(len * 1.02, -hgt * 0.02);
    ctx.lineTo(len * 0.48, hgt * 0.10);
    ctx.closePath(); ctx.fill();
  }
  if (fish.lantern) {
    ctx.strokeStyle = fish.fin;
    ctx.lineWidth = Math.max(1.6, len * 0.018);
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -hgt * 0.7);
    ctx.quadraticCurveTo(len * 0.62, -hgt * 1.7, len * 0.78, -hgt * 1.15);
    ctx.stroke();
    const lg = ctx.createRadialGradient(len * 0.78, -hgt * 1.05, 1, len * 0.78, -hgt * 1.05, len * 0.22);
    lg.addColorStop(0, 'rgba(190,255,220,0.95)');
    lg.addColorStop(1, 'rgba(120,255,190,0)');
    ctx.fillStyle = lg;
    ctx.beginPath(); ctx.arc(len * 0.78, -hgt * 1.05, len * 0.22, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8ffe9';
    ctx.beginPath(); ctx.arc(len * 0.78, -hgt * 1.05, Math.max(2.6, len * 0.04), 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawShadows(ctx, S, t) {
  // Patrol fish silhouettes; the biter drifts toward the bobber.
  ctx.fillStyle = 'rgba(6,16,30,0.42)';
  for (const sh of S.shadows) {
    const x = sh.x + Math.sin(t * sh.speed + sh.phase) * 46;
    const y = sh.y + Math.sin(t * 0.8 + sh.phase) * 6;
    const flip = Math.cos(t * sh.speed + sh.phase) < 0;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(flip ? -1 : 1, 1);
    ctx.beginPath();
    ctx.ellipse(0, 0, sh.len / 2, sh.len * 0.13, 0, 0, 6.29);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-sh.len / 2, 0);
    ctx.lineTo(-sh.len * 0.72, -sh.len * 0.16);
    ctx.lineTo(-sh.len * 0.72, sh.len * 0.16);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawDockAndAngler(ctx, S, t) {
  // Wooden dock from the left.
  ctx.fillStyle = '#5a4230';
  ctx.fillRect(0, WATER_Y + 34, 252, 14);
  ctx.fillStyle = '#6d5138';
  for (let x = 4; x < 248; x += 34) ctx.fillRect(x, WATER_Y + 30, 30, 8);
  ctx.fillStyle = '#463322';
  ctx.fillRect(28, WATER_Y + 48, 12, 74);
  ctx.fillRect(206, WATER_Y + 48, 12, 88);

  // Angler silhouette with a straw hat; rod bends with tension / charge.
  const ax = 168, ay = WATER_Y + 30;
  const bend = S.phase === 'reeling' ? S.tension / 100 : S.phase === 'charging' ? S.power / 160 : 0.12;
  ctx.strokeStyle = '#141c2c';
  ctx.lineCap = 'round';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 4, ay - 52); ctx.stroke();      // torso
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax - 18, ay + 2); ctx.stroke();      // legs
  ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(ax + 16, ay + 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 46); ctx.lineTo(ax + 30, ay - 34); ctx.stroke(); // arm
  ctx.fillStyle = '#141c2c';
  ctx.beginPath(); ctx.arc(ax - 5, ay - 66, 11, 0, 6.29); ctx.fill();                  // head
  ctx.fillStyle = '#c9a45c';
  ctx.beginPath(); ctx.ellipse(ax - 5, ay - 74, 24, 6, -0.06, 0, 6.29); ctx.fill();    // hat brim
  ctx.beginPath(); ctx.ellipse(ax - 5, ay - 79, 13, 7, 0, 3.14, 6.29); ctx.fill();

  // Rod: quadratic curve, tip pulled down as bend grows.
  const gripX = ax + 30, gripY = ay - 34;
  const tipX = gripX + 196 - bend * 58;
  const tipY = gripY - 128 + bend * 92;
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(gripX - 22, gripY + 12);
  ctx.quadraticCurveTo(gripX + 110, gripY - 104 + bend * 30, tipX, tipY);
  ctx.stroke();
  return { tipX, tipY };
}

function drawLineAndBobber(ctx, S, tip, t) {
  const inWater = ['waiting', 'bite', 'reeling'].includes(S.phase);
  const casting = S.phase === 'casting';
  if (!inWater && !casting && S.phase !== 'caught') return;

  let bx = S.bobberX;
  let by = WATER_Y + 6 + Math.sin(t * 2.4) * 2.4;
  if (casting) {
    const k = clamp(S.castT, 0, 1);
    bx = lerp(tip.tipX, S.bobberX, k);
    by = lerp(tip.tipY, WATER_Y + 6, k) - Math.sin(k * Math.PI) * 120;
  }
  if (S.phase === 'bite') by += 9;                       // dragged under
  if (S.phase === 'reeling') { bx = S.fishX; by = S.fishY; }

  ctx.strokeStyle = 'rgba(240,246,255,0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  const sag = S.phase === 'reeling' ? 4 : 46;
  ctx.quadraticCurveTo((tip.tipX + bx) / 2, Math.max(tip.tipY, by) + sag, bx, by);
  ctx.stroke();

  if (S.phase !== 'reeling') {
    // Ripples, stronger on a nibble or bite.
    const ripple = S.phase === 'bite' ? 1 : S.nibblePulse > 0 ? 0.7 : 0.3;
    ctx.strokeStyle = `rgba(255,255,255,${0.35 * ripple + 0.12})`;
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const rr = 12 + i * 13 + ((t * 26) % 13);
      ctx.beginPath();
      ctx.ellipse(bx, WATER_Y + 8, rr, rr * 0.30, 0, 0, 6.29);
      ctx.stroke();
    }
    // Red-and-white bobber.
    ctx.fillStyle = '#e8eef4';
    ctx.beginPath(); ctx.arc(bx, by, 7, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#d8433a';
    ctx.beginPath(); ctx.arc(bx, by, 7, Math.PI, 6.29); ctx.fill();
    ctx.strokeStyle = '#d8433a';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(bx, by - 6); ctx.lineTo(bx, by - 17); ctx.stroke();
  }
}

function drawParticles(ctx, S) {
  for (const p of S.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 6.29);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawBanner(ctx, S, t) {
  if (S.phase === 'bite') {
    const pulse = 1 + Math.sin(t * 18) * 0.09;
    ctx.save();
    ctx.translate(S.bobberX, WATER_Y - 84);
    ctx.scale(pulse, pulse);
    ctx.font = '900 54px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(90,10,10,0.85)';
    ctx.strokeText('STRIKE!', 0, 0);
    ctx.fillStyle = '#ffd54f';
    ctx.fillText('STRIKE!', 0, 0);
    ctx.restore();
  }
  if (S.banner && S.bannerT > 0) {
    ctx.save();
    ctx.globalAlpha = clamp(S.bannerT, 0, 1);
    ctx.font = '800 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(8,16,32,0.8)';
    ctx.strokeText(S.banner, W / 2 + 60, 92);
    ctx.fillStyle = S.bannerColor || '#ffffff';
    ctx.fillText(S.banner, W / 2 + 60, 92);
    ctx.restore();
  }
}

// Main entry: paint one frame from the shared state object S.
export function drawScene(ctx, S, t) {
  drawSky(ctx, S, t);
  drawSpotScenery(ctx, S, t);
  drawWater(ctx, S, t);
  drawShadows(ctx, S, t);

  // The hooked fish, leaping during surges.
  if ((S.phase === 'reeling' || S.phase === 'caught') && S.hooked) {
    const len = clamp(90 + S.hooked.kg * 2.2, 96, 240);
    drawFish(ctx, S.hooked.fish, S.fishX, S.fishY, len, S.fishAngle, true, t);
  }

  const tip = drawDockAndAngler(ctx, S, t);
  drawLineAndBobber(ctx, S, tip, t);
  drawParticles(ctx, S);
  drawBanner(ctx, S, t);

  // Vignette for a postcard feel.
  const v = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,8,18,0.34)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}
