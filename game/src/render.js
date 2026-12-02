// Render: every pixel of NOVA SALVAGE. A neon belt on deep indigo: parallax
// starfield, glowing nebula, jagged rim-lit asteroids, and a HUD that stays
// readable when shrunk — score on top, hull in the corner, wave on the left.

import { WORLD_H, WORLD_W } from './world.js';
import { waveIntro } from './waves.js';

const TAU = Math.PI * 2;

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let layer = 0; layer < 3; layer++) {
      const count = [70, 50, 30][layer];
      for (let i = 0; i < count; i++) {
        this.stars.push({
          x: Math.random() * WORLD_W,
          y: Math.random() * WORLD_H,
          layer,
          size: [1, 1.6, 2.4][layer],
          twinkle: Math.random() * TAU,
        });
      }
    }
    this.nebula = this.paintNebula();
  }

  /** A soft nebula backdrop, painted once to an offscreen canvas. */
  paintNebula() {
    const off = document.createElement('canvas');
    off.width = WORLD_W;
    off.height = WORLD_H;
    const c = off.getContext('2d');
    const blobs = [
      { x: 220, y: 180, r: 420, color: 'rgba(88, 28, 135, 0.55)' },
      { x: 1080, y: 620, r: 460, color: 'rgba(8, 110, 140, 0.5)' },
      { x: 980, y: 120, r: 340, color: 'rgba(190, 24, 93, 0.32)' },
      { x: 180, y: 680, r: 380, color: 'rgba(30, 58, 138, 0.5)' },
    ];
    for (const b of blobs) {
      const g = c.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, b.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }
    return off;
  }

  drawBackground(time) {
    const ctx = this.ctx;
    ctx.fillStyle = '#05060f';
    ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    ctx.drawImage(this.nebula, 0, 0);
    for (const s of this.stars) {
      const drift = (time * (4 + s.layer * 7)) % WORLD_W;
      const x = (s.x + drift) % WORLD_W;
      const alpha = 0.45 + 0.4 * Math.sin(time * 2 + s.twinkle);
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.layer === 2 ? '#cfe9ff' : '#8fb8dd';
      ctx.fillRect(x, s.y, s.size, s.size);
    }
    ctx.globalAlpha = 1;
  }

  drawShip(ship, world) {
    const ctx = this.ctx;
    if (!ship.alive) return;
    if (ship.invuln > 0 && Math.floor(world.time * 14) % 2 === 0) return;
    ctx.save();
    ctx.translate(ship.x, ship.y);
    ctx.rotate(ship.angle);
    // Thruster flame.
    if (ship.thrusting || ship.dashTime > 0) {
      const len = ship.dashTime > 0 ? 46 : 26 + Math.random() * 14;
      const grad = ctx.createLinearGradient(-18, 0, -18 - len, 0);
      grad.addColorStop(0, 'rgba(255, 220, 120, 0.95)');
      grad.addColorStop(0.5, 'rgba(255, 140, 40, 0.8)');
      grad.addColorStop(1, 'rgba(255, 60, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-18, -6);
      ctx.lineTo(-18 - len, 0);
      ctx.lineTo(-18, 6);
      ctx.closePath();
      ctx.fill();
    }
    // Hull: an angular salvage skiff.
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#e8f6ff';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(-14, -16);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-20, 0);
    ctx.lineTo(-8, 6);
    ctx.lineTo(-14, 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Canopy and cargo claw.
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ff5ad1';
    ctx.beginPath();
    ctx.arc(8, 0, 5, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(24, -4);
    ctx.lineTo(30, -9);
    ctx.moveTo(24, 4);
    ctx.lineTo(30, 9);
    ctx.stroke();
    ctx.restore();
    // Shield ring.
    if (world.shieldTime > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(125, 249, 255, 0.75)';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = '#7df9ff';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(ship.x, ship.y, 30 + Math.sin(world.time * 5) * 2, 0, TAU);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawAsteroid(a, world) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.rotate(a.angle);
    const isCore = a.kind === 'core';
    const rim = isCore ? '#ff5ad1' : a.kind === 'large' ? '#ff9f5a' : '#c084fc';
    ctx.beginPath();
    const n = a.verts.length;
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * TAU;
      const r = a.radius * a.verts[i];
      if (i === 0) ctx.moveTo(Math.cos(ang) * r, Math.sin(ang) * r);
      else ctx.lineTo(Math.cos(ang) * r, Math.sin(ang) * r);
    }
    ctx.closePath();
    ctx.fillStyle = isCore ? '#3b0a2e' : '#1d1533';
    ctx.fill();
    ctx.shadowColor = rim;
    ctx.shadowBlur = 12;
    ctx.strokeStyle = rim;
    ctx.lineWidth = isCore ? 4 : 2.5;
    ctx.stroke();
    ctx.shadowBlur = 0;
    // Craters.
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    ctx.beginPath();
    ctx.arc(-a.radius * 0.3, -a.radius * 0.2, a.radius * 0.22, 0, TAU);
    ctx.arc(a.radius * 0.35, a.radius * 0.3, a.radius * 0.16, 0, TAU);
    ctx.fill();
    // Core asteroid: a glowing heart and a health bar.
    if (isCore) {
      const pulse = 0.6 + 0.4 * Math.sin(world.time * 4);
      ctx.fillStyle = `rgba(255, 90, 209, ${pulse})`;
      ctx.shadowColor = '#ff5ad1';
      ctx.shadowBlur = 26;
      ctx.beginPath();
      ctx.arc(0, 0, a.radius * 0.34, 0, TAU);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.fillRect(-52, -a.radius - 18, 104, 8);
      ctx.fillStyle = '#ff5ad1';
      ctx.fillRect(-52, -a.radius - 18, 104 * (a.hp / a.maxHp), 8);
    } else if (a.hp < a.maxHp) {
      // Damage ticks on wounded rocks.
      ctx.fillStyle = '#ffd166';
      for (let i = 0; i < a.maxHp - a.hp; i++) {
        ctx.fillRect(-10 + i * 10, -a.radius - 12, 8, 3);
      }
    }
    ctx.restore();
  }

  drawMine(m) {
    const ctx = this.ctx;
    const pulse = 0.7 + 0.3 * Math.sin(m.pulse);
    const fusing = m.fuse >= 0;
    ctx.save();
    ctx.translate(m.x, m.y);
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 16;
    ctx.fillStyle = fusing && Math.floor(m.fuse * 14) % 2 === 0 ? '#ffffff' : '#2a0a14';
    ctx.strokeStyle = '#ff2e63';
    ctx.lineWidth = 2.5;
    // Spiked shell.
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * TAU;
      const r1 = m.radius * 0.8;
      const r2 = m.radius * 1.25;
      ctx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1);
      ctx.lineTo(Math.cos(ang + TAU / 16) * r2, Math.sin(ang + TAU / 16) * r2);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(255, 46, 99, ${pulse})`;
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  drawShard(sh) {
    const ctx = this.ctx;
    const blink = sh.life < 2 ? (Math.floor(sh.life * 8) % 2 === 0 ? 0.25 : 1) : 1;
    ctx.save();
    ctx.translate(sh.x, sh.y);
    ctx.rotate(sh.spin);
    ctx.globalAlpha = blink;
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 14;
    ctx.fillStyle = '#a5f3fc';
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(6, 0);
    ctx.lineTo(0, 10);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  drawBullet(b) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(Math.atan2(b.vy, b.vx));
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#fff3c4';
    ctx.fillRect(-9, -2.5, 18, 5);
    ctx.fillStyle = '#ff9f1c';
    ctx.fillRect(-9, -1.5, 10, 3);
    ctx.restore();
  }

  drawPowerUp(p) {
    const ctx = this.ctx;
    const colors = { shield: '#7df9ff', magnet: '#c084fc', overdrive: '#ff5ad1' };
    const labels = { shield: 'S', magnet: 'M', overdrive: 'X' };
    const color = colors[p.type] ?? '#ffffff';
    ctx.save();
    ctx.translate(p.x, p.y);
    const bob = Math.sin(p.life * 4) * 2;
    ctx.translate(0, bob);
    ctx.shadowColor = color;
    ctx.shadowBlur = 16;
    ctx.fillStyle = 'rgba(5,6,15,0.9)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = color;
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(labels[p.type] ?? '?', 0, 1);
    ctx.restore();
  }

  drawParticles(world) {
    const ctx = this.ctx;
    for (const p of world.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(world) {
    const ctx = this.ctx;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const p of world.popups) {
      ctx.globalAlpha = Math.min(1, p.life * 2);
      ctx.font = '700 19px "Segoe UI", system-ui, sans-serif';
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, p.x, p.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD ----------------------------------------------------------------

  drawHud(world, muted) {
    const ctx = this.ctx;
    ctx.textBaseline = 'alphabetic';
    // Top bar backing.
    const grad = ctx.createLinearGradient(0, 0, 0, 74);
    grad.addColorStop(0, 'rgba(5,6,15,0.72)');
    grad.addColorStop(1, 'rgba(5,6,15,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, WORLD_W, 74);

    // WAVE, top-left.
    ctx.textAlign = 'left';
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('WAVE', 24, 26);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(world.wave), 24, 58);

    // SCORE, top-center.
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SCORE', WORLD_W / 2, 26);
    ctx.fillStyle = world.overdriveTime > 0 ? '#ff5ad1' : '#ffffff';
    ctx.font = '800 40px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), WORLD_W / 2, 62);

    // Combo meter under the score.
    if (world.combo > 1) {
      const w = 150;
      const frac = world.comboTimer / 3;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(WORLD_W / 2 - w / 2, 70, w, 6);
      ctx.fillStyle = '#7df9ff';
      ctx.fillRect(WORLD_W / 2 - w / 2, 70, w * frac, 6);
      ctx.fillStyle = '#7df9ff';
      ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`COMBO x${world.multiplier}  (${world.combo} streak)`, WORLD_W / 2, 96);
    }

    // HULL (lives), top-right.
    ctx.textAlign = 'right';
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 15px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('HULL', WORLD_W - 24, 26);
    for (let i = 0; i < 3; i++) {
      const x = WORLD_W - 34 - i * 34;
      const y = 46;
      ctx.save();
      ctx.translate(x, y);
      ctx.fillStyle = i < world.lives ? '#ff2e63' : 'rgba(255,255,255,0.16)';
      ctx.shadowColor = i < world.lives ? '#ff2e63' : 'transparent';
      ctx.shadowBlur = i < world.lives ? 10 : 0;
      ctx.beginPath();
      ctx.moveTo(0, 7);
      ctx.bezierCurveTo(-11, -3, -7, -11, 0, -5);
      ctx.bezierCurveTo(7, -11, 11, -3, 0, 7);
      ctx.fill();
      ctx.restore();
    }
    if (world.shieldTime > 0) {
      ctx.fillStyle = '#7df9ff';
      ctx.font = '800 15px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('SHIELD READY', WORLD_W - 24, 76);
    }

    // Dash cooldown + active power-ups, bottom-center.
    const s = world.ship;
    ctx.textAlign = 'center';
    const dashFrac = s.dashCooldown > 0 ? 1 - s.dashCooldown / 2.5 : 1;
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(WORLD_W / 2 - 70, WORLD_H - 26, 140, 5);
    ctx.fillStyle = dashFrac >= 1 ? '#7df9ff' : '#5b7a99';
    ctx.fillRect(WORLD_W / 2 - 70, WORLD_H - 26, 140 * dashFrac, 5);
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(dashFrac >= 1 ? 'DASH READY  [SHIFT]' : 'DASH RECHARGING', WORLD_W / 2, WORLD_H - 34);
    if (world.magnetTime > 0) {
      ctx.fillStyle = '#c084fc';
      ctx.fillText(`MAGNET ${Math.ceil(world.magnetTime)}s`, WORLD_W / 2 - 170, WORLD_H - 34);
    }
    if (world.overdriveTime > 0) {
      ctx.fillStyle = '#ff5ad1';
      ctx.fillText(`OVERDRIVE ${Math.ceil(world.overdriveTime)}s  x2 SCORE`, WORLD_W / 2 + 170, WORLD_H - 34);
    }
    if (muted) {
      ctx.textAlign = 'left';
      ctx.fillStyle = '#8fb8dd';
      ctx.font = '700 13px "Segoe UI", system-ui, sans-serif';
      ctx.fillText('MUTED [M]', 24, WORLD_H - 18);
    }
  }

  drawWaveBanner(world) {
    if (world.waveBanner <= 0) return;
    const ctx = this.ctx;
    const alpha = Math.min(1, world.waveBanner);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#ff5ad1';
    ctx.shadowBlur = 24;
    ctx.font = '800 52px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(waveIntro(world.wave), WORLD_W / 2, WORLD_H / 2 - 140);
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffd166';
    ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Crack rocks. Grab shards. Dodge the red mines.', WORLD_W / 2, WORLD_H / 2 - 104);
    ctx.restore();
  }

  drawWaveClear(world) {
    if (world.betweenWaves <= 0 || world.waveClearBonus === 0) return;
    const ctx = this.ctx;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7df9ff';
    ctx.shadowColor = '#7df9ff';
    ctx.shadowBlur = 18;
    ctx.font = '800 34px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`WAVE ${world.wave} CLEAR  +${world.waveClearBonus}`, WORLD_W / 2, WORLD_H / 2 - 140);
    ctx.restore();
  }

  // ---- screens --------------------------------------------------------------

  dimScreen(alpha) {
    this.ctx.fillStyle = `rgba(3, 4, 12, ${alpha})`;
    this.ctx.fillRect(0, 0, WORLD_W, WORLD_H);
  }

  drawTitle(world, best) {
    const ctx = this.ctx;
    this.dimScreen(0.45);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = '#ff5ad1';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 92px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('NOVA SALVAGE', WORLD_W / 2, 250);
    ctx.restore();
    ctx.fillStyle = '#7df9ff';
    ctx.font = '700 26px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('CRACK THE BELT  •  HARVEST THE SHARDS  •  DODGE THE MINES', WORLD_W / 2, 300);

    // How to play, in three bright lines.
    const lines = [
      ['WASD / ARROWS', 'thrust your salvage skiff'],
      ['MOUSE + CLICK / SPACE', 'aim and fire the harvest cannon'],
      ['SHIFT / RIGHT-CLICK', 'dash through danger (2.5s recharge)'],
    ];
    ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
    lines.forEach((line, i) => {
      const y = 386 + i * 38;
      ctx.fillStyle = '#ffd166';
      ctx.textAlign = 'right';
      ctx.fillText(line[0], WORLD_W / 2 - 12, y);
      ctx.fillStyle = '#dbeafe';
      ctx.textAlign = 'left';
      ctx.fillText(line[1], WORLD_W / 2 + 12, y);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Shards chain a COMBO up to x8  •  Near misses pay +25  •  Mines defuse for +150  •  P pauses  •  M mutes', WORLD_W / 2, 540);

    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 30px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', WORLD_W / 2, 620);
    ctx.globalAlpha = 1;
    if (best > 0) {
      ctx.fillStyle = '#ffd166';
      ctx.font = '800 22px "Segoe UI", system-ui, sans-serif';
      ctx.fillText(`BEST SCORE  ${String(best).padStart(6, '0')}`, WORLD_W / 2, 668);
    }
  }

  drawPaused() {
    const ctx = this.ctx;
    this.dimScreen(0.6);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 64px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PAUSED', WORLD_W / 2, WORLD_H / 2 - 10);
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 22px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('Press P or ESC to keep flying', WORLD_W / 2, WORLD_H / 2 + 40);
  }

  drawGameOver(world, best) {
    const ctx = this.ctx;
    this.dimScreen(0.62);
    ctx.textAlign = 'center';
    ctx.save();
    ctx.shadowColor = '#ff2e63';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 84px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('GAME OVER', WORLD_W / 2, 220);
    ctx.restore();
    ctx.fillStyle = '#ff5a3c';
    ctx.font = '700 24px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('THE BELT CLAIMS ANOTHER SKIFF', WORLD_W / 2, 262);

    // Final score, big and unmissable.
    ctx.fillStyle = '#8fb8dd';
    ctx.font = '700 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('FINAL SCORE', WORLD_W / 2, 330);
    ctx.fillStyle = '#ffd166';
    ctx.shadowColor = '#ffd166';
    ctx.shadowBlur = 22;
    ctx.font = '800 76px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(String(world.score).padStart(6, '0'), WORLD_W / 2, 408);
    ctx.shadowBlur = 0;

    // Run stats.
    const stats = [
      ['WAVE REACHED', String(world.wave)],
      ['BEST COMBO', `x${Math.min(8, 1 + Math.floor(world.bestCombo / 4))}  (${world.bestCombo} streak)`],
      ['SHARDS HARVESTED', String(world.shardsCollected)],
      ['SHOT ACCURACY', `${world.accuracy}%`],
    ];
    ctx.font = '700 21px "Segoe UI", system-ui, sans-serif';
    stats.forEach((row, i) => {
      const y = 470 + i * 36;
      ctx.fillStyle = '#8fb8dd';
      ctx.textAlign = 'right';
      ctx.fillText(row[0], WORLD_W / 2 - 14, y);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText(row[1], WORLD_W / 2 + 14, y);
    });

    if (world.score >= best && world.score > 0) {
      ctx.fillStyle = '#7df9ff';
      ctx.font = '800 24px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ NEW BEST SCORE ★', WORLD_W / 2, 640);
    } else if (best > 0) {
      ctx.fillStyle = '#8fb8dd';
      ctx.font = '700 20px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`BEST SCORE  ${String(best).padStart(6, '0')}`, WORLD_W / 2, 640);
    }
    const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', WORLD_W / 2, 700);
    ctx.globalAlpha = 1;
  }

  /** One frame: background, entities, effects, HUD, and the active screen. */
  draw(world, state, best, muted) {
    const ctx = this.ctx;
    ctx.save();
    if (world.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
    }
    this.drawBackground(world.time);
    for (const sh of world.shards) this.drawShard(sh);
    for (const p of world.powerUps) this.drawPowerUp(p);
    for (const m of world.mines) this.drawMine(m);
    for (const a of world.asteroids) this.drawAsteroid(a, world);
    this.drawShip(world.ship, world);
    for (const b of world.bullets) this.drawBullet(b);
    this.drawParticles(world);
    this.drawPopups(world);
    ctx.restore();

    if (state === 'playing' || state === 'paused') {
      this.drawHud(world, muted);
      this.drawWaveBanner(world);
      this.drawWaveClear(world);
    }
    if (state === 'title') this.drawTitle(world, best);
    if (state === 'paused') this.drawPaused();
    if (state === 'gameover') this.drawGameOver(world, best);
  }
}
