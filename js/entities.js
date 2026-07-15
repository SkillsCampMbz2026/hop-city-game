// Entity classes (player, enemies, coins) and tile-grid collision helpers.

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function tileAt(level, tx, ty) {
  if (ty < 0 || ty >= level.grid.length || tx < 0 || tx >= level.width) return TILE_CHARS.EMPTY;
  return level.grid[ty][tx];
}

function setTileAt(level, tx, ty, ch) {
  if (ty < 0 || ty >= level.grid.length || tx < 0 || tx >= level.width) return;
  level.grid[ty][tx] = ch;
}

function isSolidForSide(ch) {
  return ch === TILE_CHARS.GROUND || ch === TILE_CHARS.BRICK || ch === TILE_CHARS.QBLOCK || ch === TILE_CHARS.USED || ch === TILE_CHARS.PIPE;
}

// ------------------------------------------------------------- PLAYER ----
function createPlayer(x, y) {
  return {
    x, y, w: 30, h: 38, offX: 5, offY: 2,
    vx: 0, vy: 0,
    onGround: false,
    facing: 1,
    jumpHeld: false,
    jumpFrames: 0,
    coyote: 0,
    invincible: 0,
    hurtFlash: 0,
    dead: false,
    winPose: false,
    animTimer: 0,
    animFrame: 0,
    state: 'idle', // idle | run | jump
  };
}

function box(entity) {
  return { x: entity.x + entity.offX, y: entity.y + entity.offY, w: entity.w, h: entity.h };
}

// Moves an axis-aligned entity through the tile grid, resolving collisions
// per-axis. Cloud platforms are one-way (solid only when landing from above).
function moveEntity(level, entity, onHitCeiling, onLand) {
  const b = box(entity);
  const prevBottom = b.y + b.h;

  // --- horizontal ---
  entity.x += entity.vx;
  let bb = box(entity);
  const stepY0 = Math.floor(bb.y / TILE);
  const stepY1 = Math.floor((bb.y + bb.h - 1) / TILE);
  if (entity.vx > 0) {
    const tx = Math.floor((bb.x + bb.w) / TILE);
    for (let ty = stepY0; ty <= stepY1; ty++) {
      if (isSolidForSide(tileAt(level, tx, ty))) {
        entity.x = tx * TILE - entity.offX - entity.w;
        entity.vx = 0;
        break;
      }
    }
  } else if (entity.vx < 0) {
    const tx = Math.floor(bb.x / TILE);
    for (let ty = stepY0; ty <= stepY1; ty++) {
      if (isSolidForSide(tileAt(level, tx, ty))) {
        entity.x = (tx + 1) * TILE - entity.offX;
        entity.vx = 0;
        break;
      }
    }
  }

  // --- vertical ---
  entity.y += entity.vy;
  bb = box(entity);
  const stepX0 = Math.floor(bb.x / TILE);
  const stepX1 = Math.floor((bb.x + bb.w - 1) / TILE);
  entity.onGround = false;
  if (entity.vy > 0) {
    const ty = Math.floor((bb.y + bb.h) / TILE);
    for (let tx = stepX0; tx <= stepX1; tx++) {
      const ch = tileAt(level, tx, ty);
      const solid = isSolidForSide(ch) || (ch === TILE_CHARS.CLOUD_PLATFORM && prevBottom <= ty * TILE + 1);
      if (solid) {
        entity.y = ty * TILE - entity.offY - entity.h;
        entity.vy = 0;
        entity.onGround = true;
        entity.coyote = 6;
        if (onLand) onLand();
        break;
      }
    }
  } else if (entity.vy < 0) {
    const ty = Math.floor(bb.y / TILE);
    for (let tx = stepX0; tx <= stepX1; tx++) {
      const ch = tileAt(level, tx, ty);
      if (isSolidForSide(ch)) {
        entity.y = (ty + 1) * TILE - entity.offY;
        entity.vy = 0;
        if (onHitCeiling) onHitCeiling(tx, ty);
        break;
      }
    }
  }
}

function updatePlayer(player, input, level, callbacks) {
  if (player.dead) {
    player.vy += GRAVITY;
    player.y += player.vy;
    return;
  }

  const wantLeft = input.left;
  const wantRight = input.right;

  if (wantLeft && !wantRight) {
    player.vx = Math.max(player.vx - MOVE_ACCEL, -MOVE_MAX);
    player.facing = -1;
  } else if (wantRight && !wantLeft) {
    player.vx = Math.min(player.vx + MOVE_ACCEL, MOVE_MAX);
    player.facing = 1;
  } else {
    player.vx *= FRICTION;
    if (Math.abs(player.vx) < 0.05) player.vx = 0;
  }

  if (player.coyote > 0) player.coyote--;

  if (input.jumpPressed && (player.onGround || player.coyote > 0)) {
    player.vy = JUMP_VELOCITY;
    player.onGround = false;
    player.coyote = 0;
    player.jumpHeld = true;
    player.jumpFrames = JUMP_HOLD_FRAMES;
    callbacks.onJump && callbacks.onJump();
  }
  if (input.jumpDown && player.jumpHeld && player.jumpFrames > 0) {
    player.vy += JUMP_HOLD_BOOST;
    player.jumpFrames--;
  }
  if (!input.jumpDown) player.jumpHeld = false;

  player.vy = Math.min(player.vy + GRAVITY, MAX_FALL_SPEED);

  moveEntity(level, player,
    (tx, ty) => callbacks.onHitCeiling && callbacks.onHitCeiling(tx, ty),
    () => {});

  if (player.invincible > 0) player.invincible--;
  if (player.hurtFlash > 0) player.hurtFlash--;

  // animation state
  if (!player.onGround) player.state = 'jump';
  else if (Math.abs(player.vx) > 0.3) player.state = 'run';
  else player.state = 'idle';

  player.animTimer++;
  if (player.animTimer > 6) {
    player.animTimer = 0;
    player.animFrame = 1 - player.animFrame;
  }
}

// ------------------------------------------------------------- ENEMY -----
function createEnemy(x, y) {
  return {
    x, y, w: 30, h: 30, offX: 5, offY: 6,
    dir: -1, vx: -1.1, vy: 0,
    alive: true,
    squashed: false,
    squashTimer: 0,
    animTimer: 0,
    animFrame: 0,
    onGround: false,
  };
}

// Returns true once the enemy's squash animation has finished and it can
// be removed from the world.
function updateEnemy(enemy, level, speed = 1.1) {
  if (enemy.squashed) {
    enemy.squashTimer--;
    return enemy.squashTimer <= 0;
  }
  enemy.vx = enemy.dir * speed;
  enemy.vy = Math.min(enemy.vy + GRAVITY, MAX_FALL_SPEED);
  moveEntity(level, enemy, null, null);
  if (enemy.vx === 0) enemy.dir *= -1; // hit a wall -- turn around

  enemy.animTimer++;
  if (enemy.animTimer > 10) {
    enemy.animTimer = 0;
    enemy.animFrame = 1 - enemy.animFrame;
  }
  return false;
}

// ------------------------------------------------------------- COIN ------
function createCoin(x, y) {
  return { x, y, collected: false, phase: Math.random() * Math.PI * 2 };
}

// ---------------------------------------------------------- PARTICLES ----
function createParticle(x, y, vx, vy, color, size, life) {
  return { x, y, vx, vy, color, size, life, maxLife: life };
}

function updateParticle(p) {
  p.x += p.vx;
  p.y += p.vy;
  p.vy += GRAVITY * 0.4;
  p.life--;
  return p.life > 0;
}

function spawnCoinBurst(particles, x, y) {
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8;
    particles.push(createParticle(x, y, Math.cos(angle) * 2.5, Math.sin(angle) * 2.5 - 1, '#ffd23f', 4, 24));
  }
}

function spawnStompPoof(particles, x, y) {
  for (let i = 0; i < 6; i++) {
    particles.push(createParticle(x, y, (Math.random() - 0.5) * 3, -Math.random() * 2, '#c9b8a8', 3, 18));
  }
}

function spawnBrickDebris(particles, x, y) {
  const colors = ['#b1470f', '#8f3608', '#e07a2f'];
  for (let i = 0; i < 6; i++) {
    particles.push(createParticle(
      x + TILE / 2, y + TILE / 2,
      (Math.random() - 0.5) * 5, -Math.random() * 6 - 2,
      colors[i % colors.length], 6, 30,
    ));
  }
}

// ------------------------------------------------------- FLOATING TEXT ---
function createFloatingScore(x, y, text, color = '#fff2a8') {
  return { x, y, text, color, life: 40, maxLife: 40 };
}

function updateFloatingScore(f) {
  f.y -= 0.6;
  f.life--;
  return f.life > 0;
}

// -------------------------------------------------------- BLOCK BUMPS ----
// Keyed by "tx,ty" -> { offset, velocity }, driving a small squash/bounce
// animation whenever a question/brick block is hit from below.
function createBumpMap() { return new Map(); }

function triggerBump(bumpMap, tx, ty) {
  bumpMap.set(`${tx},${ty}`, { offset: 0, velocity: -6 });
}

function updateBumps(bumpMap) {
  for (const [key, b] of bumpMap) {
    b.velocity += 0.9;
    b.offset += b.velocity;
    if (b.offset >= 0) bumpMap.delete(key);
  }
}
