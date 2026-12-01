// player.js — the Nova Dart: movement, auto-fire, nova bomb, shield, death.

export class Player {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.reset();
  }

  reset() {
    this.x = this.w / 2;
    this.y = this.h - 110;
    this.r = 16;
    this.speed = 520;
    this.lives = 3;
    this.bombs = 3;
    this.fireTimer = 0;
    this.invuln = 0;
    this.spreadT = 0;
    this.rapidT = 0;
    this.shield = false;
    this.thrust = 0;
    this.dead = false;
    this.deathCause = '';
  }

  get fireInterval() {
    return this.rapidT > 0 ? 0.085 : 0.14;
  }

  update(dt, input, bullets, sfx) {
    if (this.dead) return;
    let mx = 0;
    let my = 0;
    if (input.down('ArrowLeft', 'a')) mx -= 1;
    if (input.down('ArrowRight', 'd')) mx += 1;
    if (input.down('ArrowUp', 'w')) my -= 1;
    if (input.down('ArrowDown', 's')) my += 1;
    if (mx !== 0 || my !== 0) {
      const d = Math.hypot(mx, my);
      this.x += (mx / d) * this.speed * dt;
      this.y += (my / d) * this.speed * dt;
      this.thrust = 1;
    } else if (input.mouseActive) {
      // Mouse steers: the ship chases the pointer, fast but smooth.
      const dx = input.mouseX - this.x;
      const dy = input.mouseY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        const step = Math.min(dist, this.speed * 1.35 * dt);
        this.x += (dx / dist) * step;
        this.y += (dy / dist) * step;
        this.thrust = Math.min(1, dist / 120);
      } else {
        this.thrust *= 0.9;
      }
    } else {
      this.thrust *= 0.9;
    }
    this.tick(dt, bullets, sfx);
  }

  // The part of the frame that runs for every pilot, human or autopilot:
  // bounds, timers, invulnerability decay, and the always-on auto-fire.
  tick(dt, bullets, sfx) {
    if (this.dead) return;
    const m = 26;
    this.x = Math.max(m, Math.min(this.w - m, this.x));
    this.y = Math.max(110, Math.min(this.h - m, this.y));

    this.invuln = Math.max(0, this.invuln - dt);
    this.spreadT = Math.max(0, this.spreadT - dt);
    this.rapidT = Math.max(0, this.rapidT - dt);

    // Auto-fire, always on: the arcade cabinet never makes you hold a button.
    this.fireTimer -= dt;
    if (this.fireTimer <= 0) {
      bullets.firePlayer(this.x, this.y, this.spreadT, this.rapidT);
      sfx.zap();
      this.fireTimer = this.fireInterval;
    }
  }

  useBomb() {
    if (this.dead || this.bombs <= 0) return false;
    this.bombs -= 1;
    return true;
  }

  grantShield() { this.shield = true; }
  grantSpread(secs) { this.spreadT = secs; }
  grantRapid(secs) { this.rapidT = secs; }

  // Returns 'shield' when the shield eats the hit, 'dead' when the ship is lost.
  takeHit(cause) {
    if (this.dead || this.invuln > 0) return 'none';
    if (this.shield) {
      this.shield = false;
      this.invuln = 1.6;
      return 'shield';
    }
    this.lives -= 1;
    this.deathCause = cause;
    this.invuln = 2.2;
    this.spreadT = 0;
    this.rapidT = 0;
    if (this.lives <= 0) {
      this.dead = true;
      return 'dead';
    }
    return 'hit';
  }

  draw(ctx, time) {
    if (this.dead) return;
    if (this.invuln > 0 && Math.floor(time * 14) % 2 === 0) return; // blink while invulnerable
    ctx.save();
    ctx.translate(this.x, this.y);
    // Engine flame, flickering with thrust.
    const flame = 14 + Math.random() * 10 * Math.max(0.4, this.thrust);
    ctx.fillStyle = '#ff9f1c';
    ctx.shadowColor = '#ff6a00';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(-7, 14);
    ctx.lineTo(0, 14 + flame);
    ctx.lineTo(7, 14);
    ctx.closePath();
    ctx.fill();
    // Hull: a swept dart in cyan with a white spine.
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 20;
    ctx.fillStyle = '#00e5ff';
    ctx.strokeStyle = '#e8feff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -22);
    ctx.lineTo(-7, -2);
    ctx.lineTo(-20, 12);
    ctx.lineTo(-8, 10);
    ctx.lineTo(0, 14);
    ctx.lineTo(8, 10);
    ctx.lineTo(20, 12);
    ctx.lineTo(7, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(0, -4, 3.4, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Shield ring when a shield is held.
    if (this.shield) {
      ctx.strokeStyle = 'rgba(77,195,255,0.9)';
      ctx.lineWidth = 3;
      ctx.shadowColor = '#4dc3ff';
      ctx.beginPath();
      ctx.arc(0, 0, 30 + Math.sin(time * 4) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.shadowBlur = 0;
  }
}
