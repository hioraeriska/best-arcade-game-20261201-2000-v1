// attract.js — the cabinet's attract mode: an autopilot that plays the game
// behind the title screen, and fixed demo states used to photograph the game.
// Every demo state is a real game state rendered by the same code as live play.

export function autopilot(G, dt) {
  const p = G.player;
  if (p.dead) return;
  // Steer under the nearest threat, drift toward the richest target.
  let targetX = p.x;
  let danger = null;
  for (const e of G.enemies.list) {
    if (e.y < p.y && e.y > p.y - 260 && Math.abs(e.x - p.x) < 90) {
      if (!danger || e.y > danger.y) danger = e;
    }
  }
  for (const b of G.bullets.enemy) {
    if (b.y < p.y && b.y > p.y - 200 && Math.abs(b.x - p.x) < 70) {
      if (!danger || b.y > (danger.y || 0)) danger = { x: b.x, y: b.y };
    }
  }
  if (danger) {
    // Dodge away from the threat, toward open sky.
    targetX = danger.x < p.x ? p.x + 130 : p.x - 130;
  } else {
    let best = null;
    for (const e of G.enemies.list) {
      if (e.y < p.y && (!best || e.y > best.y)) best = e;
    }
    if (best) targetX = best.x;
  }
  targetX = Math.max(40, Math.min(G.w - 40, targetX));
  const dx = targetX - p.x;
  const step = Math.max(-p.speed * dt, Math.min(p.speed * dt, dx));
  p.x += step;
  // Hold a mid-field line so the demo frame keeps the ship visible.
  const wantY = G.h - 150;
  const dy = wantY - p.y;
  p.y += Math.max(-p.speed * 0.6 * dt, Math.min(p.speed * 0.6 * dt, dy));
  // Bomb only when the sky is full of enemy fire.
  if (G.bullets.enemy.length > 14 && p.bombs > 0 && G.state === 'playing') {
    G.useBomb();
  }
}

// Run the simulation forward without drawing, so a screenshot opens mid-action.
export function fastForward(G, seconds) {
  const step = 1 / 60;
  const n = Math.floor(seconds / step);
  for (let i = 0; i < n; i++) {
    autopilot(G, step);
    G.updatePlaying(step, true);
    if (G.state !== 'playing') break;
  }
}

export function applyShot(G, name) {
  // After a fast-forward the autopilot may have lost a ship; a photograph
  // needs the ship on screen, so revive it and clear any stale death text.
  function reviveForPhoto() {
    G.particles.clear();
    if (G.player.dead || G.dying) {
      G.player.reset();
      G.dying = false;
      G.state = 'playing';
      G.player.x = G.w / 2;
      G.player.y = G.h - 150;
    }
    G.player.invuln = 0;
  }

  if (name === 'title') {
    // Title over a live attract game: the cabinet idles, playing itself.
    // The attract ship cannot die mid-photograph: it is invulnerable here.
    G.state = 'title';
    G.startRun(true);
    G.player.invuln = 9999;
    fastForward(G, 9);
    reviveForPhoto();
    // Attract-mode kills do not count: the title screen opens on zero.
    G.score = 0;
    G.combo = 0;
    G.multiplier = 1;
    G.comboTimer = 0;
    G.state = 'title';
    return;
  }
  if (name === 'play') {
    G.state = 'playing';
    G.startRun(true);
    fastForward(G, 7);
    reviveForPhoto();
    G.score = 8240;
    G.combo = 11;
    G.multiplier = 2;
    G.comboTimer = 2.4;
    G.player.bombs = 2;
    G.player.spreadT = 7;
    G.bannerText = '';
    G.bannerT = 0;
    return;
  }
  if (name === 'surge') {
    // A late wave: elites on screen, bullets everywhere, combo running hot.
    G.state = 'playing';
    G.startRun(true);
    G.wave = 5;
    G.score = 14860;
    G.combo = 27;
    G.multiplier = 4;
    G.comboTimer = 2.8;
    G.player.bombs = 1;
    G.player.rapidT = 6;
    G.enemies.startWave(5, G.rng, G.w);
    fastForward(G, 9);
    reviveForPhoto();
    G.wave = 5;
    G.score = Math.max(G.score, 14860);
    G.bannerText = 'WAVE 05';
    G.bannerSub = 'ELITES INBOUND';
    G.bannerT = 1.6;
    return;
  }
  if (name === 'over') {
    // Game over after a real run: play, then lose the last ship.
    G.state = 'playing';
    G.startRun(true);
    fastForward(G, 10);
    G.score = 12450;
    G.kills = 87;
    G.wave = 6;
    G.player.lives = 1;
    G.player.deathCause = 'RAMMED BY A CHARGER';
    G.endRun('RAMMED BY A CHARGER');
    G.state = 'gameover';
  }
}
