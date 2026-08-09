// Compensation & Benefits — Compa-Ratio, Total Rewards, Merit Budget
// Model: standard compensation-analyst formulas (compa-ratio, range
// penetration, total rewards statement, merit pool allocation). Aggregate/
// parametric inputs only — a salary band and a compa-ratio, never an
// individual's identity.

export function computeCompaRatio({ salary, bandMin, bandMid, bandMax }) {
  const compaRatio = bandMid > 0 ? salary / bandMid : 0;
  const rangePenetration = bandMax > bandMin ? (salary - bandMin) / (bandMax - bandMin) : 0;
  const position = compaRatio < 0.9 ? "below range" : compaRatio > 1.1 ? "above range" : "in range";
  return { compaRatio, rangePenetration, position };
}

export function computeTotalRewards({ salary, bonusTargetPct, benefitsValue }) {
  const bonusValue = salary * (bonusTargetPct / 100);
  const total = salary + bonusValue + benefitsValue;
  return {
    salary, bonusValue, benefitsValue, total,
    breakdown: [
      { name: "Base Salary", value: salary },
      { name: "Target Bonus", value: bonusValue },
      { name: "Benefits (est.)", value: benefitsValue },
    ],
  };
}

export function simulateMeritBudget({
  headcount, avgSalary, meritPoolPct, belowRangeCount, avgGapToMinPct,
}) {
  const totalPayroll = headcount * avgSalary;
  const meritBudget = totalPayroll * (meritPoolPct / 100);
  // Cost to bring everyone below range up to band minimum, as a reference point
  const costToCloseBelowRange = belowRangeCount * avgSalary * (avgGapToMinPct / 100);
  const remainingForMerit = Math.max(0, meritBudget - costToCloseBelowRange);
  const avgMeritIncreasePct = headcount > 0 ? (remainingForMerit / totalPayroll) * 100 : 0;

  return {
    totalPayroll, meritBudget, costToCloseBelowRange, remainingForMerit, avgMeritIncreasePct,
    fundsCoverBelowRange: meritBudget >= costToCloseBelowRange,
  };
}

// Computes compa-ratio for every uploaded salary record and summarizes the
// distribution — the real-data counterpart to the single-employee sliders.
export function computeCompaRatiosBatch(records) {
  const scored = records.map((r, i) => ({
    id: `e${i + 1}`,
    ...computeCompaRatio({ salary: r.salary, bandMin: r.bandMin, bandMid: r.bandMid, bandMax: r.bandMax }),
  }));

  const total = scored.length || 1;
  const belowRange = scored.filter((s) => s.position === "below range").length;
  const inRange = scored.filter((s) => s.position === "in range").length;
  const aboveRange = scored.filter((s) => s.position === "above range").length;
  const avgCompaRatio = scored.reduce((s, r) => s + r.compaRatio, 0) / total;

  return {
    scored,
    avgCompaRatio,
    distribution: { belowRange: belowRange / total, inRange: inRange / total, aboveRange: aboveRange / total },
    counts: { belowRange, inRange, aboveRange, total: scored.length },
  };
}
