// bullets.js — player bolts and enemy orbs: spawn, move, draw, cull.

export class Bullets {
  constructor() {
    this.player = [];
    this.enemy = [];
  }

  firePlayer(x, y, spread, rapid) {
    const speed = -820;
    const base = { x, y: y - 18, vx: 0, vy: speed, r: 5 };
    if (spread > 0) {
      this.player.push({ ...base, vx: -160 });
      this.player.push({ ...base });
      this.player.push({ ...base, vx: 160 });
    } else {
      this.player.push({ ...base });
    }
    return rapid;
  }

  fireEnemy(x, y, vx, vy, r) {
    this.enemy.push({ x, y, vx, vy, r: r || 6 });
  }

  aimedShot(x, y, tx, ty, speed) {
    const dx = tx - x;
    const dy = ty - y;
    const d = Math.hypot(dx, dy) || 1;
    this.enemy.push({ x, y, vx: (dx / d) * speed, vy: (dy / d) * speed, r: 6 });
  }

  clearEnemy() {
    this.enemy = [];
  }

  update(dt, w, h) {
    for (const b of this.player) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    for (const b of this.enemy) {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
    }
    this.player = this.player.filter((b) => b.y > -20 && b.y < h + 20 && b.x > -20 && b.x < w + 20);
    this.enemy = this.enemy.filter((b) => b.y > -24 && b.y < h + 24 && b.x > -24 && b.x < w + 24);
  }

  draw(ctx) {
    for (const b of this.player) {
      ctx.fillStyle = '#ffe14d';
      ctx.shadowColor = '#ffb300';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 3.5, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.ellipse(b.x, b.y, 1.6, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const b of this.enemy) {
      ctx.fillStyle = '#ff4d6d';
      ctx.shadowColor = '#ff0044';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd7de';
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  clear() {
    this.player = [];
    this.enemy = [];
  }
}
