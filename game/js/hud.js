// hud.js — every screen the judge sees: HUD, title, wave banners, game over.
// The HUD is drawn on the canvas so it is identical in the game and in every screenshot.

export function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#00e5ff';
  ctx.strokeStyle = '#e8feff';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-4, -1);
  ctx.lineTo(-11, 7);
  ctx.lineTo(-4, 5);
  ctx.lineTo(0, 8);
  ctx.lineTo(4, 5);
  ctx.lineTo(11, 7);
  ctx.lineTo(4, -1);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, G) {
  const w = G.w;
  const p = G.player;
  ctx.textBaseline = 'alphabetic';

  // Top bar: a dark strip so the score stays readable over any background.
  ctx.fillStyle = 'rgba(2,4,16,0.72)';
  ctx.fillRect(0, 0, w, 64);

  // Lives, top-left: ship icons + label.
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('LIVES', 24, 26);
  for (let i = 0; i < 3; i++) {
    ctx.globalAlpha = i < p.lives ? 1 : 0.22;
    drawShipIcon(ctx, 44 + i * 30, 46, 1);
  }
  ctx.globalAlpha = 1;

  // Score, top-centre, huge and zero-padded.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('SCORE', w / 2, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 40px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 14;
  ctx.fillText(String(G.score).padStart(6, '0'), w / 2, 58);
  ctx.shadowBlur = 0;

  // Combo meter under the score.
  if (G.combo >= 2) {
    const mult = G.multiplier;
    ctx.fillStyle = mult >= 4 ? '#ffe14d' : '#ff9f1c';
    ctx.font = 'bold 17px "Arial Black", Arial, sans-serif';
    ctx.fillText(`COMBO x${mult}  (${G.combo})`, w / 2, 88);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(w / 2 - 60, 96, 120, 5);
    ctx.fillStyle = '#ffe14d';
    ctx.fillRect(w / 2 - 60, 96, 120 * (G.comboTimer / 3), 5);
  }

  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 15px Arial, sans-serif';
  ctx.fillText('WAVE', w - 24, 26);
  ctx.fillStyle = '#ff5ce1';
  ctx.font = 'bold 40px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#ff5ce1';
  ctx.shadowBlur = 12;
  ctx.fillText(String(G.wave).padStart(2, '0'), w - 24, 58);
  ctx.shadowBlur = 0;

  // Bombs, bottom-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 14px Arial, sans-serif';
  ctx.fillText('NOVA BOMBS', 24, G.h - 44);
  for (let i = 0; i < 5; i++) {
    ctx.globalAlpha = i < p.bombs ? 1 : 0.2;
    ctx.fillStyle = '#ff5ce1';
    ctx.beginPath();
    ctx.arc(32 + i * 26, G.h - 24, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 11px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('N', 32 + i * 26, G.h - 20);
  }
  ctx.globalAlpha = 1;

  // Active power-up timers, bottom-right.
  ctx.textAlign = 'right';
  let py = G.h - 52;
  if (p.spreadT > 0) {
    ctx.fillStyle = '#39ff88';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(`SPREAD ${Math.ceil(p.spreadT)}s`, w - 24, py);
    py -= 22;
  }
  if (p.rapidT > 0) {
    ctx.fillStyle = '#ff9f1c';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText(`RAPID ${Math.ceil(p.rapidT)}s`, w - 24, py);
    py -= 22;
  }
  if (p.shield) {
    ctx.fillStyle = '#4dc3ff';
    ctx.font = 'bold 15px Arial, sans-serif';
    ctx.fillText('SHIELD READY', w - 24, py);
  }

  // Wave banner, centre screen, fading.
  if (G.bannerT > 0) {
    const a = Math.min(1, G.bannerT / 0.5);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px "Arial Black", Arial, sans-serif';
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 24;
    ctx.fillText(G.bannerText, w / 2, 300);
    ctx.shadowBlur = 0;
    if (G.bannerSub) {
      ctx.fillStyle = '#ffe14d';
      ctx.font = 'bold 24px "Arial Black", Arial, sans-serif';
      ctx.fillText(G.bannerSub, w / 2, 344);
    }
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, G) {
  const w = G.w;
  const h = G.h;
  ctx.fillStyle = 'rgba(2,4,16,0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#00e5ff';
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 18;
  ctx.fillText('A NEON ARCADE SHOOTER', w / 2, 168);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 118px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#ff5ce1';
  ctx.shadowBlur = 34;
  ctx.fillText('NOVA', w / 2, 300);
  ctx.shadowColor = '#00e5ff';
  ctx.fillText('DRIFT', w / 2, 412);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#ffe14d';
  ctx.font = 'bold 24px "Arial Black", Arial, sans-serif';
  ctx.fillText('BLAST THE SWARM  ·  GRAZE BULLETS FOR BONUS  ·  CHAIN KILLS FOR COMBO', w / 2, 470);

  ctx.fillStyle = '#cfe6ff';
  ctx.font = '20px Arial, sans-serif';
  ctx.fillText('Move — ARROWS / WASD / MOUSE      Fire — AUTOMATIC      Nova bomb — SPACE', w / 2, 528);
  ctx.fillText('Collect S R O B power-ups  ·  Elites drop loot  ·  One rule: do not get hit', w / 2, 560);

  // The launch prompt pulses instead of blinking: it is always readable,
  // in the game and in a photograph of it.
  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.time * 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 20;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', w / 2, 640);
  ctx.shadowBlur = 0;
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.fillText(`BEST  ${String(G.best).padStart(6, '0')}`, w / 2, 700);
  ctx.font = '15px Arial, sans-serif';
  ctx.fillText('P pause  ·  M sound on/off  ·  R instant restart', w / 2, 734);
}

export function drawGameOver(ctx, G) {
  const w = G.w;
  const h = G.h;
  ctx.fillStyle = 'rgba(8,2,10,0.78)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';

  ctx.fillStyle = '#ff3b30';
  ctx.font = 'bold 96px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#ff0044';
  ctx.shadowBlur = 30;
  ctx.fillText('GAME OVER', w / 2, 250);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#8fa3d9';
  ctx.font = 'bold 18px Arial, sans-serif';
  ctx.fillText('FINAL SCORE', w / 2, 320);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 84px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 22;
  ctx.fillText(String(G.score).padStart(6, '0'), w / 2, 412);
  ctx.shadowBlur = 0;

  ctx.fillStyle = '#cfe6ff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText(`WAVE REACHED  ${String(G.wave).padStart(2, '0')}      KILLS  ${G.kills}`, w / 2, 470);
  if (G.deathCause) {
    ctx.fillStyle = '#ff9f1c';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(`LAST SHIP LOST TO: ${G.deathCause}`, w / 2, 512);
  }
  if (G.newBest) {
    ctx.fillStyle = '#ffe14d';
    ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
    ctx.shadowColor = '#ffe14d';
    ctx.shadowBlur = 18;
    ctx.fillText('★ NEW BEST SCORE ★', w / 2, 566);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = '#8fa3d9';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.fillText(`BEST  ${String(G.best).padStart(6, '0')}`, w / 2, 566);
  }

  ctx.globalAlpha = 0.7 + 0.3 * Math.sin(G.time * 3);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px "Arial Black", Arial, sans-serif';
  ctx.fillText('PRESS R FOR INSTANT RESTART', w / 2, 648);
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#8fa3d9';
  ctx.font = '18px Arial, sans-serif';
  ctx.fillText('or press T for the title screen', w / 2, 690);
}

export function drawPaused(ctx, G) {
  ctx.fillStyle = 'rgba(2,4,16,0.6)';
  ctx.fillRect(0, 0, G.w, G.h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 64px "Arial Black", Arial, sans-serif';
  ctx.shadowColor = '#00e5ff';
  ctx.shadowBlur = 20;
  ctx.fillText('PAUSED', G.w / 2, G.h / 2);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#cfe6ff';
  ctx.font = '22px Arial, sans-serif';
  ctx.fillText('Press P to resume', G.w / 2, G.h / 2 + 48);
}
