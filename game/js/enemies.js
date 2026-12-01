// enemies.js — four enemy types and the wave director that schedules them.

export const ENEMY_DEFS = {
  drone: { hp: 1, score: 100, r: 18, color: '#ff5ce1', speed: 95 },
  weaver: { hp: 1, score: 150, r: 17, color: '#ff9f1c', speed: 130 },
  charger: { hp: 1, score: 200, r: 16, color: '#ff3b30', speed: 70 },
  bulwark: { hp: 3, score: 500, r: 30, color: '#b388ff', speed: 42 },
};

export class Enemies {
  constructor() {
    this.list = [];
    this.queue = [];
    this.spawnTimer = 0;
    this.waveActive = false;
  }

  startWave(wave, rng, w) {
    this.queue = [];
    this.waveActive = true;
    const budget = 6 + wave * 3;
    let t = 0.4;
    for (let i = 0; i < budget; i++) {
      const roll = rng();
      let type = 'drone';
      if (wave >= 4 && roll < 0.16) type = 'bulwark';
      else if (wave >= 3 && roll < 0.38) type = 'charger';
      else if (wave >= 2 && roll < 0.62) type = 'weaver';
      // Bulwarks arrive alone, in the open, so the player can read them.
      if (type === 'bulwark') {
        this.queue.push({ type, delay: t, x: w * (0.25 + rng() * 0.5) });
        t += 1.6;
      } else if (rng() < 0.4) {
        // A little formation of three, evenly spaced.
        const cx = 90 + rng() * (w - 180);
        for (let k = -1; k <= 1; k++) {
          this.queue.push({ type, delay: t, x: cx + k * 64 });
        }
        t += 0.9 + rng() * 0.5;
      } else {
        this.queue.push({ type, delay: t, x: 70 + rng() * (w - 140) });
        t += 0.55 + rng() * 0.5;
      }
    }
    this.spawnTimer = 0;
  }

  spawnOne(entry, wave, rng) {
    const def = ENEMY_DEFS[entry.type];
    const speedScale = 1 + Math.min(0.9, (wave - 1) * 0.07);
    const e = {
      type: entry.type,
      x: entry.x,
      y: -30,
      vx: 0,
      vy: def.speed * speedScale,
      hp: entry.type === 'bulwark' ? def.hp + Math.floor(wave / 4) : def.hp,
      maxHp: entry.type === 'bulwark' ? def.hp + Math.floor(wave / 4) : def.hp,
      r: def.r,
      color: def.color,
      score: def.score,
      t: 0,
      phase: rng() * Math.PI * 2,
      state: 'enter',
      stateT: 0,
      diveVx: 0,
      diveVy: 0,
      shotT: 1.2 + rng() * 1.2,
      flash: 0,
    };
    this.list.push(e);
  }

  update(dt, wave, rng, w, h, player, bullets, sfx) {
    if (this.queue.length > 0) {
      this.spawnTimer += dt;
      while (this.queue.length > 0 && this.queue[0].delay <= this.spawnTimer) {
        this.spawnOne(this.queue.shift(), wave, rng);
      }
    }
    for (const e of this.list) {
      e.t += dt;
      e.flash = Math.max(0, e.flash - dt * 6);
      if (e.type === 'drone') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.t * 2 + e.phase) * 34 * dt;
      } else if (e.type === 'weaver') {
        e.y += e.vy * dt;
        e.x += Math.sin(e.t * 3.4 + e.phase) * 150 * dt;
      } else if (e.type === 'charger') {
        if (e.state === 'enter') {
          e.y += e.vy * dt;
          e.stateT += dt;
          if (e.stateT > 0.9 && e.y > 60) {
            e.state = 'aim';
            e.stateT = 0;
          }
        } else if (e.state === 'aim') {
          e.stateT += dt;
          e.y += e.vy * 0.25 * dt;
          if (e.stateT > 0.55) {
            const dx = player.x - e.x;
            const dy = player.y - e.y;
            const d = Math.hypot(dx, dy) || 1;
            const sp = 430 + wave * 12;
            e.diveVx = (dx / d) * sp;
            e.diveVy = (dy / d) * sp;
            e.state = 'dive';
          }
        } else {
          e.x += e.diveVx * dt;
          e.y += e.diveVy * dt;
        }
      } else if (e.type === 'bulwark') {
        e.y += e.vy * dt;
        if (e.y > 150) e.y = 150 + Math.sin(e.t * 0.8 + e.phase) * 26;
        e.shotT -= dt;
        if (e.shotT <= 0 && e.y > 0 && e.y < h * 0.6) {
          bullets.aimedShot(e.x, e.y + e.r, player.x, player.y, 260 + wave * 8);
          sfx.enemyShot();
          e.shotT = 1.6 + rng() * 0.9;
        }
      }
      // Drift back inside the playfield instead of hugging the wall.
      if (e.x < e.r) e.x = e.r;
      if (e.x > w - e.r) e.x = w - e.r;
    }
    this.list = this.list.filter((e) => e.y < h + 60 && e.y > -140);
  }

  draw(ctx) {
    for (const e of this.list) {
      ctx.save();
      ctx.translate(e.x, e.y);
      ctx.shadowColor = e.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 2;
      if (e.type === 'drone') {
        ctx.rotate(Math.sin(e.t * 2 + e.phase) * 0.25);
        ctx.beginPath();
        ctx.moveTo(0, 18);
        ctx.lineTo(-16, -12);
        ctx.lineTo(0, -5);
        ctx.lineTo(16, -12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2a0a2e';
        ctx.beginPath();
        ctx.arc(0, 2, 4.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'weaver') {
        ctx.rotate(e.t * 1.6);
        ctx.beginPath();
        ctx.moveTo(0, -17);
        ctx.lineTo(14, 0);
        ctx.lineTo(0, 17);
        ctx.lineTo(-14, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#3a1c00';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (e.type === 'charger') {
        const ang = e.state === 'dive' ? Math.atan2(e.diveVy, e.diveVx) + Math.PI / 2 : 0;
        ctx.rotate(ang);
        ctx.beginPath();
        ctx.moveTo(0, 20);
        ctx.lineTo(-12, -14);
        ctx.lineTo(0, -6);
        ctx.lineTo(12, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe14d';
        ctx.beginPath();
        ctx.arc(0, 4, 3.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Bulwark: armoured hexagon with a pulsing core and hp pips.
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i + e.t * 0.4;
          const px = Math.cos(a) * 30;
          const py = Math.sin(a) * 30;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const pulse = 6 + Math.sin(e.t * 5) * 2;
        ctx.fillStyle = '#ff5ce1';
        ctx.beginPath();
        ctx.arc(0, 0, pulse, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        for (let i = 0; i < e.maxHp; i++) {
          ctx.globalAlpha = i < e.hp ? 1 : 0.25;
          ctx.fillRect(-14 + i * 10, -42, 7, 4);
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();
    }
    ctx.shadowBlur = 0;
  }

  clear() {
    this.list = [];
    this.queue = [];
    this.waveActive = false;
  }
}
