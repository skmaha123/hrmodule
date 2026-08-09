// Engagement & Attrition Risk — Transparent Weighted Risk Score
// Model: a documented, hand-weighted heuristic (NOT a trained ML model) that
// combines five common attrition signals into a 0-1 risk score. Weights are
// a reasonable starting point drawn from common People Analytics practice —
// tune WEIGHTS to your own organization's validated drivers before relying
// on this for real decisions.

export const WEIGHTS = {
  lowEngagement: 0.30,
  lowManagerRating: 0.20,
  belowMarketPay: 0.20,
  promotionStall: 0.20,
  tenureProtective: 0.10, // longer tenure slightly reduces risk, up to a cap
};

export function computeRiskScore({
  engagementScore, // 1-5
  managerRating,   // 1-5
  compRatio,       // salary / market midpoint, e.g. 0.95
  monthsSincePromotion,
  tenureMonths,
}) {
  const engagementFactor = 1 - engagementScore / 5;
  const managerFactor = 1 - managerRating / 5;
  const payFactor = Math.max(0, 1 - compRatio); // 0 if at/above market, rises below
  const promotionFactor = Math.min(monthsSincePromotion / 60, 1); // caps at 5 years
  const tenureProtection = Math.min(tenureMonths / 24, 1); // caps at 2 years

  const raw = (
    WEIGHTS.lowEngagement * engagementFactor
    + WEIGHTS.lowManagerRating * managerFactor
    + WEIGHTS.belowMarketPay * payFactor
    + WEIGHTS.promotionStall * promotionFactor
    - WEIGHTS.tenureProtective * tenureProtection
  );

  const score = Math.min(1, Math.max(0, raw));
  const category = score >= 0.6 ? "high" : score >= 0.35 ? "medium" : "low";

  const drivers = [
    { name: "Engagement", contribution: WEIGHTS.lowEngagement * engagementFactor },
    { name: "Manager relationship", contribution: WEIGHTS.lowManagerRating * managerFactor },
    { name: "Pay vs. market", contribution: WEIGHTS.belowMarketPay * payFactor },
    { name: "Promotion stall", contribution: WEIGHTS.promotionStall * promotionFactor },
  ].sort((a, b) => b.contribution - a.contribution);

  return { score, category, drivers };
}

export function forecastAttrition({
  headcount, baselineMonthlyRatePct, riskDistribution, months,
}) {
  // riskDistribution: { low: 0.5, medium: 0.35, high: 0.15 } (fractions of headcount)
  // High/medium risk groups attrite faster than baseline, low risk slower.
  const multipliers = { low: 0.5, medium: 1.0, high: 2.2 };
  const baseline = baselineMonthlyRatePct / 100;

  let remaining = { low: headcount * riskDistribution.low, medium: headcount * riskDistribution.medium, high: headcount * riskDistribution.high };
  const series = [{ month: 0, headcount: Math.round(remaining.low + remaining.medium + remaining.high) }];

  for (let m = 1; m <= months; m++) {
    remaining = {
      low: remaining.low * (1 - baseline * multipliers.low),
      medium: remaining.medium * (1 - baseline * multipliers.medium),
      high: remaining.high * (1 - baseline * multipliers.high),
    };
    series.push({ month: m, headcount: Math.round(remaining.low + remaining.medium + remaining.high) });
  }

  return series;
}

// Scores every row of an uploaded employee-profile CSV and returns both the
// per-row scores and a portfolio-level risk distribution — the real-data
// counterpart to the single-profile slider above.
export function computeRiskScoresBatch(records) {
  const scored = records.map((r, i) => ({
    id: `e${i + 1}`,
    ...computeRiskScore({
      engagementScore: r.engagementScore,
      managerRating: r.managerRating,
      compRatio: r.compRatio,
      monthsSincePromotion: r.monthsSincePromotion,
      tenureMonths: r.tenureMonths,
    }),
  }));

  const total = scored.length || 1;
  const distribution = {
    low: scored.filter((s) => s.category === "low").length / total,
    medium: scored.filter((s) => s.category === "medium").length / total,
    high: scored.filter((s) => s.category === "high").length / total,
  };

  return { scored, distribution };
}
