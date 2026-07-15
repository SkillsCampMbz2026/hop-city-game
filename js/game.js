// Main game loop: state machine, input, camera, rendering, HUD and menus.

(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const hud = {
    score: document.getElementById('hud-score'),
    coins: document.getElementById('hud-coins'),
    prizes: document.getElementById('hud-prizes'),
    world: document.getElementById('hud-world'),
    time: document.getElementById('hud-time'),
    lives: document.getElementById('hud-lives'),
  };

  const overlays = {
    start: document.getElementById('overlay-start'),
    pause: document.getElementById('overlay-pause'),
    levelcomplete: document.getElementById('overlay-levelcomplete'),
    gameover: document.getElementById('overlay-gameover'),
    leaderboard: document.getElementById('overlay-leaderboard'),
  };

  function showOverlay(name) {
    Object.values(overlays).forEach((el) => el.classList.add('hidden'));
    overlays[name].classList.remove('hidden');
  }
  function hideOverlays() {
    Object.values(overlays).forEach((el) => el.classList.add('hidden'));
  }

  // ------------------------------------------------------------- STATE ---
  let state = GameState.START;
  let levelIndex = 0;
  let level = null;
  let player = null;
  let enemies = [];
  let coins = [];
  let prizes = [];
  let particles = [];
  let floatingTexts = [];
  let bumpMap = createBumpMap();
  let camera = { x: 0 };
  let decorations = { hills: [], hills2: [], clouds: [], bushes: [], stars: [] };
  let flagPos = null;

  let score = 0;
  let coinCount = 0;
  let prizeCount = 0;
  let lives = STARTING_LIVES;
  let timeLeft = LEVEL_TIME;
  let timeAccum = 0;

  const input = { left: false, right: false, jumpDown: false, jumpPressed: false };

  // ------------------------------------------------------------- INPUT ---
  window.addEventListener('keydown', (e) => {
    Sfx.unlock();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') {
      if (!input.jumpDown) input.jumpPressed = true;
      input.jumpDown = true;
    }
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') togglePause();
    if (e.key === 'Enter' && state === GameState.START) startGame();
  });
  window.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') input.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') input.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W' || e.key === ' ') input.jumpDown = false;
  });

  function bindTouchButton(id, key) {
    const button = document.getElementById(id);
    const press = (e) => {
      e.preventDefault();
      Sfx.unlock();
      if (key === 'jump' && !input.jumpDown) input.jumpPressed = true;
      if (key === 'jump') input.jumpDown = true;
      else input[key] = true;
      button.classList.add('active');
    };
    const release = (e) => {
      e.preventDefault();
      if (key === 'jump') input.jumpDown = false;
      else input[key] = false;
      button.classList.remove('active');
    };
    button.addEventListener('pointerdown', press);
    button.addEventListener('pointerup', release);
    button.addEventListener('pointercancel', release);
    button.addEventListener('pointerleave', release);
  }
  bindTouchButton('touch-left', 'left');
  bindTouchButton('touch-right', 'right');
  bindTouchButton('touch-jump', 'jump');

  // -------------------------------------------------------- LEVEL LOAD ---
  function generateDecorations(width) {
    const hills = [];
    const hills2 = [];
    const clouds = [];
    const bushes = [];
    const worldPx = width * TILE;
    for (let x = 100; x < worldPx; x += 340 + Math.random() * 140) {
      hills.push({ x, radius: 90 + Math.random() * 60 });
    }
    for (let x = 60; x < worldPx; x += 260 + Math.random() * 160) {
      hills2.push({ x, radius: 70 + Math.random() * 50 });
    }
    for (let x = 40; x < worldPx; x += 220 + Math.random() * 200) {
      clouds.push({ x, y: 60 + Math.random() * 120, scale: 0.8 + Math.random() * 0.6 });
    }
    for (let x = 80; x < worldPx; x += 180 + Math.random() * 160) {
      bushes.push({ x, scale: 0.8 + Math.random() * 0.5 });
    }
    const stars = [];
    for (let x = 20; x < worldPx; x += 60 + Math.random() * 60) {
      stars.push({ x, y: 20 + Math.random() * 200, size: 1 + Math.random() * 2, phase: Math.random() * Math.PI * 2 });
    }
    return { hills, hills2, clouds, bushes, stars };
  }

  function loadLevel(index) {
    level = LEVELS[index]();
    enemies = [];
    coins = [];
    prizes = [];
    particles = [];
    floatingTexts = [];
    bumpMap = createBumpMap();
    flagPos = null;

    for (let y = 0; y < level.height; y++) {
      for (let x = 0; x < level.width; x++) {
        const ch = level.grid[y][x];
        if (ch === TILE_CHARS.COIN) {
          coins.push(createCoin(x * TILE, y * TILE));
          level.grid[y][x] = TILE_CHARS.EMPTY;
        } else if (ch === TILE_CHARS.PRIZE) {
          prizes.push(createCoin(x * TILE, y * TILE));
          level.grid[y][x] = TILE_CHARS.EMPTY;
        } else if (ch === TILE_CHARS.ENEMY) {
          enemies.push(createEnemy(x * TILE, y * TILE));
          level.grid[y][x] = TILE_CHARS.EMPTY;
        } else if (ch === TILE_CHARS.FLAG) {
          flagPos = { x: x * TILE, groundY: y * TILE };
        }
      }
    }

    player = createPlayer(level.playerStart.x, level.playerStart.y);
    decorations = generateDecorations(level.width);
    camera.x = 0;
    timeLeft = LEVEL_TIME;
    timeAccum = 0;
    hud.world.textContent = `1-${index + 1}`;
  }

  function startGame() {
    score = 0;
    coinCount = 0;
    prizeCount = 0;
    lives = STARTING_LIVES;
    levelIndex = 0;
    loadLevel(levelIndex);
    state = GameState.PLAYING;
    hideOverlays();
  }

  function respawnInLevel() {
    player = createPlayer(level.playerStart.x, level.playerStart.y);
    camera.x = 0;
    timeLeft = LEVEL_TIME;
  }

  // Shared "instant death" flow used by pits, spikes-while-timed-out, etc:
  // freeze the player, play a death cue, then either respawn or end the run.
  function killPlayer() {
    if (player.dead) return;
    player.dead = true;
    Sfx.death();
    lives--;
    setTimeout(() => {
      if (lives <= 0) endRun(false);
      else { respawnInLevel(); state = GameState.PLAYING; }
    }, 700);
  }

  // ---------------------------------------------------------- GAME OVER --
  function endRun(won) {
    state = GameState.GAME_OVER;
    document.getElementById('gameover-title').textContent = won ? 'WORLD COMPLETE! YOU WIN!' : 'GAME OVER';
    const statsEl = document.querySelector('#overlay-gameover .stats');
    statsEl.innerHTML = `SCORE: ${score}<br>COINS: ${coinCount}<br>PRIZES: ${prizeCount}<br>WORLD REACHED: 1-${levelIndex + 1}`;

    const entryEl = document.getElementById('score-entry');
    if (Leaderboard.qualifies(score)) {
      entryEl.classList.remove('hidden');
      const input2 = document.getElementById('name-input');
      input2.value = '';
      showOverlay('gameover');
      setTimeout(() => input2.focus(), 50);
    } else {
      entryEl.classList.add('hidden');
      showOverlay('gameover');
    }
  }

  function hurtPlayer() {
    if (player.invincible > 0 || player.dead) return;
    lives--;
    Sfx.death();
    if (lives <= 0) {
      player.dead = true;
      player.vy = -10;
      setTimeout(() => endRun(false), 900);
    } else {
      player.invincible = 120;
      player.hurtFlash = 120;
      player.vx = player.facing * -3;
      player.vy = -6;
    }
  }

  // ------------------------------------------------------------- UPDATE --
  function updateHUD() {
    hud.score.textContent = String(score).padStart(6, '0');
    hud.coins.textContent = String(coinCount).padStart(2, '0');
    hud.prizes.textContent = String(prizeCount).padStart(2, '0');
    hud.time.textContent = String(Math.max(Math.ceil(timeLeft), 0)).padStart(3, '0');
    hud.lives.textContent = `x${Math.max(lives, 0)}`;
  }

  function update() {
    if (state !== GameState.PLAYING) return;

    timeAccum++;
    if (timeAccum % 60 === 0) {
      timeLeft--;
      if (timeLeft <= 0 && !player.dead) killPlayer();
    }

    updatePlayer(player, input, level, {
      onJump: () => Sfx.jump(),
      onHitCeiling: (tx, ty) => {
        const ch = tileAt(level, tx, ty);
        if (ch === TILE_CHARS.QBLOCK) {
          setTileAt(level, tx, ty, TILE_CHARS.USED);
          triggerBump(bumpMap, tx, ty);
          score += SCORE.BLOCK_COIN;
          coinCount++;
          spawnCoinBurst(particles, tx * TILE + TILE / 2, ty * TILE);
          floatingTexts.push(createFloatingScore(tx * TILE + TILE / 2 - camera.x, ty * TILE, '+50'));
          Sfx.coin();
        } else if (ch === TILE_CHARS.BRICK) {
          setTileAt(level, tx, ty, TILE_CHARS.EMPTY);
          spawnBrickDebris(particles, tx * TILE, ty * TILE);
          score += SCORE.BLOCK_COIN;
          floatingTexts.push(createFloatingScore(tx * TILE + TILE / 2 - camera.x, ty * TILE, '+50'));
          Sfx.breakBlock();
        } else if (ch === TILE_CHARS.USED) {
          Sfx.bump();
        }
      },
    });
    input.jumpPressed = false;

    // fell into a pit
    if (player.y > level.height * TILE + 100 && !player.dead) killPlayer();

    // spikes
    if (!player.dead && player.invincible <= 0) {
      const pb = box(player);
      const tx0 = Math.floor(pb.x / TILE), tx1 = Math.floor((pb.x + pb.w - 1) / TILE);
      const ty0 = Math.floor(pb.y / TILE), ty1 = Math.floor((pb.y + pb.h - 1) / TILE);
      outer:
      for (let ty = ty0; ty <= ty1; ty++) {
        for (let tx = tx0; tx <= tx1; tx++) {
          if (tileAt(level, tx, ty) === TILE_CHARS.SPIKE) { hurtPlayer(); break outer; }
        }
      }
    }

    // coins
    const pb = box(player);
    for (const c of coins) {
      if (c.collected) continue;
      c.phase += 0.12;
      if (player.dead) continue;
      const cb = { x: c.x + 8, y: c.y + 4, w: TILE - 16, h: TILE - 8 };
      if (rectsOverlap(pb, cb)) {
        c.collected = true;
        score += SCORE.COIN;
        coinCount++;
        spawnCoinBurst(particles, c.x + TILE / 2, c.y + TILE / 2);
        floatingTexts.push(createFloatingScore(c.x + TILE / 2 - camera.x, c.y, '+100'));
        Sfx.coin();
      }
    }

    // rare prizes reward exploration and harder jumps
    for (const prize of prizes) {
      if (prize.collected) continue;
      prize.phase += 0.07;
      if (player.dead) continue;
      const prizeBox = { x: prize.x + 7, y: prize.y + 3, w: TILE - 14, h: TILE - 6 };
      if (rectsOverlap(pb, prizeBox)) {
        prize.collected = true;
        score += SCORE.PRIZE;
        prizeCount++;
        for (let i = 0; i < 14; i++) {
          const angle = (Math.PI * 2 * i) / 14;
          particles.push(createParticle(
            prize.x + TILE / 2, prize.y + TILE / 2,
            Math.cos(angle) * 3.5, Math.sin(angle) * 3.5 - 1,
            i % 2 ? '#65fff3' : '#8f70ff', 5, 32,
          ));
        }
        floatingTexts.push(createFloatingScore(prize.x + TILE / 2 - camera.x, prize.y, '+750 PRIZE!', '#65fff3'));
        Sfx.powerup();
      }
    }

    // enemies
    for (const e of enemies) {
      const removed = updateEnemy(e, level, 1.1);
      if (removed || e.y > level.height * TILE + 200) e.alive = false;
    }
    if (!player.dead) {
      const wasFalling = player.vy > 0;
      for (const e of enemies) {
        if (!e.alive || e.squashed) continue;
        const eb = box(e);
        if (!rectsOverlap(pb, eb)) continue;
        const playerFoot = pb.y + pb.h;
        const stomp = wasFalling && playerFoot <= eb.y + eb.h * 0.6;
        if (stomp) {
          e.squashed = true;
          e.squashTimer = 22;
          player.vy = STOMP_BOUNCE;
          score += SCORE.STOMP;
          spawnStompPoof(particles, eb.x + eb.w / 2, eb.y);
          floatingTexts.push(createFloatingScore(eb.x + eb.w / 2 - camera.x, eb.y, '+200'));
          Sfx.stomp();
        } else if (player.invincible <= 0) {
          hurtPlayer();
        }
      }
    }
    enemies = enemies.filter((e) => e.alive !== false);

    // flag
    if (flagPos && !player.dead) {
      const flagBox = { x: flagPos.x, y: 0, w: TILE, h: level.height * TILE };
      if (rectsOverlap(pb, flagBox)) {
        const bonus = Math.max(Math.ceil(timeLeft), 0) * SCORE.LEVEL_TIME_MULT;
        score += bonus;
        Sfx.levelComplete();
        state = GameState.LEVEL_COMPLETE;
        const statsEl = document.querySelector('#overlay-levelcomplete .stats');
        statsEl.innerHTML = `TIME BONUS: +${bonus}<br>SCORE: ${score}<br>COINS: ${coinCount}<br>PRIZES: ${prizeCount}`;
        const nextBtn = document.getElementById('btn-next');
        nextBtn.textContent = levelIndex >= LEVELS.length - 1 ? 'FINISH' : 'NEXT WORLD';
        showOverlay('levelcomplete');
      }
    }

    updateBumps(bumpMap);
    particles = particles.filter(updateParticle);
    floatingTexts = floatingTexts.filter(updateFloatingScore);

    // camera
    const maxCamX = Math.max(level.width * TILE - VIEW_W, 0);
    camera.x = Math.max(0, Math.min(player.x - VIEW_W / 2, maxCamX));

    updateHUD();
  }

  // ------------------------------------------------------------ RENDER ---
  function drawBackground() {
    const t = level.theme;
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, t.skyTop);
    grad.addColorStop(1, t.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    if (t.sky === 'night') {
      drawStars(ctx, decorations.stars, camera.x, 0.15, timeAccum);
      drawMoon(ctx, VIEW_W - 130, 90, 34);
    } else if (t.sky === 'dusk') {
      drawStars(ctx, decorations.stars, camera.x, 0.15, timeAccum);
      drawSun(ctx, VIEW_W - 150, 130, 46);
    } else {
      drawSun(ctx, 130, 90, 40);
    }

    const groundY = VIEW_H - 3 * TILE + TILE * 0.6;
    for (const h of decorations.hills2) {
      const sx = h.x - camera.x * 0.35;
      if (sx < -h.radius || sx > VIEW_W + h.radius) continue;
      drawHill(ctx, sx, groundY + 20, h.radius, t.hill2);
    }
    for (const h of decorations.hills) {
      const sx = h.x - camera.x * 0.55;
      if (sx < -h.radius || sx > VIEW_W + h.radius) continue;
      drawHill(ctx, sx, groundY + 30, h.radius, t.hill);
    }
    for (const c of decorations.clouds) {
      const sx = c.x - camera.x * 0.2;
      if (sx < -60 || sx > VIEW_W + 60) continue;
      drawCloud(ctx, sx, c.y, c.scale);
    }
    for (const b of decorations.bushes) {
      const sx = b.x - camera.x * 0.7;
      if (sx < -40 || sx > VIEW_W + 40) continue;
      drawBush(ctx, sx, groundY + 46, b.scale);
    }
  }

  const TILE_SPRITES = {
    [TILE_CHARS.GROUND]: GROUND_TILE,
    [TILE_CHARS.BRICK]: BRICK_TILE,
    [TILE_CHARS.QBLOCK]: QBLOCK_TILE,
    [TILE_CHARS.USED]: USED_BLOCK_TILE,
  };

  function drawTiles() {
    const tx0 = Math.max(Math.floor(camera.x / TILE) - 1, 0);
    const tx1 = Math.min(Math.ceil((camera.x + VIEW_W) / TILE) + 1, level.width - 1);
    for (let ty = 0; ty < level.height; ty++) {
      for (let tx = tx0; tx <= tx1; tx++) {
        const ch = level.grid[ty][tx];
        if (ch === TILE_CHARS.EMPTY) continue;
        const sx = tx * TILE - camera.x;
        const sy = ty * TILE;
        if (ch === TILE_CHARS.PIPE) {
          const isTop = tileAt(level, tx, ty - 1) !== TILE_CHARS.PIPE;
          drawPipeSegment(ctx, sx, sy, TILE, TILE, isTop);
          continue;
        }
        if (ch === TILE_CHARS.SPIKE) { drawSpikeTile(ctx, sx, sy); continue; }
        if (ch === TILE_CHARS.CLOUD_PLATFORM) {
          const grad = ctx.createLinearGradient(sx, sy, sx, sy + TILE * 0.5);
          grad.addColorStop(0, '#fdfdfd');
          grad.addColorStop(1, '#c7d6e6');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.roundRect(sx, sy + TILE * 0.15, TILE, TILE * 0.4, 8);
          ctx.fill();
          continue;
        }
        let sprite = TILE_SPRITES[ch];
        if (ch === TILE_CHARS.GROUND && tileAt(level, tx, ty - 1) === TILE_CHARS.GROUND) {
          sprite = GROUND_TILE_UNDER;
        }
        let drawSy = sy;
        if ((ch === TILE_CHARS.QBLOCK || ch === TILE_CHARS.BRICK) && bumpMap.has(`${tx},${ty}`)) {
          drawSy += bumpMap.get(`${tx},${ty}`).offset;
        }
        if (ch === TILE_CHARS.QBLOCK) {
          const blink = Math.sin(timeAccum * 0.15) > 0;
          sprite = blink ? QBLOCK_TILE : QBLOCK_HIT_TILE;
        }
        if (sprite) drawSpriteGrid(ctx, sprite, BLOCK_PALETTE, sx, drawSy, SPRITE_SCALE, false);
      }
    }
  }

  function drawCoins() {
    for (const c of coins) {
      if (c.collected) continue;
      const sx = c.x + TILE / 2 - camera.x;
      const sy = c.y + TILE / 2 + Math.sin(c.phase) * 2;
      drawCoin(ctx, sx, sy, TILE * 0.32, c.phase);
    }
  }

  function drawPrizes() {
    for (const prize of prizes) {
      if (prize.collected) continue;
      const sx = prize.x + TILE / 2 - camera.x;
      const sy = prize.y + TILE / 2 + Math.sin(prize.phase * 1.4) * 5;
      drawPrize(ctx, sx, sy, prize.phase);
    }
  }

  function drawFlag() {
    if (!flagPos) return;
    const sx = flagPos.x - camera.x;
    if (sx < -60 || sx > VIEW_W + 60) return;
    drawFlagpole(ctx, sx + 16, 0, flagPos.groundY, timeAccum * 0.05);
  }

  function drawEnemies() {
    for (const e of enemies) {
      const sx = e.x - camera.x;
      if (sx < -TILE || sx > VIEW_W + TILE) continue;
      if (e.squashed) {
        drawSpriteGrid(ctx, ENEMY_SQUASH, ENEMY_PALETTE, sx, e.y + TILE / 2, SPRITE_SCALE, false);
      } else {
        const frame = e.animFrame === 0 ? ENEMY_WALK1 : ENEMY_WALK2;
        drawSpriteGrid(ctx, frame, ENEMY_PALETTE, sx, e.y, SPRITE_SCALE, e.dir > 0);
      }
    }
  }

  function drawPlayer() {
    const sx = player.x - camera.x;
    if (player.hurtFlash > 0 && Math.floor(player.hurtFlash / 4) % 2 === 0) return; // blink while invincible
    let frame;
    if (player.dead) frame = PLAYER_SQUASH;
    else if (player.state === 'jump') frame = PLAYER_JUMP;
    else if (player.state === 'run') frame = player.animFrame === 0 ? PLAYER_RUN1 : PLAYER_RUN2;
    else frame = PLAYER_IDLE;
    // A tiny grounded shadow and idle breathing make the hero feel anchored
    // without sacrificing the crisp pixel-art silhouette.
    if (!player.dead) {
      ctx.save();
      ctx.globalAlpha = player.onGround ? 0.24 : 0.1;
      ctx.fillStyle = '#11182b';
      ctx.beginPath();
      ctx.ellipse(sx + TILE / 2, player.y + TILE - 1, player.onGround ? 15 : 10, 4, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    const idleBob = player.state === 'idle' ? Math.sin(timeAccum * 0.08) : 0;
    drawSpriteGrid(ctx, frame, PLAYER_PALETTE, sx, player.y + idleBob, SPRITE_SCALE, player.facing < 0);
  }

  function drawParticles() {
    for (const p of particles) drawParticle(ctx, { ...p, x: p.x - camera.x });
  }

  function drawFloatingTexts() {
    ctx.save();
    ctx.font = 'bold 14px monospace';
    ctx.textAlign = 'center';
    for (const f of floatingTexts) {
      ctx.globalAlpha = Math.max(f.life / f.maxLife, 0);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.restore();
  }

  function render() {
    ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (state === GameState.START) return;
    if (!level) return;
    drawBackground();
    drawTiles();
    drawCoins();
    drawPrizes();
    drawFlag();
    drawEnemies();
    drawPlayer();
    drawParticles();
    drawFloatingTexts();
  }

  function loop() {
    update();
    render();
    requestAnimationFrame(loop);
  }

  // -------------------------------------------------------------- MENUS --
  function togglePause() {
    if (state === GameState.PLAYING) {
      state = GameState.PAUSED;
      showOverlay('pause');
    } else if (state === GameState.PAUSED) {
      state = GameState.PLAYING;
      hideOverlays();
    }
  }

  function renderLeaderboard() {
    const list = document.getElementById('leaderboard-list');
    const entries = Leaderboard.getAll();
    if (entries.length === 0) {
      list.innerHTML = '<li class="empty">NO SCORES YET -- BE THE FIRST!</li>';
      return;
    }
    list.innerHTML = entries.map((e, i) => {
      const date = new Date(e.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      return `<li><span class="rank">${i + 1}</span><span class="player-name">${e.name}</span><span class="score-meta">W1-${e.world} · ${date}</span><span class="board-score">${String(e.score).padStart(6, '0')}</span></li>`;
    }).join('');
  }

  document.getElementById('btn-start').addEventListener('click', () => { Sfx.select(); startGame(); });
  document.getElementById('btn-leaderboard').addEventListener('click', () => {
    Sfx.select();
    renderLeaderboard();
    showOverlay('leaderboard');
  });
  document.getElementById('btn-close-leaderboard').addEventListener('click', () => {
    Sfx.select();
    showOverlay('start');
  });
  document.getElementById('btn-clear-scores').addEventListener('click', () => {
    Leaderboard.clear();
    renderLeaderboard();
  });
  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-quit').addEventListener('click', () => {
    state = GameState.START;
    showOverlay('start');
  });
  document.getElementById('btn-next').addEventListener('click', () => {
    Sfx.select();
    if (levelIndex >= LEVELS.length - 1) {
      endRun(true);
    } else {
      levelIndex++;
      loadLevel(levelIndex);
      state = GameState.PLAYING;
      hideOverlays();
    }
  });
  document.getElementById('btn-retry').addEventListener('click', () => { Sfx.select(); startGame(); });
  document.getElementById('btn-menu').addEventListener('click', () => {
    Sfx.select();
    state = GameState.START;
    showOverlay('start');
  });
  const muteBtn = document.getElementById('btn-mute');
  const muteStateEl = document.getElementById('hud-mute-state');
  function refreshMuteUI() {
    const muted = Sfx.isMuted();
    muteStateEl.textContent = muted ? 'OFF' : 'ON';
    muteBtn.classList.toggle('muted', muted);
  }
  muteBtn.addEventListener('click', () => {
    Sfx.toggleMute();
    refreshMuteUI();
    if (!Sfx.isMuted()) Sfx.select();
  });
  refreshMuteUI();

  document.getElementById('btn-submit-score').addEventListener('click', submitScore);
  document.getElementById('name-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') submitScore();
  });
  function submitScore() {
    const name = document.getElementById('name-input').value || 'REX';
    Leaderboard.submit(name, score, levelIndex + 1);
    document.getElementById('score-entry').classList.add('hidden');
  }

  updateHUD();
  requestAnimationFrame(loop);
})();
