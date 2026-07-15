// Level builder DSL + the 3 shipped worlds.
// Levels are authored as a sequence of declarative placement calls onto a
// tile grid, rather than hand-typed ASCII art, so layouts stay easy to
// read and edit without alignment mistakes.

function createGrid(width, height) {
  return Array.from({ length: height }, () => Array(width).fill(TILE_CHARS.EMPTY));
}

function setTile(grid, x, y, ch) {
  if (y < 0 || y >= grid.length || x < 0 || x >= grid[0].length) return;
  grid[y][x] = ch;
}

function groundBlock(grid, xStart, xEnd, topRow) {
  const bottom = grid.length - 1;
  for (let x = xStart; x <= xEnd; x++) {
    for (let y = topRow; y <= bottom; y++) setTile(grid, x, y, TILE_CHARS.GROUND);
  }
}

function brick(grid, x, y) { setTile(grid, x, y, TILE_CHARS.BRICK); }
function brickRow(grid, xStart, xEnd, y) { for (let x = xStart; x <= xEnd; x++) brick(grid, x, y); }
function qblock(grid, x, y) { setTile(grid, x, y, TILE_CHARS.QBLOCK); }

function staircase(grid, xStart, steps, topRow, ascending = true) {
  for (let i = 0; i < steps; i++) {
    const height = ascending ? i + 1 : steps - i;
    const x = xStart + i;
    for (let h = 0; h < height; h++) brick(grid, x, topRow - h);
  }
}

function pipe(grid, x, heightTiles) {
  // Find the terrain surface at this column. Pipes are scenery above the
  // ground, not replacements for the buried ground tiles beneath them.
  const groundTop = grid.findIndex((row) => row[x] === TILE_CHARS.GROUND);
  if (groundTop < 0) return null;
  const bottom = groundTop - 1;
  const top = bottom - heightTiles + 1;
  for (let y = top; y <= bottom; y++) setTile(grid, x, y, TILE_CHARS.PIPE);
  return { x, top, bottom };
}

function coinRow(grid, xStart, y, count) {
  for (let i = 0; i < count; i++) setTile(grid, xStart + i, y, TILE_CHARS.COIN);
}

function prize(grid, x, y) { setTile(grid, x, y, TILE_CHARS.PRIZE); }

function coinArc(grid, xStart, y, count) {
  const mid = (count - 1) / 2;
  for (let i = 0; i < count; i++) {
    const offset = Math.round(Math.sin(((i - mid) / count) * Math.PI) * 2);
    setTile(grid, xStart + i, y - offset, TILE_CHARS.COIN);
  }
}

function spikes(grid, xStart, xEnd, y) {
  for (let x = xStart; x <= xEnd; x++) setTile(grid, x, y, TILE_CHARS.SPIKE);
}

function cloudPlatform(grid, xStart, xEnd, y) {
  for (let x = xStart; x <= xEnd; x++) setTile(grid, x, y, TILE_CHARS.CLOUD_PLATFORM);
}

function enemySpawn(grid, x, y) { setTile(grid, x, y, TILE_CHARS.ENEMY); }

function flag(grid, x, groundRow) { setTile(grid, x, groundRow, TILE_CHARS.FLAG); }

const THEME_DAY = { sky: 'day', skyTop: '#4ec0f2', skyBottom: '#bdeaff', hill: { light: '#7fd858', dark: '#3f9e34' }, hill2: { light: '#5fb9e6', dark: '#3a86c9' } };
const THEME_DUSK = { sky: 'dusk', skyTop: '#3a5b9e', skyBottom: '#f2a65a', hill: { light: '#4a7a3f', dark: '#234a1f' }, hill2: { light: '#3a5b8e', dark: '#20345c' } };
const THEME_NIGHT = { sky: 'night', skyTop: '#0d1230', skyBottom: '#2a3466', hill: { light: '#1f2a44', dark: '#0f1526' }, hill2: { light: '#171f38', dark: '#0a0e1e' } };

function buildWorld1() {
  const width = 110;
  const height = ROWS;
  const groundRow = height - 3;
  const grid = createGrid(width, height);

  groundBlock(grid, 0, 22, groundRow);
  qblock(grid, 8, groundRow - 3);
  coinRow(grid, 11, groundRow - 3, 3);
  enemySpawn(grid, 18, groundRow - 1);

  groundBlock(grid, 25, 33, groundRow);
  pipe(grid, 30, 2);
  coinArc(grid, 26, groundRow - 4, 5);
  prize(grid, 32, groundRow - 4);

  // gap to jump
  groundBlock(grid, 37, 55, groundRow);
  staircase(grid, 39, 4, groundRow - 1, true);
  qblock(grid, 46, groundRow - 3);
  brick(grid, 45, groundRow - 3);
  brick(grid, 47, groundRow - 3);
  enemySpawn(grid, 50, groundRow - 1);
  coinRow(grid, 41, groundRow - 5, 3);

  groundBlock(grid, 60, 68, groundRow);
  pipe(grid, 65, 3);
  enemySpawn(grid, 62, groundRow - 1);

  groundBlock(grid, 73, 109, groundRow);
  staircase(grid, 75, 5, groundRow - 1, true);
  staircase(grid, 82, 5, groundRow - 1, false);
  coinArc(grid, 76, groundRow - 6, 6);
  qblock(grid, 90, groundRow - 3);
  qblock(grid, 92, groundRow - 3);
  enemySpawn(grid, 96, groundRow - 1);
  enemySpawn(grid, 100, groundRow - 1);
  coinRow(grid, 102, groundRow - 3, 4);

  flag(grid, 107, groundRow);

  return {
    name: 'World 1-1', width, height, grid, theme: THEME_DAY,
    playerStart: { x: 2 * TILE, y: (groundRow - 2) * TILE },
  };
}

function buildWorld2() {
  const width = 130;
  const height = ROWS;
  const groundRow = height - 3;
  const grid = createGrid(width, height);

  groundBlock(grid, 0, 15, groundRow);
  qblock(grid, 6, groundRow - 3);
  coinRow(grid, 9, groundRow - 3, 2);

  // pit with coin arc lure
  groundBlock(grid, 20, 26, groundRow);
  coinArc(grid, 16, groundRow - 5, 4);

  groundBlock(grid, 29, 40, groundRow);
  pipe(grid, 33, 2);
  pipe(grid, 37, 3);
  enemySpawn(grid, 30, groundRow - 1);
  enemySpawn(grid, 40, groundRow - 1);

  spikes(grid, 43, 45, groundRow);
  groundBlock(grid, 46, 60, groundRow);
  cloudPlatform(grid, 48, 51, groundRow - 5);
  coinRow(grid, 48, groundRow - 6, 4);
  qblock(grid, 55, groundRow - 3);
  brick(grid, 54, groundRow - 3);
  brick(grid, 56, groundRow - 3);
  enemySpawn(grid, 58, groundRow - 1);

  spikes(grid, 61, 63, groundRow);
  groundBlock(grid, 64, 78, groundRow);
  staircase(grid, 66, 4, groundRow - 1, true);
  staircase(grid, 72, 4, groundRow - 1, false);
  enemySpawn(grid, 76, groundRow - 1);

  groundBlock(grid, 82, 90, groundRow);
  cloudPlatform(grid, 84, 88, groundRow - 4);
  coinArc(grid, 84, groundRow - 8, 5);
  prize(grid, 87, groundRow - 9);

  spikes(grid, 91, 93, groundRow);
  groundBlock(grid, 94, 129, groundRow);
  pipe(grid, 98, 2);
  pipe(grid, 102, 4);
  enemySpawn(grid, 100, groundRow - 1);
  enemySpawn(grid, 108, groundRow - 1);
  enemySpawn(grid, 112, groundRow - 1);
  qblock(grid, 116, groundRow - 3);
  qblock(grid, 118, groundRow - 3);
  qblock(grid, 120, groundRow - 3);
  coinRow(grid, 123, groundRow - 3, 4);

  flag(grid, 127, groundRow);

  return {
    name: 'World 1-2', width, height, grid, theme: THEME_DUSK,
    playerStart: { x: 2 * TILE, y: (groundRow - 2) * TILE },
  };
}

function buildWorld3() {
  const width = 150;
  const height = ROWS;
  const groundRow = height - 3;
  const grid = createGrid(width, height);

  groundBlock(grid, 0, 12, groundRow);
  qblock(grid, 5, groundRow - 3);
  enemySpawn(grid, 9, groundRow - 1);

  spikes(grid, 14, 16, groundRow);
  groundBlock(grid, 17, 28, groundRow);
  cloudPlatform(grid, 19, 22, groundRow - 5);
  cloudPlatform(grid, 24, 27, groundRow - 8);
  coinArc(grid, 19, groundRow - 10, 8);
  enemySpawn(grid, 20, groundRow - 1);
  enemySpawn(grid, 26, groundRow - 1);

  spikes(grid, 29, 32, groundRow);
  groundBlock(grid, 33, 45, groundRow);
  pipe(grid, 36, 2);
  pipe(grid, 40, 4);
  pipe(grid, 43, 2);
  enemySpawn(grid, 34, groundRow - 1);
  enemySpawn(grid, 44, groundRow - 1);

  groundBlock(grid, 49, 60, groundRow);
  staircase(grid, 50, 6, groundRow - 1, true);
  staircase(grid, 58, 2, groundRow - 1, false);
  qblock(grid, 53, groundRow - 4);
  coinRow(grid, 54, groundRow - 5, 3);

  spikes(grid, 61, 64, groundRow);
  groundBlock(grid, 65, 80, groundRow);
  cloudPlatform(grid, 67, 70, groundRow - 4);
  cloudPlatform(grid, 72, 75, groundRow - 7);
  cloudPlatform(grid, 77, 79, groundRow - 4);
  enemySpawn(grid, 66, groundRow - 1);
  enemySpawn(grid, 74, groundRow - 1);
  enemySpawn(grid, 79, groundRow - 1);
  coinArc(grid, 71, groundRow - 9, 5);
  prize(grid, 74, groundRow - 10);

  spikes(grid, 81, 84, groundRow);
  groundBlock(grid, 85, 100, groundRow);
  qblock(grid, 88, groundRow - 3);
  qblock(grid, 90, groundRow - 3);
  qblock(grid, 92, groundRow - 3);
  brick(grid, 89, groundRow - 3);
  brick(grid, 91, groundRow - 3);
  enemySpawn(grid, 96, groundRow - 1);
  enemySpawn(grid, 98, groundRow - 1);

  spikes(grid, 101, 105, groundRow);
  groundBlock(grid, 106, 149, groundRow);
  staircase(grid, 108, 6, groundRow - 1, true);
  staircase(grid, 118, 6, groundRow - 1, false);
  coinArc(grid, 109, groundRow - 7, 9);
  pipe(grid, 128, 2);
  pipe(grid, 132, 3);
  pipe(grid, 136, 4);
  enemySpawn(grid, 126, groundRow - 1);
  enemySpawn(grid, 134, groundRow - 1);
  enemySpawn(grid, 140, groundRow - 1);
  enemySpawn(grid, 143, groundRow - 1);
  coinRow(grid, 144, groundRow - 3, 4);

  flag(grid, 147, groundRow);

  return {
    name: 'World 1-3', width, height, grid, theme: THEME_NIGHT,
    playerStart: { x: 2 * TILE, y: (groundRow - 2) * TILE },
  };
}

const LEVELS = [buildWorld1, buildWorld2, buildWorld3];
