// powerups.js — drops from elites: spread shot, shield, rapid fire, extra bomb.

export const POWER_KINDS = {
  spread: { color: '#39ff88', label: 'SPREAD SHOT', secs: 12 },
  shield: { color: '#4dc3ff', label: 'SHIELD', secs: 0 },
  rapid: { color: '#ff9f1c', label: 'RAPID FIRE', secs: 10 },
  bomb: { color: '#ff5ce1', label: '+1 NOVA BOMB', secs: 0 },
};

export class Powerups {
  constructor() {
    this.items = [];
  }

  drop(x, y, kind, rng) {
    const k = kind || ['spread', 'shield', 'rapid', 'bomb'][Math.floor(rng() * 4)];
    this.items.push({ x, y, vy: 90, kind: k, bob: rng() * Math.PI * 2, r: 16 });
  }

  update(dt, h) {
    for (const p of this.items) {
      p.y += p.vy * dt;
      p.bob += dt * 4;
    }
    this.items = this.items.filter((p) => p.y < h + 30);
  }

  draw(ctx) {
    for (const p of this.items) {
      const def = POWER_KINDS[p.kind];
      const bobY = Math.sin(p.bob) * 3;
      ctx.save();
      ctx.translate(p.x, p.y + bobY);
      ctx.shadowColor = def.color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = 'rgba(4,8,26,0.9)';
      ctx.strokeStyle = def.color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.fillStyle = def.color;
      ctx.font = 'bold 17px "Arial Black", Arial, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const glyph = { spread: 'S', shield: 'O', rapid: 'R', bomb: 'B' }[p.kind];
      ctx.fillText(glyph, 0, 1);
      ctx.restore();
    }
    ctx.textBaseline = 'alphabetic';
  }

  clear() {
    this.items = [];
  }
}
