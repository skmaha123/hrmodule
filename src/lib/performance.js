// Performance Management — Rating Calibration & 9-Box Grid
// Model: a seeded pseudo-random normal distribution generator (Box–Muller)
// to produce a synthetic rating spread for a workforce of a given size, then
// bucket it against a target/calibrated distribution. The 9-box uses the
// same synthetic population with a correlated "potential" axis. All figures
// are illustrative training data — no real employees involved.

// Simple deterministic PRNG (mulberry32) so demos are reproducible per seed.
function mulberry32(seed) {
  let a = seed;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randNormal(rng) {
  // Box–Muller transform
  const u1 = Math.max(rng(), 1e-9);
  const u2 = rng();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

export function generateRatings({ workforceSize, meanRating, stdDev, seed = 42 }) {
  const rng = mulberry32(seed);
  const ratings = [];
  for (let i = 0; i < workforceSize; i++) {
    const r = meanRating + randNormal(rng) * stdDev;
    ratings.push(Math.min(5, Math.max(1, r)));
  }
  return ratings;
}

const BUCKET_LABELS = ["1 - Needs Improvement", "2 - Developing", "3 - Meets Expectations", "4 - Exceeds", "5 - Outstanding"];

export function bucketRatings(ratings) {
  const counts = [0, 0, 0, 0, 0];
  ratings.forEach((r) => {
    const idx = Math.min(4, Math.max(0, Math.round(r) - 1));
    counts[idx] += 1;
  });
  const total = ratings.length;
  return BUCKET_LABELS.map((label, i) => ({
    label, count: counts[i], pct: total > 0 ? counts[i] / total : 0,
  }));
}

export function calibrationGap(actualBuckets, targetPct) {
  // targetPct: { top: 0.2, middle: 0.7, bottom: 0.1 } — a forced-distribution style target
  const total = actualBuckets.reduce((s, b) => s + b.count, 0) || 1;
  const bottomActual = (actualBuckets[0].count + actualBuckets[1].count) / total;
  const middleActual = actualBuckets[2].count / total;
  const topActual = (actualBuckets[3].count + actualBuckets[4].count) / total;
  return {
    bottom: { actual: bottomActual, target: targetPct.bottom, gap: bottomActual - targetPct.bottom },
    middle: { actual: middleActual, target: targetPct.middle, gap: middleActual - targetPct.middle },
    top: { actual: topActual, target: targetPct.top, gap: topActual - targetPct.top },
  };
}

export function generateNineBox({ workforceSize, seed = 7 }) {
  const rng = mulberry32(seed);
  const points = [];
  for (let i = 0; i < workforceSize; i++) {
    const performance = Math.min(5, Math.max(1, 3 + randNormal(rng) * 1.1));
    // potential correlated with performance but with independent noise
    const potential = Math.min(5, Math.max(1, performance * 0.55 + 3 * 0.45 + randNormal(rng) * 0.9));
    const box = classifyNineBox(performance, potential);
    points.push({ id: `e${i + 1}`, performance, potential, box });
  }
  return points;
}

export function classifyNineBox(performance, potential) {
  const p = performance <= 2.33 ? "low" : performance <= 3.67 ? "mid" : "high";
  const q = potential <= 2.33 ? "low" : potential <= 3.67 ? "mid" : "high";
  return `${p}-${q}`; // e.g. "high-high" = top talent
}

// Uses real uploaded ratings (and optional potential scores) instead of the
// synthetic generator above. `ratings` and `potentials` are plain number
// arrays already extracted from an uploaded CSV.
export function nineBoxFromRecords(ratings, potentials) {
  return ratings.map((performance, i) => {
    const potential = potentials[i] !== undefined ? potentials[i] : performance; // fall back to performance if no potential column
    return { id: `e${i + 1}`, performance, potential, box: classifyNineBox(performance, potential) };
  });
}
