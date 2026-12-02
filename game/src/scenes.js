// Scenes: photogenic pre-seeded states for the entry's screenshots, reached with
// ?scene=title|action|frenzy|gameover. Every scene is built only from the world's
// own spawn functions and drawn by the same renderer, so each screenshot is a
// real render of the game's own code mid-play.

import { WORLD_H, WORLD_W } from './world.js';

/** Scatter a lively mid-wave field: rocks, shards, bullets and sparks. */
function seedField(world, asteroids, shards, bullets) {
  for (let i = 0; i < asteroids; i++) {
    const kinds = ['large', 'medium', 'small'];
    const kind = kinds[Math.floor(Math.random() * kinds.length)];
    world.spawnAsteroid(kind, 120 + Math.random() * (WORLD_W - 240), 120 + Math.random() * (WORLD_H - 280));
  }
  for (let i = 0; i < shards; i++) {
    world.spawnShard(200 + Math.random() * (WORLD_W - 400), 160 + Math.random() * (WORLD_H - 320));
  }
  for (let i = 0; i < bullets; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.2;
    world.bullets.push({
      x: world.ship.x + Math.cos(a) * (60 + i * 46),
      y: world.ship.y + Math.sin(a) * (60 + i * 46),
      vx: Math.cos(a) * 780,
      vy: Math.sin(a) * 780,
      radius: 4,
      life: 0.9,
    });
  }
}

/**
 * Seed `world` for a named scene and return the game state it belongs in.
 * The caller runs the normal update loop afterwards, so particles fly and
 * shards drift before the screenshot is taken.
 */
export function seedScene(world, scene) {
  if (scene === 'action') {
    world.reset();
    world.wave = 3;
    world.score = 12450;
    world.combo = 9;
    world.comboTimer = 2.6;
    world.bestCombo = 9;
    world.shardsCollected = 41;
    world.ship.x = WORLD_W / 2;
    world.ship.y = WORLD_H / 2 + 140;
    world.ship.angle = -Math.PI / 2;
    seedField(world, 9, 10, 4);
    world.spawnMine();
    world.mines[0].x = 980;
    world.mines[0].y = 240;
    world.burst(880, 300, '#ff9f5a', 22, 320, 3.5);
    world.burst(880, 300, '#ffffff', 8, 200, 2);
    world.popup(880, 260, '+150', '#ffd166');
    world.popup(640, 420, 'NEAR MISS +50', '#7df9ff');
    return 'playing';
  }

  if (scene === 'frenzy') {
    world.reset();
    world.wave = 7;
    world.score = 48200;
    world.combo = 21;
    world.comboTimer = 2.8;
    world.bestCombo = 21;
    world.shardsCollected = 132;
    world.overdriveTime = 6.5;
    world.magnetTime = 4;
    world.ship.x = WORLD_W / 2 - 60;
    world.ship.y = WORLD_H / 2 + 160;
    world.ship.angle = -Math.PI / 2.4;
    seedField(world, 14, 16, 6);
    world.spawnCoreAsteroid();
    world.asteroids[world.asteroids.length - 1].x = WORLD_W / 2 + 180;
    world.asteroids[world.asteroids.length - 1].y = 190;
    world.asteroids[world.asteroids.length - 1].hp = 14;
    world.spawnMine();
    world.mines[0].x = 240;
    world.mines[0].y = 620;
    world.spawnMine();
    world.mines[1].x = 1040;
    world.mines[1].y = 560;
    world.spawnPowerUp(760, 300, 'overdrive');
    world.burst(700, 210, '#ff5ad1', 34, 420, 4);
    world.burst(700, 210, '#ffffff', 12, 260, 2.5);
    world.burst(430, 480, '#ff9f5a', 20, 300, 3.5);
    world.popup(700, 170, 'CORE CRACKED! +2000', '#ff5ad1');
    world.popup(980, 380, '+200', '#ffd166');
    return 'playing';
  }

  if (scene === 'gameover') {
    world.reset();
    world.wave = 9;
    world.score = 87340;
    world.bestCombo = 27;
    world.shardsCollected = 214;
    world.shotsFired = 486;
    world.shotsHit = 311;
    world.ship.alive = false;
    world.lives = 0;
    seedField(world, 7, 8, 0);
    world.burst(WORLD_W / 2, WORLD_H / 2 + 80, '#ff5a3c', 40, 420, 4);
    world.burst(WORLD_W / 2, WORLD_H / 2 + 80, '#ffd166', 20, 300, 3);
    return 'gameover';
  }

  // 'title' and anything unknown: the title screen over a quiet belt.
  world.reset();
  world.wave = 0;
  for (let i = 0; i < 5; i++) {
    world.spawnAsteroid(i % 2 === 0 ? 'large' : 'medium', 140 + i * 220, 150 + (i % 2) * 420);
  }
  for (let i = 0; i < 6; i++) {
    world.spawnShard(300 + i * 130, 620 - (i % 3) * 60);
  }
  return 'title';
}
