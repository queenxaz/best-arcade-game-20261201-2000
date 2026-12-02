// Waves: what each wave of the Shattered Belt throws at the skiff.
// Difficulty climbs in a readable way: more rocks, faster trickle, mines from
// wave 2, and a giant core asteroid every fifth wave that rains star-shards.

/** The spawn queue for wave n: asteroids, mines, and a core every 5th wave. */
export function waveSpawnPlan(n) {
  const plan = [];
  const count = 5 + n * 2;
  for (let i = 0; i < count; i++) {
    const roll = Math.random();
    const kind = roll < 0.45 ? 'large' : roll < 0.8 ? 'medium' : 'small';
    plan.push({ type: 'asteroid', kind });
  }
  const mines = Math.floor(n / 2);
  for (let i = 0; i < mines; i++) plan.push({ type: 'mine' });
  if (n % 5 === 0) plan.push({ type: 'core' });
  // Shuffle so mines and the core never arrive in one clump.
  for (let i = plan.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [plan[i], plan[j]] = [plan[j], plan[i]];
  }
  return plan;
}

/** How fast the wave trickles its spawns in (seconds between spawns). */
export function waveSpawnInterval(n) {
  return Math.max(0.25, 0.9 - n * 0.04);
}

/** The banner text shown when a wave begins. */
export function waveIntro(n) {
  if (n % 5 === 0) return `WAVE ${n} — CORE SURGE`;
  if (n === 1) return 'WAVE 1 — HARVEST THE BELT';
  return `WAVE ${n}`;
}

/** The wave-clear bonus: 250 points per wave survived. */
export function waveClearBonus(n) {
  return 250 * n;
}
