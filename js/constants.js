// Global constants shared across all game modules.
const TILE = 40;
const VIEW_W = 960;
const VIEW_H = 520;
const ROWS = VIEW_H / TILE; // 13 visible rows

const GRAVITY = 0.62;
const MAX_FALL_SPEED = 18;
const MOVE_ACCEL = 0.55;
const MOVE_MAX = 4.6;
const FRICTION = 0.82;
const JUMP_VELOCITY = -13.2;
const JUMP_HOLD_BOOST = -0.42; // extra upward accel while jump held, early in the jump
const JUMP_HOLD_FRAMES = 12;
const STOMP_BOUNCE = -8.5;

const STARTING_LIVES = 3;
const LEVEL_TIME = 400; // arcade-style time budget

const SCORE = {
  COIN: 100,
  PRIZE: 750,
  BLOCK_COIN: 50,
  STOMP: 200,
  LEVEL_TIME_MULT: 5, // per leftover second
};

const TILE_CHARS = {
  EMPTY: ' ',
  GROUND: '#',
  BRICK: '=',
  QBLOCK: '?',
  USED: 'u',
  PIPE: 'p',
  SPIKE: 'X',
  COIN: 'C',
  PRIZE: 'J',
  ENEMY: 'G',
  FLAG: 'F',
  CLOUD_PLATFORM: '-',
};

const SOLID_TILES = new Set([
  TILE_CHARS.GROUND,
  TILE_CHARS.BRICK,
  TILE_CHARS.QBLOCK,
  TILE_CHARS.USED,
  TILE_CHARS.PIPE,
  TILE_CHARS.CLOUD_PLATFORM,
]);

const GameState = {
  START: 'start',
  PLAYING: 'playing',
  PAUSED: 'paused',
  LEVEL_COMPLETE: 'level_complete',
  GAME_OVER: 'game_over',
  LEADERBOARD: 'leaderboard',
};
