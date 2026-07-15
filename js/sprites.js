// Pixel-art sprite definitions and a small rendering engine.
// All sprites are defined as 16-wide grids of palette characters and drawn
// as crisp blocky rectangles onto the canvas -- no external image assets.

const SPRITE_GRID = 16;
const SPRITE_SCALE = TILE / SPRITE_GRID; // 2.5 -> 40x40 sprites on a 40px tile

// Build a row string from [char, count] pairs. Guarantees exact widths
// without manually counting characters.
function row(...parts) {
  return parts.map(([ch, n]) => ch.repeat(n)).join('');
}

// Build a row by evaluating fn(col) for each column -- used for speckled
// textures (grass, dirt, brick mortar) where a run-length grid is awkward.
// fn must return exactly one character per column (grids are read one
// palette character per pixel -- a multi-char return silently corrupts
// every column after it).
function pattern(len, fn) {
  let s = '';
  for (let i = 0; i < len; i++) s += fn(i);
  return s;
}

// Stamp small precision details (buttons, highlights, a question mark)
// onto an existing grid without disturbing its width. Overlay rows may be
// shorter than the base or omitted entirely; '.' cells pass through.
function applyOverlay(rows, markLines) {
  return rows.map((line, r) => {
    const mark = markLines[r];
    if (!mark) return line;
    const chars = line.split('');
    for (let c = 0; c < mark.length; c++) {
      if (mark[c] !== '.') chars[c] = mark[c];
    }
    return chars.join('');
  });
}

function drawSpriteGrid(ctx, grid, palette, x, y, scale, flip) {
  const rows = grid.length;
  const cols = grid[0].length;
  const w = cols * scale;
  for (let r = 0; r < rows; r++) {
    const line = grid[r];
    for (let c = 0; c < cols; c++) {
      const ch = line[c];
      if (ch === '.' || ch === undefined) continue;
      const color = palette[ch];
      if (!color) continue;
      const drawX = flip ? x + w - (c + 1) * scale : x + c * scale;
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(drawX), Math.round(y + r * scale), Math.ceil(scale) + 1, Math.ceil(scale) + 1);
    }
  }
}

// ---------------------------------------------------------------- PLAYER --
// An original hero design (no trademarked character likeness): amber cap,
// chestnut hair, sky-blue shirt, deep-violet overalls with gold buttons.
const PLAYER_PALETTE = {
  h: '#ff8c1a', H: '#b35900', i: '#ffc267',
  f: '#ffd7ab', F: '#e0a877', b: '#3d2210', w: '#241206', e: '#14100a',
  s: '#4fc3e8', S: '#2b8bb0',
  o: '#5b3fa0', O: '#3c2870', u: '#ffd23f',
  g: '#ffffff', k: '#d8d8d8',
  r: '#4a2c12', R: '#8a5a2b',
};

const PLAYER_IDLE = applyOverlay([
  row(['.', 5], ['h', 6], ['.', 5]),
  row(['.', 3], ['h', 10], ['.', 3]),
  row(['.', 2], ['H', 12], ['.', 2]),
  row(['.', 3], ['b', 2], ['f', 6], ['b', 2], ['.', 3]),
  row(['.', 5], ['w', 2], ['f', 2], ['w', 2], ['.', 5]),
  row(['.', 4], ['F', 1], ['f', 1], ['e', 1], ['f', 2], ['e', 1], ['f', 1], ['F', 1], ['.', 4]),
  row(['.', 3], ['F', 1], ['f', 8], ['F', 1], ['.', 3]),
  row(['g', 2], ['s', 12], ['g', 2]),
  row(['g', 1], ['k', 1], ['S', 1], ['o', 10], ['S', 1], ['k', 1], ['g', 1]),
  row(['.', 1], ['o', 14], ['.', 1]),
  row(['.', 2], ['O', 12], ['.', 2]),
  row(['O', 16]),
  row(['O', 6], ['.', 4], ['O', 6]),
  row(['O', 5], ['.', 6], ['O', 5]),
  row(['r', 6], ['.', 4], ['r', 6]),
  row(['R', 7], ['.', 2], ['R', 7]),
], {
  1: row(['.', 4], ['i', 2], ['.', 10]),
  9: row(['.', 5], ['u', 1], ['.', 4], ['u', 1], ['.', 5]),
});

const PLAYER_RUN1 = [
  ...PLAYER_IDLE.slice(0, 11),
  row(['O', 7], ['.', 2], ['O', 7]),
  row(['.', 2], ['O', 5], ['.', 4], ['O', 5]),
  row(['.', 1], ['r', 6], ['.', 5], ['R', 4]),
  row(['r', 5], ['.', 7], ['R', 4]),
];

const PLAYER_RUN2 = [
  ...PLAYER_IDLE.slice(0, 11),
  row(['O', 7], ['.', 2], ['O', 7]),
  row(['O', 5], ['.', 4], ['O', 5], ['.', 2]),
  row(['R', 4], ['.', 5], ['r', 6], ['.', 1]),
  row(['R', 4], ['.', 7], ['r', 5]),
];

const PLAYER_JUMP = [
  ...PLAYER_IDLE.slice(0, 11),
  row(['.', 3], ['O', 10], ['.', 3]),
  row(['.', 4], ['O', 8], ['.', 4]),
  row(['.', 3], ['r', 10], ['.', 3]),
  row(['.', 2], ['R', 12], ['.', 2]),
];

const PLAYER_SQUASH = [ // brief death/hit pose
  row(['.', 3], ['h', 10], ['.', 3]),
  row(['.', 2], ['H', 12], ['.', 2]),
  row(['.', 3], ['f', 10], ['.', 3]),
  row(['.', 5], ['f', 1], ['e', 1], ['f', 2], ['e', 1], ['f', 1], ['.', 5]),
  row(['g', 2], ['s', 12], ['g', 2]),
  row(['g', 3], ['o', 10], ['g', 3]),
  row(['O', 4], ['o', 8], ['O', 4]),
  row(['O', 16]),
];

// ------------------------------------------------------------- ENEMY -----
const ENEMY_PALETTE = {
  p: '#8a5a3a', P: '#6b4229', w: '#2a1608', y: '#fff6e0', k: '#1a1200', n: '#3a2214',
  l: '#c99361',
};

const ENEMY_WALK1 = [
  row(['.', 5], ['p', 6], ['.', 5]),
  row(['.', 2], ['p', 12], ['.', 2]),
  row(['p', 16]),
  row(['p', 3], ['w', 3], ['p', 4], ['w', 3], ['p', 3]),
  row(['p', 3], ['y', 3], ['p', 4], ['y', 3], ['p', 3]),
  row(['p', 3], ['y', 1], ['k', 1], ['y', 1], ['p', 4], ['y', 1], ['k', 1], ['y', 1], ['p', 3]),
  row(['p', 16]),
  row(['p', 2], ['l', 12], ['p', 2]),
  row(['p', 2], ['P', 12], ['p', 2]),
  row(['p', 16]),
  row(['.', 1], ['p', 14], ['.', 1]),
  row(['.', 2], ['p', 12], ['.', 2]),
  row(['.', 2], ['n', 4], ['.', 4], ['n', 4], ['.', 2]),
  row(['.', 1], ['n', 5], ['.', 4], ['n', 5], ['.', 1]),
  row(['n', 6], ['.', 4], ['n', 6]),
  row(['n', 16]),
];

const ENEMY_WALK2 = [
  ...ENEMY_WALK1.slice(0, 12),
  row(['.', 3], ['n', 4], ['.', 2], ['n', 4], ['.', 3]),
  row(['.', 2], ['n', 5], ['.', 2], ['n', 5], ['.', 2]),
  row(['.', 1], ['n', 6], ['.', 2], ['n', 6], ['.', 1]),
  row(['n', 16]),
];

const ENEMY_SQUASH = [
  row(['.', 3], ['p', 10], ['.', 3]),
  row(['p', 3], ['w', 3], ['p', 4], ['w', 3], ['p', 3]),
  row(['p', 16]),
  row(['p', 16]),
  row(['P', 16]),
  row(['n', 16]),
  row(['n', 16]),
  row(['n', 3], ['.', 10], ['n', 3]),
];

// -------------------------------------------------------------- BLOCKS ---
const BLOCK_PALETTE = {
  G: '#6fcf3f', g: '#4fae27', D: '#8a5a2b', d: '#6e4620', C: '#3f2c14',
  Y: '#ffd23f', y: '#e8a716', M: '#4a2f00', R: '#b1470f', r: '#8f3608',
  u: '#8a6a3a', v: '#6e5228', b: '#785d33',
};

function makeGroundTile(withGrass) {
  const rows = [];
  const dirtRow = (r) => pattern(16, (c) => {
    const seed = (c * 7 + r * 13) % 17;
    if (seed === 0) return 'C';
    if (seed < 6) return 'd';
    return 'D';
  });
  if (withGrass) {
    rows.push(pattern(16, (c) => (c % 5 === 2 ? 'g' : 'G')));
    rows.push(pattern(16, (c) => (c % 7 === 4 ? 'g' : 'G')));
    for (let r = 2; r < 16; r++) rows.push(dirtRow(r));
  } else {
    for (let r = 0; r < 16; r++) rows.push(dirtRow(r));
  }
  return rows;
}
const GROUND_TILE = makeGroundTile(true);
const GROUND_TILE_UNDER = makeGroundTile(false);

function makeBrickTile() {
  const rows = [];
  for (let r = 0; r < 16; r++) {
    const mortarRow = r % 8 === 0 || r % 8 === 7;
    const offset = Math.floor(r / 8) % 2 === 0 ? 0 : 4;
    rows.push(pattern(16, (c) => {
      if (mortarRow) return 'r';
      const cell = (c + offset) % 8;
      if (cell === 0) return 'r';
      return 'R';
    }));
  }
  return rows;
}
const BRICK_TILE = makeBrickTile();

function makeQBlockTile(hit) {
  const base = hit ? 'y' : 'Y';
  const rows = [];
  rows.push(row(['M', 16]));
  for (let r = 1; r < 15; r++) {
    rows.push(row(['M', 1], [base, 14], ['M', 1]));
  }
  rows.push(row(['M', 16]));
  if (!hit) {
    // stylised question mark using targeted overwrites
    const mark = [
      '................',
      '................',
      '...MMMMMM.......',
      '..MYYYYYYM......',
      '..MY....YM......',
      '.......YM.......',
      '......YM........',
      '.....YM.........',
      '.....M..........',
      '................',
      '.....M..........',
      '................',
      '................',
      '................',
      '................',
      '................',
    ];
    for (let r = 0; r < 16; r++) {
      let line = rows[r].split('');
      for (let c = 0; c < 16; c++) {
        if (mark[r][c] !== '.') line[c] = mark[r][c];
      }
      rows[r] = line.join('');
    }
  }
  return rows;
}
const QBLOCK_TILE = makeQBlockTile(false);
const QBLOCK_HIT_TILE = makeQBlockTile(true);

function makeUsedBlockTile() {
  const rows = [];
  for (let r = 0; r < 16; r++) {
    rows.push(pattern(16, (c) => {
      if (r === 0 || r === 15 || c === 0 || c === 15) return 'b';
      return (c + r) % 6 === 0 ? 'v' : 'u';
    }));
  }
  return rows;
}
const USED_BLOCK_TILE = makeUsedBlockTile();

// ---------------------------------------------------------- PROCEDURAL ---
// Softer background/decoration elements are drawn with arcs & gradients
// rather than pixel grids, giving parallax scenery a smoother, layered look.

function drawSun(ctx, x, y, radius) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.2);
  glow.addColorStop(0, 'rgba(255,240,150,0.55)');
  glow.addColorStop(1, 'rgba(255,240,150,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
  grad.addColorStop(0, '#fff6c8');
  grad.addColorStop(1, '#ffcf4a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMoon(ctx, x, y, radius) {
  ctx.save();
  const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.4);
  glow.addColorStop(0, 'rgba(220,230,255,0.35)');
  glow.addColorStop(1, 'rgba(220,230,255,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, radius * 2.4, 0, Math.PI * 2);
  ctx.fill();
  const grad = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.1, x, y, radius);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(1, '#c9d3e8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,175,205,0.55)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.35, y - radius * 0.25, radius * 0.22, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.25, y + radius * 0.3, radius * 0.16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStars(ctx, stars, camera, parallax, time) {
  ctx.save();
  for (const s of stars) {
    const sx = s.x - camera * parallax;
    if (sx < -4 || sx > VIEW_W + 4) continue;
    const tw = 0.55 + 0.45 * Math.sin(time * 0.05 + s.phase);
    ctx.globalAlpha = tw;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx, s.y, s.size, s.size);
  }
  ctx.restore();
}

function drawCloud(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.ellipse(x, y, 26 * scale, 16 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 22 * scale, y - 8 * scale, 20 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 22 * scale, y - 4 * scale, 18 * scale, 13 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 8 * scale, y - 14 * scale, 16 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawHill(ctx, x, groundY, radius, color) {
  const grad = ctx.createRadialGradient(x, groundY - radius * 0.6, radius * 0.2, x, groundY, radius);
  grad.addColorStop(0, color.light);
  grad.addColorStop(1, color.dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(x, groundY, radius, radius * 0.9, 0, Math.PI, 0);
  ctx.fill();
}

function drawBush(ctx, x, y, scale = 1) {
  ctx.fillStyle = '#2f9e44';
  ctx.beginPath();
  ctx.ellipse(x, y, 18 * scale, 14 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 16 * scale, y + 3 * scale, 15 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 16 * scale, y + 3 * scale, 15 * scale, 12 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.ellipse(x - 4 * scale, y - 4 * scale, 8 * scale, 5 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawCoin(ctx, cx, cy, radius, wobblePhase) {
  const squish = Math.abs(Math.cos(wobblePhase));
  const w = Math.max(radius * squish, radius * 0.18);
  ctx.save();
  ctx.translate(cx, cy);
  const grad = ctx.createLinearGradient(-w, -radius, w, radius);
  grad.addColorStop(0, '#fff6b0');
  grad.addColorStop(0.5, '#ffd23f');
  grad.addColorStop(1, '#b8860b');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, w, radius, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5200';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  if (w > radius * 0.4) {
    ctx.fillStyle = 'rgba(122,82,0,0.7)';
    ctx.font = `bold ${Math.round(radius)}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', 0, 1);
  }
  ctx.restore();
}

function drawPrize(ctx, cx, cy, phase) {
  const pulse = 1 + Math.sin(phase * 1.7) * 0.08;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(phase) * 0.08);
  ctx.shadowColor = '#65fff3';
  ctx.shadowBlur = 14;
  const grad = ctx.createLinearGradient(-14, -16, 14, 16);
  grad.addColorStop(0, '#efffff');
  grad.addColorStop(0.28, '#62f5e7');
  grad.addColorStop(0.65, '#2884dc');
  grad.addColorStop(1, '#54238f');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -17);
  ctx.lineTo(14, -7);
  ctx.lineTo(10, 10);
  ctx.lineTo(0, 18);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-14, -7);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#123968';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.beginPath();
  ctx.moveTo(-7, -7);
  ctx.lineTo(0, -13);
  ctx.lineTo(3, -5);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPipeSegment(ctx, x, y, w, h, isTop) {
  const bodyGrad = ctx.createLinearGradient(x, y, x + w, y);
  bodyGrad.addColorStop(0, '#1f7a3d');
  bodyGrad.addColorStop(0.15, '#5fce5f');
  bodyGrad.addColorStop(0.45, '#2fa84f');
  bodyGrad.addColorStop(1, '#0f4a24');
  ctx.fillStyle = bodyGrad;
  if (isTop) {
    ctx.fillRect(x - 4, y, w + 8, TILE * 0.55);
    ctx.strokeStyle = '#0a3318';
    ctx.lineWidth = 3;
    ctx.strokeRect(x - 4, y, w + 8, TILE * 0.55);
    ctx.fillRect(x, y + TILE * 0.55, w, h - TILE * 0.55);
    ctx.strokeRect(x, y + TILE * 0.55, w, h - TILE * 0.55);
  } else {
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#0a3318';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);
  }
}

function drawSpikeTile(ctx, x, y) {
  const n = 3;
  const segW = TILE / n;
  ctx.fillStyle = '#7d8a99';
  for (let i = 0; i < n; i++) {
    const cx = x + i * segW + segW / 2;
    ctx.beginPath();
    ctx.moveTo(cx - segW / 2, y + TILE);
    ctx.lineTo(cx, y + TILE * 0.25);
    ctx.lineTo(cx + segW / 2, y + TILE);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = '#4a545e';
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    const cx = x + i * segW + segW / 2;
    ctx.beginPath();
    ctx.moveTo(cx - segW / 2, y + TILE);
    ctx.lineTo(cx, y + TILE * 0.25);
    ctx.lineTo(cx + segW / 2, y + TILE);
    ctx.closePath();
    ctx.stroke();
  }
}

function drawFlagpole(ctx, x, topY, groundY, wavePhase) {
  ctx.fillStyle = '#d9d9d9';
  ctx.fillRect(x, topY, 4, groundY - topY);
  ctx.beginPath();
  ctx.arc(x + 2, topY, 6, Math.PI, Math.PI * 2);
  ctx.fillStyle = '#ffd23f';
  ctx.fill();
  const wave = Math.sin(wavePhase) * 4;
  ctx.fillStyle = '#ff5e5b';
  ctx.beginPath();
  ctx.moveTo(x + 4, topY + 10);
  ctx.lineTo(x + 34 + wave, topY + 18);
  ctx.lineTo(x + 4, topY + 26);
  ctx.closePath();
  ctx.fill();
}

function drawParticle(ctx, p) {
  ctx.save();
  ctx.globalAlpha = Math.max(p.life / p.maxLife, 0);
  ctx.fillStyle = p.color;
  ctx.fillRect(p.x, p.y, p.size, p.size);
  ctx.restore();
}
