// World: every entity in NOVA SALVAGE and how it moves, collides and scores.
// The skiff harvests star-shards from shattered asteroids while void-mines punish
// careless flying. Shards chain a combo multiplier; near misses pay for risk.

import { waveClearBonus, waveSpawnInterval, waveSpawnPlan } from './waves.js';

export const WORLD_W = 1280;
export const WORLD_H = 800;

const TAU = Math.PI * 2;
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

const ASTEROID_KINDS = {
  large: { radius: 46, hp: 3, score: 50, shards: 2, speed: 55 },
  medium: { radius: 28, hp: 2, score: 100, shards: 1, speed: 90 },
  small: { radius: 16, hp: 1, score: 150, shards: 1, speed: 135 },
};

export class World {
  constructor(sound) {
    this.sound = sound;
    this.reset();
  }

  reset() {
    this.ship = {
      x: WORLD_W / 2,
      y: WORLD_H / 2 + 80,
      vx: 0,
      vy: 0,
      angle: -Math.PI / 2,
      radius: 18,
      alive: true,
      invuln: 0,
      fireCooldown: 0,
      dashCooldown: 0,
      dashTime: 0,
      thrusting: false,
    };
    this.asteroids = [];
    this.mines = [];
    this.bullets = [];
    this.shards = [];
    this.powerUps = [];
    this.particles = [];
    this.popups = [];
    this.score = 0;
    this.lives = 3;
    this.wave = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.shardsCollected = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.shake = 0;
    this.waveBanner = 0;
    this.waveClearBonus = 0;
    this.shieldTime = 0;
    this.magnetTime = 0;
    this.overdriveTime = 0;
    this.time = 0;
    this.events = [];
    this.spawnQueue = [];
    this.spawnTimer = 0;
    this.betweenWaves = 0;
  }

  get multiplier() {
    return Math.min(8, 1 + Math.floor(this.combo / 4));
  }

  get accuracy() {
    return this.shotsFired === 0 ? 0 : Math.round((this.shotsHit / this.shotsFired) * 100);
  }

  // ---- spawning -----------------------------------------------------------

  spawnAsteroid(kind, x, y, vx, vy) {
    const def = ASTEROID_KINDS[kind];
    const angle = Math.random() * TAU;
    const verts = [];
    const n = 9 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      verts.push(rand(0.72, 1.12));
    }
    this.asteroids.push({
      kind,
      x: x ?? rand(0, WORLD_W),
      y: y ?? rand(0, WORLD_H),
      vx: vx ?? rand(-def.speed, def.speed),
      vy: vy ?? rand(-def.speed, def.speed),
      radius: def.radius,
      hp: def.hp,
      maxHp: def.hp,
      score: def.score,
      shards: def.shards,
      angle,
      spin: rand(-1.2, 1.2),
      verts,
      near: false,
      nearAwarded: false,
    });
  }

  spawnAsteroidAtEdge(kind) {
    const side = Math.floor(Math.random() * 4);
    let x;
    let y;
    if (side === 0) { x = rand(0, WORLD_W); y = -60; }
    else if (side === 1) { x = WORLD_W + 60; y = rand(0, WORLD_H); }
    else if (side === 2) { x = rand(0, WORLD_W); y = WORLD_H + 60; }
    else { x = -60; y = rand(0, WORLD_H); }
    const cx = WORLD_W / 2 + rand(-200, 200);
    const cy = WORLD_H / 2 + rand(-150, 150);
    const speed = ASTEROID_KINDS[kind].speed * rand(0.7, 1.3);
    const d = Math.hypot(cx - x, cy - y) || 1;
    this.spawnAsteroid(kind, x, y, ((cx - x) / d) * speed, ((cy - y) / d) * speed);
  }

  spawnCoreAsteroid() {
    const def = ASTEROID_KINDS.large;
    const verts = [];
    for (let i = 0; i < 12; i++) verts.push(rand(0.75, 1.1));
    this.asteroids.push({
      kind: 'core',
      x: WORLD_W / 2 + rand(-260, 260),
      y: -90,
      vx: rand(-25, 25),
      vy: 42,
      radius: 92,
      hp: 24,
      maxHp: 24,
      score: 1000,
      shards: 12,
      angle: 0,
      spin: 0.25,
      verts,
      near: false,
      nearAwarded: false,
    });
  }

  spawnMine() {
    this.mines.push({
      x: rand(80, WORLD_W - 80),
      y: rand(90, WORLD_H - 90),
      vx: rand(-30, 30),
      vy: rand(-30, 30),
      radius: 18,
      fuse: -1,
      pulse: Math.random() * TAU,
    });
  }

  spawnShard(x, y) {
    const a = Math.random() * TAU;
    const sp = rand(30, 110);
    this.shards.push({
      x,
      y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      radius: 8,
      life: 9,
      spin: Math.random() * TAU,
    });
  }

  spawnPowerUp(x, y, type) {
    const types = ['shield', 'magnet', 'overdrive'];
    this.powerUps.push({
      x,
      y,
      vx: rand(-20, 20),
      vy: rand(10, 30),
      radius: 16,
      type: type ?? types[Math.floor(Math.random() * types.length)],
      life: 12,
    });
  }

  burst(x, y, color, count, speed, size = 3) {
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 500) return;
      const a = Math.random() * TAU;
      const sp = rand(0.2, 1) * speed;
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: rand(0.35, 0.9),
        maxLife: 0.9,
        size: rand(size * 0.5, size * 1.4),
        color,
        drag: 0.94,
      });
    }
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color: color ?? '#ffffff', life: 1.1 });
  }

  addShake(amount) {
    this.shake = Math.min(22, this.shake + amount);
  }

  // ---- waves ---------------------------------------------------------------

  /** Queue the asteroids and mines of wave n; the director trickles them in. */
  queueWave(n) {
    this.wave = n;
    this.spawnQueue = waveSpawnPlan(n);
    this.spawnTimer = 0.4;
    this.waveBanner = 2.4;
    this.sound.waveStart();
  }

  get waveCleared() {
    return this.spawnQueue.length === 0 && this.asteroids.length === 0 && this.mines.length === 0;
  }

  // ---- combat --------------------------------------------------------------

  fireBullet() {
    const s = this.ship;
    const spread = this.overdriveTime > 0 ? 0.06 : 0;
    const a = s.angle + rand(-spread, spread);
    this.bullets.push({
      x: s.x + Math.cos(a) * 26,
      y: s.y + Math.sin(a) * 26,
      vx: Math.cos(a) * 780 + s.vx * 0.4,
      vy: Math.sin(a) * 780 + s.vy * 0.4,
      radius: 4,
      life: 0.9,
    });
    this.shotsFired++;
    this.sound.shoot();
  }

  dash() {
    const s = this.ship;
    if (s.dashCooldown > 0 || !s.alive) return;
    s.vx += Math.cos(s.angle) * 620;
    s.vy += Math.sin(s.angle) * 620;
    s.dashTime = 0.28;
    s.dashCooldown = 2.5;
    s.invuln = Math.max(s.invuln, 0.35);
    this.burst(s.x, s.y, '#7df9ff', 14, 260, 2.5);
    this.sound.dash();
  }

  damageShip() {
    const s = this.ship;
    if (!s.alive || s.invuln > 0) return;
    if (this.shieldTime > 0) {
      this.shieldTime = 0;
      s.invuln = 1.6;
      this.burst(s.x, s.y, '#7df9ff', 30, 380, 3);
      this.popup(s.x, s.y - 34, 'SHIELD DOWN', '#7df9ff');
      this.sound.explosionSmall();
      this.addShake(8);
      return;
    }
    this.lives--;
    this.combo = 0;
    this.comboTimer = 0;
    this.burst(s.x, s.y, '#ff5a3c', 46, 420, 4);
    this.burst(s.x, s.y, '#ffd166', 24, 300, 3);
    this.sound.hit();
    this.addShake(16);
    if (this.lives <= 0) {
      s.alive = false;
      this.events.push({ type: 'gameover' });
      this.sound.gameOver();
      return;
    }
    s.x = WORLD_W / 2;
    s.y = WORLD_H / 2 + 80;
    s.vx = 0;
    s.vy = 0;
    s.invuln = 2.5;
  }

  destroyAsteroid(a, index, byBullet) {
    this.asteroids.splice(index, 1);
    const gained = a.score * this.multiplier;
    this.score += gained;
    this.popup(a.x, a.y, `+${gained}`, '#ffd166');
    this.burst(a.x, a.y, '#ff9f5a', a.kind === 'large' ? 26 : 16, 300, 3.5);
    this.burst(a.x, a.y, '#ffffff', 8, 200, 2);
    this.sound.explosionSmall();
    this.addShake(a.kind === 'core' ? 12 : 4);
    for (let i = 0; i < a.shards; i++) this.spawnShard(a.x + rand(-14, 14), a.y + rand(-14, 14));
    if (a.kind === 'large') {
      for (let i = 0; i < 2; i++) {
        this.spawnAsteroid('medium', a.x + rand(-20, 20), a.y + rand(-20, 20));
      }
    } else if (a.kind === 'medium') {
      for (let i = 0; i < 2; i++) {
        this.spawnAsteroid('small', a.x + rand(-12, 12), a.y + rand(-12, 12));
      }
    }
    if (a.kind === 'core') {
      this.popup(a.x, a.y - 60, 'CORE CRACKED!', '#ff5ad1');
      if (Math.random() < 0.8) this.spawnPowerUp(a.x, a.y);
    } else if (Math.random() < 0.06) {
      this.spawnPowerUp(a.x, a.y);
    }
    if (byBullet) this.shotsHit++;
  }

  explodeMine(m, index) {
    this.mines.splice(index, 1);
    this.burst(m.x, m.y, '#ff2e63', 40, 460, 4);
    this.burst(m.x, m.y, '#ffffff', 14, 260, 2.5);
    this.sound.explosionBig();
    this.addShake(10);
    const s = this.ship;
    const d = Math.hypot(s.x - m.x, s.y - m.y);
    if (s.alive && d < 120) this.damageShip();
    // Chain: nearby mines catch the blast.
    for (let i = this.mines.length - 1; i >= 0; i--) {
      const other = this.mines[i];
      if (Math.hypot(other.x - m.x, other.y - m.y) < 110) {
        this.mines.splice(i, 1);
        this.burst(other.x, other.y, '#ff2e63', 24, 380, 3.5);
      }
    }
  }

  collectShard(sh, index) {
    this.shards.splice(index, 1);
    this.combo++;
    this.comboTimer = 3;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    this.shardsCollected++;
    const gained = 25 * this.multiplier;
    this.score += gained;
    this.popup(sh.x, sh.y - 10, `+${gained}`, '#7df9ff');
    this.burst(sh.x, sh.y, '#7df9ff', 6, 160, 2);
    this.sound.pickup(this.combo);
  }

  collectPowerUp(p, index) {
    this.powerUps.splice(index, 1);
    if (p.type === 'shield') {
      this.shieldTime = 9999;
      this.popup(p.x, p.y - 16, 'SHIELD UP', '#7df9ff');
    } else if (p.type === 'magnet') {
      this.magnetTime = 10;
      this.popup(p.x, p.y - 16, 'MAGNET 10s', '#c084fc');
    } else {
      this.overdriveTime = 8;
      this.popup(p.x, p.y - 16, 'OVERDRIVE!', '#ff5ad1');
    }
    this.burst(p.x, p.y, '#ffffff', 18, 260, 3);
    this.sound.powerUp();
  }

  /** Ambient drift for the title and game-over screens: scenery moves, nothing plays. */
  updateAmbient(dt) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    for (const a of this.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      if (a.x < -90) a.x = WORLD_W + 90;
      if (a.x > WORLD_W + 90) a.x = -90;
      if (a.y < -90) a.y = WORLD_H + 90;
      if (a.y > WORLD_H + 90) a.y = -90;
    }
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.spin += dt * 4;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vx *= Math.pow(0.6, dt);
      sh.vy *= Math.pow(0.6, dt);
      if (sh.x < -20 || sh.x > WORLD_W + 20 || sh.y < -20 || sh.y > WORLD_H + 20) {
        this.shards.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }

  // ---- per-frame update ----------------------------------------------------

  update(dt, input) {
    this.time += dt;
    this.shake = Math.max(0, this.shake - dt * 30);
    if (this.waveBanner > 0) this.waveBanner -= dt;
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.magnetTime > 0) this.magnetTime -= dt;
    if (this.overdriveTime > 0) this.overdriveTime -= dt;

    // Trickle the queued wave spawns in.
    if (this.spawnQueue.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const next = this.spawnQueue.shift();
        if (next.type === 'asteroid') this.spawnAsteroidAtEdge(next.kind);
        else if (next.type === 'mine') this.spawnMine();
        else if (next.type === 'core') this.spawnCoreAsteroid();
        this.spawnTimer = waveSpawnInterval(this.wave);
      }
    }

    const s = this.ship;
    if (s.alive) {
      // Aim at the mouse; keyboard thrust moves the skiff.
      s.angle = Math.atan2(input.mouseY - s.y, input.mouseX - s.x);
      const t = input.thrustVector();
      const accel = 1500;
      s.vx += t.x * accel * dt;
      s.vy += t.y * accel * dt;
      s.thrusting = t.x !== 0 || t.y !== 0;
      const damp = Math.pow(0.35, dt);
      s.vx *= damp;
      s.vy *= damp;
      const speed = Math.hypot(s.vx, s.vy);
      const maxSpeed = s.dashTime > 0 ? 980 : 520;
      if (speed > maxSpeed) {
        s.vx = (s.vx / speed) * maxSpeed;
        s.vy = (s.vy / speed) * maxSpeed;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      // Wrap around the edges: the belt has no walls.
      if (s.x < -24) s.x = WORLD_W + 24;
      if (s.x > WORLD_W + 24) s.x = -24;
      if (s.y < -24) s.y = WORLD_H + 24;
      if (s.y > WORLD_H + 24) s.y = -24;
      if (s.invuln > 0) s.invuln -= dt;
      if (s.dashCooldown > 0) s.dashCooldown -= dt;
      if (s.dashTime > 0) s.dashTime -= dt;
      if (s.thrusting && Math.random() < 0.6) {
        const bx = s.x - Math.cos(s.angle) * 22;
        const by = s.y - Math.sin(s.angle) * 22;
        this.particles.push({
          x: bx, y: by,
          vx: -Math.cos(s.angle) * 120 + rand(-30, 30),
          vy: -Math.sin(s.angle) * 120 + rand(-30, 30),
          life: rand(0.2, 0.4), maxLife: 0.4,
          size: rand(2, 4.5), color: '#ff9f1c', drag: 0.9,
        });
      }

      s.fireCooldown -= dt;
      if (input.firing() && s.fireCooldown <= 0) {
        this.fireBullet();
        s.fireCooldown = this.overdriveTime > 0 ? 0.08 : 0.16;
      }
      if (input.dashPressed()) this.dash();
    }

    // Bullets.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.life <= 0 || b.x < -20 || b.x > WORLD_W + 20 || b.y < -20 || b.y > WORLD_H + 20) {
        this.bullets.splice(i, 1);
      }
    }

    // Asteroids drift, spin and wrap.
    for (const a of this.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.angle += a.spin * dt;
      if (a.x < -90) a.x = WORLD_W + 90;
      if (a.x > WORLD_W + 90) a.x = -90;
      if (a.y < -90) a.y = WORLD_H + 90;
      if (a.y > WORLD_H + 90) a.y = -90;
    }
    for (const m of this.mines) {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.pulse += dt * 6;
      if (m.x < 30 || m.x > WORLD_W - 30) m.vx *= -1;
      if (m.y < 30 || m.y > WORLD_H - 30) m.vy *= -1;
      m.x = clamp(m.x, 30, WORLD_W - 30);
      m.y = clamp(m.y, 30, WORLD_H - 30);
      if (m.fuse > 0) {
        m.fuse -= dt;
        if (m.fuse <= 0) {
          const idx = this.mines.indexOf(m);
          if (idx >= 0) this.explodeMine(m, idx);
        }
      }
    }

    // Shards drift, blink out, and magnet toward the skiff.
    const magnetRadius = this.magnetTime > 0 ? 340 : 150;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const sh = this.shards[i];
      sh.life -= dt;
      if (sh.life <= 0) {
        this.shards.splice(i, 1);
        continue;
      }
      sh.spin += dt * 4;
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.vx *= Math.pow(0.6, dt);
      sh.vy *= Math.pow(0.6, dt);
      if (s.alive) {
        const d = Math.hypot(s.x - sh.x, s.y - sh.y);
        if (d < magnetRadius) {
          const pull = (1 - d / magnetRadius) * 900 + 200;
          sh.vx += ((s.x - sh.x) / (d || 1)) * pull * dt;
          sh.vy += ((s.y - sh.y) / (d || 1)) * pull * dt;
        }
        if (d < s.radius + sh.radius + 6) this.collectShard(sh, i);
      }
    }

    // Power-ups drift and magnet in close.
    for (let i = this.powerUps.length - 1; i >= 0; i--) {
      const p = this.powerUps[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.powerUps.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < 20 || p.x > WORLD_W - 20) p.vx *= -1;
      if (p.y < 20 || p.y > WORLD_H - 20) p.vy *= -1;
      if (s.alive) {
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < 130) {
          p.vx += ((s.x - p.x) / (d || 1)) * 500 * dt;
          p.vy += ((s.y - p.y) / (d || 1)) * 500 * dt;
        }
        if (d < s.radius + p.radius + 4) this.collectPowerUp(p, i);
      }
    }

    // Bullets vs asteroids and mines.
    for (let i = this.bullets.length - 1; i >= 0; i--) {
      const b = this.bullets[i];
      let spent = false;
      for (let j = this.asteroids.length - 1; j >= 0; j--) {
        const a = this.asteroids[j];
        if (Math.hypot(b.x - a.x, b.y - a.y) < a.radius + b.radius) {
          a.hp -= 1;
          this.burst(b.x, b.y, '#ffd166', 5, 180, 2);
          this.bullets.splice(i, 1);
          spent = true;
          if (a.hp <= 0) this.destroyAsteroid(a, j, true);
          break;
        }
      }
      if (spent) continue;
      for (let j = this.mines.length - 1; j >= 0; j--) {
        const m = this.mines[j];
        if (Math.hypot(b.x - m.x, b.y - m.y) < m.radius + b.radius) {
          this.bullets.splice(i, 1);
          const gained = 150 * this.multiplier;
          this.score += gained;
          this.popup(m.x, m.y - 20, `DEFUSED +${gained}`, '#ff5ad1');
          this.explodeMine(m, j);
          break;
        }
      }
    }

    // Ship vs asteroids: a hit costs a hull, a close pass pays a near miss.
    if (s.alive && s.invuln <= 0) {
      for (let j = this.asteroids.length - 1; j >= 0; j--) {
        const a = this.asteroids[j];
        const d = Math.hypot(s.x - a.x, s.y - a.y);
        if (d < a.radius + s.radius) {
          this.destroyAsteroid(a, j, false);
          this.damageShip();
          break;
        }
        const nearBand = a.radius + s.radius + 46;
        if (d < nearBand) {
          a.near = true;
        } else if (a.near && d > nearBand + 18) {
          a.near = false;
          const gained = 25 * this.multiplier;
          this.score += gained;
          this.popup(s.x, s.y - 30, `NEAR MISS +${gained}`, '#7df9ff');
          this.sound.nearMiss();
        }
      }
    }

    // Ship vs mines: proximity starts the fuse.
    if (s.alive && s.invuln <= 0) {
      for (const m of this.mines) {
        const d = Math.hypot(s.x - m.x, s.y - m.y);
        if (d < 78 && m.fuse < 0) {
          m.fuse = 0.6;
          this.sound.nearMiss();
        }
      }
    }

    // Wave cleared: bonus, then the next wave.
    if (this.waveCleared && s.alive) {
      if (this.betweenWaves <= 0) {
        const bonus = waveClearBonus(this.wave);
        this.score += bonus;
        this.waveClearBonus = bonus;
        this.betweenWaves = 2.6;
        this.events.push({ type: 'waveclear', wave: this.wave, bonus });
        this.sound.powerUp();
      }
    }
    if (this.betweenWaves > 0) {
      this.betweenWaves -= dt;
      if (this.betweenWaves <= 0) this.queueWave(this.wave + 1);
    }

    // Particles and popups age out.
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y -= 34 * dt;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
  }
}
