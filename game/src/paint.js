// LUMENFALL painter: every sprite is drawn with canvas paths, no images.
// The HUD never moves: score dead centre at the top, lives as hearts in
// the top-left corner, wave top-right, combo and FEVER bars under the score.
import { COMBO_MAX, FEVER_LEN, FIELD, HUD_HEIGHT, PALETTE, SHIP, roundGoal } from './tuning.js';

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function starPath(ctx, x, y, outer, inner, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = rot + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? outer : inner;
    const px = x + Math.cos(angle) * rad;
    const py = y + Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function heartPath(ctx, x, y, size, lit) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-11, -4, -6, -12, 0, -6);
  ctx.bezierCurveTo(6, -12, 11, -4, 0, 5);
  ctx.closePath();
  ctx.fillStyle = lit ? PALETTE.pink : 'rgba(255,93,162,0.18)';
  ctx.strokeStyle = PALETTE.pink;
  ctx.lineWidth = 1.6;
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawGhosts(ctx, vessel) {
  for (const ghost of vessel.ghosts) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, ghost.life * 2.4);
    ctx.fillStyle = PALETTE.cyan;
    ctx.beginPath();
    ctx.moveTo(ghost.x - 40, SHIP.y + 26);
    ctx.lineTo(ghost.x + SHIP.width / 2, SHIP.y - 14);
    ctx.lineTo(ghost.x + SHIP.width + 40, SHIP.y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawVessel(ctx, vessel, time) {
  const cx = vessel.x + SHIP.width / 2;
  const cy = SHIP.y + SHIP.height / 2;
  drawGhosts(ctx, vessel);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(vessel.lean);
  if (vessel.grace > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Engine flame, flickering with time.
  const flick = 0.7 + 0.3 * Math.sin(time * 31);
  ctx.fillStyle = `rgba(77, 232, 255, ${0.5 * flick})`;
  ctx.beginPath();
  ctx.moveTo(-13, 12);
  ctx.lineTo(0, 26 + 8 * flick);
  ctx.lineTo(13, 12);
  ctx.closePath();
  ctx.fill();
  // Twin swept wings and a dart hull.
  const hull = ctx.createLinearGradient(0, -18, 0, 16);
  hull.addColorStop(0, '#bdf6ff');
  hull.addColorStop(0.55, PALETTE.hull);
  hull.addColorStop(1, '#0e7ea6');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(-48, 12);
  ctx.lineTo(-20, -16);
  ctx.lineTo(0, -20);
  ctx.lineTo(20, -16);
  ctx.lineTo(48, 12);
  ctx.quadraticCurveTo(24, 17, 0, 17);
  ctx.quadraticCurveTo(-24, 17, -48, 12);
  ctx.closePath();
  ctx.fill();
  // Cockpit canopy.
  ctx.fillStyle = PALETTE.hullCore;
  ctx.beginPath();
  ctx.ellipse(0, -6, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0a2a44';
  ctx.beginPath();
  ctx.ellipse(0, -7, 6, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  if (vessel.guard) {
    ctx.strokeStyle = 'rgba(125, 255, 158, 0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, 56, 27, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Dash-ready sparkle at the wingtip.
  if (vessel.dashReadyIn <= 0) {
    ctx.fillStyle = '#ffffff';
    starPath(ctx, 42, -14, 5, 2, time * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawStarDrop(ctx, drop) {
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.rotate(drop.angle);
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffe27a';
  starPath(ctx, 0, 0, 15, 6.5, 0);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff6c8';
  starPath(ctx, 0, 0, 7, 3, 0.4);
  ctx.fill();
  ctx.restore();
}

function drawCometDrop(ctx, drop) {
  ctx.save();
  ctx.translate(drop.x, drop.y);
  const tail = ctx.createLinearGradient(0, -26, 0, 10);
  tail.addColorStop(0, 'rgba(255, 217, 74, 0)');
  tail.addColorStop(1, 'rgba(255, 140, 60, 0.85)');
  ctx.fillStyle = tail;
  ctx.beginPath();
  ctx.moveTo(-7, -24);
  ctx.lineTo(7, -24);
  ctx.lineTo(2, 8);
  ctx.lineTo(-2, 8);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = '#ff9a3d';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#ffb347';
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(-3, -3, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMineDrop(ctx, drop, time) {
  const pulse = 1 + 0.08 * Math.sin(time * 6 + drop.phase);
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.scale(pulse, pulse);
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 14;
  // Spikes around a dark core, plus a slow danger ring.
  ctx.fillStyle = '#3a1140';
  for (let i = 0; i < 8; i += 1) {
    const a = (i * Math.PI) / 4 + drop.angle * 0.4;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - 0.22) * 13, Math.sin(a - 0.22) * 13);
    ctx.lineTo(Math.cos(a) * 26, Math.sin(a) * 26);
    ctx.lineTo(Math.cos(a + 0.22) * 13, Math.sin(a + 0.22) * 13);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#24102e';
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255, 77, 94, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 22 + 3 * Math.sin(time * 4 + drop.phase), 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = Math.floor(time * 5 + drop.phase) % 2 === 0 ? PALETTE.danger : '#ff8a96';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd7db';
  ctx.beginPath();
  ctx.arc(-2, -2, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBonusDrop(ctx, drop, time) {
  ctx.save();
  ctx.translate(drop.x, drop.y + Math.sin(time * 4 + drop.phase) * 3);
  ctx.shadowBlur = 12;
  if (drop.kind === 'heart') {
    ctx.shadowColor = PALETTE.pink;
    heartPath(ctx, 0, 0, 26, true);
  } else {
    ctx.shadowColor = PALETTE.mint;
    ctx.strokeStyle = PALETTE.mint;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = PALETTE.mint;
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('S', 0, 1);
  }
  ctx.restore();
}

function drawDrop(ctx, drop, time) {
  if (drop.kind === 'star') drawStarDrop(ctx, drop);
  else if (drop.kind === 'comet') drawCometDrop(ctx, drop);
  else if (drop.kind === 'mine') drawMineDrop(ctx, drop, time);
  else drawBonusDrop(ctx, drop, time);
}

function drawBackdrop(ctx, w) {
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, w.feverLeft > 0 ? '#241a04' : PALETTE.skyHigh);
  sky.addColorStop(1, w.feverLeft > 0 ? '#3d1a08' : PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // Aurora bands, faint and slow.
  ctx.save();
  ctx.globalAlpha = 0.16;
  const bands = [
    [240, 180, 190, '#7a3cff'], [1060, 300, 220, '#ff5da2'],
    [640, 560, 260, '#1b6dff'], [110, 620, 150, '#00c2a8'],
  ];
  for (const [x, y, r, color] of bands) {
    const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.restore();
  // Two-layer twinkling starfield.
  for (const star of w.backdrop) {
    const a = 0.35 + 0.65 * Math.abs(Math.sin(star.phase));
    ctx.fillStyle = star.band === 0
      ? `rgba(255, 255, 255, ${(a * 0.7).toFixed(2)})`
      : `rgba(180, 220, 255, ${a.toFixed(2)})`;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  // Horizon glow at the bottom.
  const horizon = ctx.createLinearGradient(0, FIELD.height - 90, 0, FIELD.height);
  horizon.addColorStop(0, 'rgba(77, 232, 255, 0)');
  horizon.addColorStop(1, 'rgba(77, 232, 255, 0.14)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, FIELD.height - 90, FIELD.width, 90);
}

function drawBar(ctx, w) {
  ctx.fillStyle = PALETTE.bar;
  ctx.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
  ctx.fillStyle = PALETTE.barEdge;
  ctx.fillRect(0, HUD_HEIGHT - 2, FIELD.width, 2);

  // Lives: hearts in the top-left corner.
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 24, 22);
  for (let i = 0; i < 5; i += 1) heartPath(ctx, 52 + i * 30, 48, 20, i < w.hearts);
  if (w.vessel.guard) {
    ctx.fillStyle = PALETTE.mint;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText('SHIELD', 212, 48);
  }

  // Score: dead centre at the top, big and gold.
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 20);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(w.points), FIELD.width / 2, 48);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`BEST ${w.record}`, FIELD.width / 2, 68);

  // Wave: top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 24, 20);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 34px system-ui, sans-serif';
  ctx.fillText(String(w.round), FIELD.width - 24, 48);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`${w.roundCaught}/${roundGoal(w.round)} CAUGHT`, FIELD.width - 24, 68);

  // Combo bar + FEVER bar, centred just under the HUD line.
  const bw = 220;
  const bx = FIELD.width / 2 - bw / 2;
  const by = HUD_HEIGHT + 12;
  if (w.streak > 1 || w.feverLeft > 0) {
    ctx.fillStyle = 'rgba(10, 14, 42, 0.8)';
    roundRect(ctx, bx, by, bw, 18, 9);
    ctx.fill();
    ctx.fillStyle = w.feverLeft > 0 ? PALETTE.gold : PALETTE.pink;
    const frac = w.feverLeft > 0 ? w.feverLeft / FEVER_LEN : w.streak / COMBO_MAX;
    roundRect(ctx, bx, by, bw * Math.max(0, Math.min(1, frac)), 18, 9);
    ctx.fill();
    // White label with a dark outline: readable over the gold FEVER
    // fill and over the dark track alike.
    const label = w.feverLeft > 0 ? `FEVER x2  ${w.feverLeft.toFixed(1)}s` : `COMBO x${w.streak}`;
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 10, 26, 0.9)';
    ctx.strokeText(label, FIELD.width / 2, by + 9);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, FIELD.width / 2, by + 9);
  }
  // Dash state, bottom-left of the HUD area.
  const ready = w.vessel.dashReadyIn <= 0;
  ctx.textAlign = 'left';
  ctx.fillStyle = ready ? PALETTE.cyan : PALETTE.dim;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(ready ? 'DASH READY  [SPACE / CLICK]' : 'DASH CHARGING…', 24, HUD_HEIGHT + 21);
}

function drawNotice(ctx, w) {
  if (!w.notice || w.noticeLeft <= 0) return;
  const alpha = Math.min(1, w.noticeLeft / 0.6);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = PALETTE.cyan;
  ctx.shadowBlur = 18;
  ctx.fillText(w.notice, FIELD.width / 2, 150);
  ctx.restore();
}

function drawFx(ctx, w) {
  for (const p of w.embers) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = '800 18px system-ui, sans-serif';
  for (const p of w.labels) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
}

function card(ctx, x, y, width, height) {
  ctx.fillStyle = 'rgba(8, 10, 30, 0.94)';
  roundRect(ctx, x, y, width, height, 18);
  ctx.fill();
  ctx.strokeStyle = PALETTE.barEdge;
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawTitleScreen(ctx, w) {
  ctx.fillStyle = 'rgba(5, 7, 22, 0.45)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, 290, 150, 700, 420);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 84px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.gold;
  ctx.shadowBlur = 30;
  ctx.fillText('LUMENFALL', FIELD.width / 2, 268);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '700 22px system-ui, sans-serif';
  ctx.fillText('CATCH THE FALLING STARS  •  DODGE THE VOID MINES', FIELD.width / 2, 312);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText('Move with ← → or the mouse — SPACE or click to DASH', FIELD.width / 2, 360);
  ctx.fillText('Dash through a mine to smash it — graze one for a CLOSE bonus.', FIELD.width / 2, 390);
  ctx.fillText('Chain catches to combo x8 and ignite FEVER: double points!', FIELD.width / 2, 420);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '800 24px system-ui, sans-serif';
  ctx.fillText(w.record > 0 ? `BEST SCORE  ${w.record}` : 'PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 478);
  if (w.record > 0) {
    ctx.fillStyle = PALETTE.ink;
    ctx.font = '700 20px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO PLAY', FIELD.width / 2, 516);
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '400 14px system-ui, sans-serif';
  ctx.fillText('P pause   •   M mute   •   R restart', FIELD.width / 2, 552);
}

function drawPauseScreen(ctx) {
  ctx.fillStyle = 'rgba(5, 7, 22, 0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, 440, 260, 400, 160);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '900 48px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '400 18px system-ui, sans-serif';
  ctx.fillText('Press P or Esc to keep playing', FIELD.width / 2, 378);
}

function drawEndScreen(ctx, w) {
  ctx.fillStyle = 'rgba(5, 7, 22, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, 330, 130, 620, 460);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.danger;
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.shadowColor = PALETTE.danger;
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', FIELD.width / 2, 224);
  ctx.shadowBlur = 0;
  if (w.isRecord) {
    ctx.fillStyle = PALETTE.gold;
    ctx.font = '800 22px system-ui, sans-serif';
    ctx.fillText('★ NEW BEST SCORE ★', FIELD.width / 2, 264);
  }
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '600 15px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 306);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = '900 72px system-ui, sans-serif';
  ctx.fillText(String(w.points), FIELD.width / 2, 378);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = '400 19px system-ui, sans-serif';
  ctx.fillText(
    `Wave ${w.round}   •   ${w.totalCaught} stars caught   •   ${w.totalComets} comets   •   Best combo x${w.peakStreak}`,
    FIELD.width / 2, 432,
  );
  ctx.fillText(
    `${w.totalSmashed} mines smashed   •   ${w.totalGrazes} near misses   •   ${w.totalMissed} stars missed`,
    FIELD.width / 2, 464,
  );
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO PLAY AGAIN', FIELD.width / 2, 528);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '400 14px system-ui, sans-serif';
  ctx.fillText(`Best score ${w.record}`, FIELD.width / 2, 562);
}

export function makePainter(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = FIELD.width;
  canvas.height = FIELD.height;
  return {
    paint(w) {
      ctx.save();
      if (w.jolt > 0) {
        ctx.translate((Math.random() - 0.5) * w.jolt, (Math.random() - 0.5) * w.jolt);
      }
      drawBackdrop(ctx, w);
      if (w.phase === 'title') {
        for (const drop of w.drops) drawDrop(ctx, drop, w.clock);
        drawVessel(ctx, {
          ...w.vessel, x: FIELD.width / 2 - SHIP.width / 2, grace: 0,
          dashReadyIn: 0, guard: false, ghosts: [],
        }, w.clock);
      } else {
        for (const drop of w.drops) drawDrop(ctx, drop, w.clock);
        drawVessel(ctx, w.vessel, w.clock);
        drawFx(ctx, w);
      }
      drawBar(ctx, w);
      drawNotice(ctx, w);
      if (w.phase === 'title') drawTitleScreen(ctx, w);
      if (w.phase === 'paused') drawPauseScreen(ctx);
      if (w.phase === 'over') drawEndScreen(ctx, w);
      ctx.restore();
      // Red flash on a hit.
      if (w.glare > 0) {
        ctx.fillStyle = `rgba(255, 40, 60, ${(w.glare * 0.45).toFixed(3)})`;
        ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      }
    },
  };
}
