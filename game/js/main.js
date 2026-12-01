// main.js — NOVA DRIFT: boot, fixed-step loop, collisions, scoring, game flow.
// One rule, learned in ten seconds: blast the swarm, do not get hit.
// Depth: graze bullets for bonus, chain kills for combo, bomb when cornered.

import { Input } from './input.js';
import { Sfx } from './audio.js';
import { Starfield, Particles, makeRng } from './particles.js';
import { Bullets } from './bullets.js';
import { Enemies } from './enemies.js';
import { Player } from './player.js';
import { Powerups, POWER_KINDS } from './powerups.js';
import { drawHud, drawTitle, drawGameOver, drawPaused } from './hud.js';
import { autopilot, fastForward, applyShot } from './attract.js';

const W = 1280;
const H = 800;
const STEP = 1 / 60;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '20261201', 10) || 20261201;
const shot = params.get('shot') || '';
const demo = params.get('demo') === '1' || shot !== '';

const G = {
  w: W,
  h: H,
  time: 0,
  state: 'title', // title | playing | gameover
  paused: false,
  demo,
  score: 0,
  best: 0,
  newBest: false,
  wave: 1,
  combo: 0,
  comboTimer: 0,
  multiplier: 1,
  kills: 0,
  deathCause: '',
  bannerText: '',
  bannerSub: '',
  bannerT: 0,
  waveClearT: 0,
  dying: false,
  dyingT: 0,
  shake: 0,
  flash: 0,
  rng: makeRng(seed),
  input: new Input(canvas),
  sfx: new Sfx(),
  starfield: null,
  particles: new Particles(),
  bullets: new Bullets(),
  enemies: new Enemies(),
  powerups: new Powerups(),
  player: null,
};

try {
  G.best = parseInt(localStorage.getItem('nova-drift-best') || '0', 10) || 0;
} catch { G.best = 0; }

G.starfield = new Starfield(W, H, G.rng);
G.player = new Player(W, H);

G.startRun = function startRun(isDemo) {
  this.score = 0;
  this.wave = 1;
  this.combo = 0;
  this.comboTimer = 0;
  this.multiplier = 1;
  this.kills = 0;
  this.newBest = false;
  this.deathCause = '';
  this.dying = false;
  this.dyingT = 0;
  this.waveClearT = 0;
  this.bannerText = 'WAVE 01';
  this.bannerSub = 'THE SWARM APPROACHES';
  this.bannerT = 2;
  this.player.reset();
  this.bullets.clear();
  this.enemies.clear();
  this.powerups.clear();
  this.particles.clear();
  this.enemies.startWave(1, this.rng, this.w);
  this.state = 'playing';
  if (!isDemo) this.sfx.unlock();
};

G.useBomb = function useBomb() {
  const p = this.player;
  if (!p.useBomb()) return;
  this.sfx.bomb();
  this.flash = 0.5;
  this.shake = 14;
  this.bullets.clearEnemy();
  for (const e of [...this.enemies.list]) {
    e.hp -= 2;
    e.flash = 1;
    if (e.hp <= 0) this.killEnemy(e, true);
  }
  this.particles.rings.push({ x: p.x, y: p.y, r: 20, vr: 1400, life: 0.6, max: 0.6, color: '#ff5ce1' });
};

G.killEnemy = function killEnemy(e, byBomb) {
  const idx = this.enemies.list.indexOf(e);
  if (idx === -1) return;
  this.enemies.list.splice(idx, 1);
  const gained = e.score * this.multiplier;
  this.score += gained;
  this.kills += 1;
  this.combo += 1;
  this.comboTimer = 3;
  this.multiplier = Math.min(8, 1 + Math.floor(this.combo / 8));
  this.particles.explode(e.x, e.y, e.color, e.type === 'bulwark' ? 26 : 14, e.type === 'bulwark' ? 320 : 220);
  this.particles.floatText(e.x, e.y - 10, `+${gained}`, '#ffffff', e.type === 'bulwark');
  this.sfx.boom(e.type === 'bulwark');
  if (e.type === 'bulwark') {
    this.powerups.drop(e.x, e.y, null, this.rng);
  } else if (this.rng() < 0.06) {
    this.powerups.drop(e.x, e.y, null, this.rng);
  }
  if (byBomb) this.shake = Math.max(this.shake, 6);
};

G.playerHit = function playerHit(cause) {
  const p = this.player;
  const res = p.takeHit(cause);
  if (res === 'none') return;
  this.combo = 0;
  this.multiplier = 1;
  this.comboTimer = 0;
  this.shake = 12;
  if (res === 'shield') {
    this.particles.floatText(p.x, p.y - 34, 'SHIELD DOWN', '#4dc3ff', true);
    this.particles.explode(p.x, p.y, '#4dc3ff', 16, 260);
    this.sfx.hit();
    return;
  }
  this.particles.explode(p.x, p.y, '#00e5ff', 22, 300);
  this.particles.floatText(p.x, p.y - 40, cause, '#ff9f1c', true);
  this.sfx.hit();
  if (res === 'dead') {
    this.dying = true;
    this.dyingT = 1.4;
    this.particles.explode(p.x, p.y, '#ffffff', 30, 380);
    this.sfx.boom(true);
    this.shake = 18;
  }
};

G.endRun = function endRun(cause) {
  this.deathCause = cause || this.player.deathCause || '';
  this.state = 'gameover';
  // The ship is gone, the run is over: no ship, no lives, no combo on the panel.
  this.player.dead = true;
  this.player.lives = 0;
  this.combo = 0;
  this.multiplier = 1;
  this.comboTimer = 0;
  if (this.score > this.best) {
    this.best = this.score;
    this.newBest = true;
    try { localStorage.setItem('nova-drift-best', String(this.best)); } catch { /* private mode */ }
  }
};

// One fixed step of the live world. In title state the same world runs as
// attract mode; the player cannot die there and the score does not count.
G.updatePlaying = function updatePlaying(dt, silent) {
  const p = this.player;
  this.time += dt;
  if (this.state === 'playing' && !this.dying) {
    if (this.demo) {
      autopilot(this, dt);
      p.tick(dt, this.bullets, this.sfx);
    } else {
      p.update(dt, this.input, this.bullets, this.sfx);
    }
  } else if (this.state === 'title') {
    autopilot(this, dt);
    // The attract ship fires too: the title screen shows a real game.
    p.tick(dt, this.bullets, this.sfx);
  }

  this.starfield.update(dt, this.state === 'playing' ? 34 : 16);
  this.enemies.update(dt, this.wave, this.rng, this.w, this.h, p, this.bullets, this.sfx);
  this.bullets.update(dt, this.w, this.h);
  this.powerups.update(dt, this.h);
  this.particles.update(dt);
  this.bannerT = Math.max(0, this.bannerT - dt);
  this.shake = Math.max(0, this.shake - dt * 26);
  this.flash = Math.max(0, this.flash - dt * 1.6);
  if (this.comboTimer > 0) {
    this.comboTimer -= dt;
    if (this.comboTimer <= 0) {
      this.combo = 0;
      this.multiplier = 1;
    }
  }

  // Player bolts vs enemies.
  for (const b of [...this.bullets.player]) {
    for (const e of [...this.enemies.list]) {
      if (Math.abs(b.x - e.x) < e.r + 5 && Math.abs(b.y - e.y) < e.r + 9) {
        this.bullets.player.splice(this.bullets.player.indexOf(b), 1);
        e.hp -= 1;
        e.flash = 1;
        if (e.hp <= 0) this.killEnemy(e, false);
        break;
      }
    }
  }

  if (this.state === 'playing' && !this.dying) {
    // Graze: enemy fire that nearly hits pays a bonus for the risk.
    for (const b of this.bullets.enemy) {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (!b.grazed && d < 36 && d > b.r + p.r - 2) {
        b.grazed = true;
        this.score += 10;
        this.particles.floatText(p.x + 26, p.y - 20, 'GRAZE +10', '#ffe14d', false);
        this.sfx.graze();
      }
    }
    // Enemy fire vs the ship.
    for (const b of [...this.bullets.enemy]) {
      if (Math.hypot(b.x - p.x, b.y - p.y) < b.r + p.r - 2) {
        this.bullets.enemy.splice(this.bullets.enemy.indexOf(b), 1);
        this.playerHit('CAUGHT IN ENEMY FIRE');
        break;
      }
    }
    // Ram vs the ship.
    if (!this.dying) {
      for (const e of [...this.enemies.list]) {
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r - 4) {
          this.enemies.list.splice(this.enemies.list.indexOf(e), 1);
          this.particles.explode(e.x, e.y, e.color, 16, 260);
          this.playerHit(`RAMMED BY A ${e.type.toUpperCase()}`);
          break;
        }
      }
    }
    // Power-up pickups.
    for (const pu of [...this.powerups.items]) {
      if (Math.hypot(pu.x - p.x, pu.y - p.y) < pu.r + p.r) {
        this.powerups.items.splice(this.powerups.items.indexOf(pu), 1);
        const def = POWER_KINDS[pu.kind];
        if (pu.kind === 'spread') p.grantSpread(def.secs);
        if (pu.kind === 'rapid') p.grantRapid(def.secs);
        if (pu.kind === 'shield') p.grantShield();
        if (pu.kind === 'bomb') p.bombs = Math.min(5, p.bombs + 1);
        this.particles.floatText(p.x, p.y - 34, def.label, def.color, true);
        this.sfx.power();
      }
    }
    // Wave cleared: bonus, a bomb back, then the next wave.
    if (this.enemies.waveActive && this.enemies.queue.length === 0 && this.enemies.list.length === 0) {
      this.enemies.waveActive = false;
      const bonus = 500 * this.wave;
      this.score += bonus;
      p.bombs = Math.min(5, p.bombs + 1);
      this.bannerText = `WAVE ${String(this.wave).padStart(2, '0')} CLEAR`;
      this.bannerSub = `BONUS +${bonus}  ·  +1 NOVA BOMB`;
      this.bannerT = 1.8;
      this.waveClearT = 1.6;
      this.sfx.waveClear();
    }
    if (this.waveClearT > 0) {
      this.waveClearT -= dt;
      if (this.waveClearT <= 0) {
        this.wave += 1;
        this.bannerText = `WAVE ${String(this.wave).padStart(2, '0')}`;
        this.bannerSub = this.wave % 5 === 0 ? 'ELITES INBOUND' : '';
        this.bannerT = 1.8;
        this.enemies.startWave(this.wave, this.rng, this.w);
      }
    }
    if (this.dying) {
      this.dyingT -= dt;
      if (this.dyingT <= 0) {
        this.dying = false;
        this.endRun(this.player.deathCause);
      }
    }
  }

  // Attract mode loops its wave forever: the cabinet never sits empty.
  if (this.state === 'title' && this.enemies.queue.length === 0 && this.enemies.list.length === 0) {
    this.enemies.startWave(this.wave, this.rng, this.w);
  }
};

G.render = function render() {
  ctx.save();
  if (this.shake > 0.3) {
    ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
  }
  this.starfield.draw(ctx);
  this.powerups.draw(ctx);
  this.enemies.draw(ctx);
  this.bullets.draw(ctx);
  this.player.draw(ctx, this.time);
  this.particles.draw(ctx);
  ctx.restore();
  if (this.flash > 0) {
    ctx.fillStyle = `rgba(255,92,225,${this.flash * 0.35})`;
    ctx.fillRect(0, 0, this.w, this.h);
  }
  if (this.state === 'playing' || this.state === 'gameover') drawHud(ctx, this);
  if (this.state === 'title') {
    drawHud(ctx, this);
    drawTitle(ctx, this);
  }
  if (this.state === 'gameover') drawGameOver(ctx, this);
  if (this.paused && this.state === 'playing') drawPaused(ctx, this);
};

function update(dt) {
  const input = G.input;
  if (input.hit('m', 'M')) G.sfx.toggleMute();
  if (G.state === 'title') {
    if (input.hit('Enter', ' ', 'click')) {
      G.sfx.unlock();
      G.startRun(false);
    }
  } else if (G.state === 'playing') {
    if (input.hit('p', 'P')) G.paused = !G.paused;
    if (input.hit('r', 'R')) G.startRun(false);
    if (!G.paused) {
      if (input.hit(' ', 'Spacebar')) G.useBomb();
      G.updatePlaying(dt, false);
    }
  } else if (G.state === 'gameover') {
    if (input.hit('r', 'R', 'Enter', ' ')) G.startRun(false);
    if (input.hit('t', 'T')) {
      G.state = 'title';
      G.startRun(true);
      G.state = 'title';
    }
    // The backdrop keeps drifting behind the game-over panel.
    G.time += dt;
    G.starfield.update(dt, 8);
    G.particles.update(dt);
  }
  if (G.state === 'title') G.updatePlaying(dt, false);
  input.endFrame();
}

let last = performance.now();
let acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  acc += dt;
  let steps = 0;
  while (acc >= STEP && steps < 5) {
    update(STEP);
    acc -= STEP;
    steps++;
  }
  if (steps === 5) acc = 0;
  G.render();
  requestAnimationFrame(frame);
}

// Boot: a demo shot jumps straight into its state for photography.
if (shot) {
  G.startRun(true);
  applyShot(G, shot);
  G.render();
} else {
  G.startRun(true);
  G.state = 'title';
}
requestAnimationFrame(frame);

// Keep the fast-forward helper reachable for the attract module's tests.
void fastForward;
