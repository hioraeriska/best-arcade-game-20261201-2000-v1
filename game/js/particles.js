// particles.js — starfield, explosions, shockwave rings, floating score text.

export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Starfield {
  constructor(w, h, rng) {
    this.w = w;
    this.h = h;
    this.stars = [];
    for (let i = 0; i < 150; i++) {
      this.stars.push({
        x: rng() * w,
        y: rng() * h,
        z: 0.25 + rng() * 0.75,
        r: 0.6 + rng() * 1.6,
        tw: rng() * Math.PI * 2,
      });
    }
    // Two soft nebulae, fixed so the sky reads the same every run.
    this.nebulae = [
      { x: w * 0.18, y: h * 0.24, r: 300, c: '90,40,160' },
      { x: w * 0.85, y: h * 0.62, r: 340, c: '10,80,120' },
      { x: w * 0.55, y: h * 0.88, r: 260, c: '140,30,70' },
    ];
  }

  update(dt, speed) {
    for (const s of this.stars) {
      s.y += speed * s.z * dt;
      s.tw += dt * 2;
      if (s.y > this.h + 4) {
        s.y = -4;
        s.x = Math.random() * this.w;
      }
    }
  }

  draw(ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, this.h);
    g.addColorStop(0, '#04061a');
    g.addColorStop(0.55, '#070a26');
    g.addColorStop(1, '#0a0618');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, this.w, this.h);
    for (const n of this.nebulae) {
      const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
      rg.addColorStop(0, `rgba(${n.c},0.20)`);
      rg.addColorStop(1, `rgba(${n.c},0)`);
      ctx.fillStyle = rg;
      ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
    }
    for (const s of this.stars) {
      const a = 0.35 + 0.65 * Math.abs(Math.sin(s.tw));
      ctx.globalAlpha = a * s.z;
      ctx.fillStyle = '#cfe6ff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

export class Particles {
  constructor() {
    this.sparks = [];
    this.rings = [];
    this.texts = [];
  }

  explode(x, y, color, count, speed) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.7);
      this.sparks.push({
        x, y,
        vx: Math.cos(ang) * v,
        vy: Math.sin(ang) * v,
        life: 0.5 + Math.random() * 0.5,
        max: 1,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
    this.rings.push({ x, y, r: 6, vr: 340, life: 0.45, max: 0.45, color });
  }

  floatText(x, y, text, color, big) {
    this.texts.push({ x, y, text, color, life: big ? 1.2 : 0.8, max: big ? 1.2 : 0.8, big: !!big });
  }

  update(dt) {
    for (const s of this.sparks) {
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.985;
      s.vy *= 0.985;
      s.life -= dt;
    }
    this.sparks = this.sparks.filter((s) => s.life > 0);
    for (const r of this.rings) {
      r.r += r.vr * dt;
      r.life -= dt;
    }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const t of this.texts) {
      t.y -= 42 * dt;
      t.life -= dt;
    }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    for (const s of this.sparks) {
      ctx.globalAlpha = Math.max(0, s.life / s.max);
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - s.size / 2, s.y - s.size / 2, s.size, s.size);
    }
    for (const r of this.rings) {
      ctx.globalAlpha = Math.max(0, r.life / r.max) * 0.9;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const t of this.texts) {
      ctx.globalAlpha = Math.max(0, t.life / t.max);
      ctx.font = t.big
        ? 'bold 30px "Arial Black", Arial, sans-serif'
        : 'bold 20px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.lineWidth = 1;
  }

  clear() {
    this.sparks = [];
    this.rings = [];
    this.texts = [];
  }
}
