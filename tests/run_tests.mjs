import { computeFunnel, computeTimeToHire, computeCostPerHire, funnelFromCounts } from "../src/lib/recruitment.js";
import { generateRatings, bucketRatings, calibrationGap, generateNineBox, classifyNineBox, nineBoxFromRecords } from "../src/lib/performance.js";
import { computeRiskScore, forecastAttrition, WEIGHTS, computeRiskScoresBatch } from "../src/lib/attrition.js";
import { computeCompaRatio, computeTotalRewards, simulateMeritBudget, computeCompaRatiosBatch } from "../src/lib/compensation.js";
import { computeSkillGaps, computeTrainingPlan, computeTrainingROI, SKILL_NAMES, averageSkillsFromRecords } from "../src/lib/learning.js";
import { simulateHeadcount, monthsToTarget, computeSpanOfControl, mergeActualWithProjection } from "../src/lib/workforce.js";
import { requireColumns, numericColumn } from "../src/lib/csvParse.js";

let pass = 0, fail = 0;
function assert(cond, msg) { if (cond) pass++; else { fail++; console.error("FAIL:", msg); } }
function approx(a, b, tol = 1e-2) { return Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)); }

// ---- Recruitment ----
{
  const f = computeFunnel({ applicants: 1000, screenRate: 0.4, interviewRate: 0.5, offerRate: 0.6, acceptRate: 0.8 });
  assert(approx(f.stages[1].count, 400), `screened should be 400, got ${f.stages[1].count}`);
  assert(approx(f.hired, 1000 * 0.4 * 0.5 * 0.6 * 0.8), `hired count mismatch, got ${f.hired}`);
  assert(f.overallYield > 0 && f.overallYield < 1, "overall yield should be a fraction");

  const t = computeTimeToHire({ daysToScreen: 3, daysToInterview: 10, daysToOffer: 4, daysToAccept: 5 });
  assert(t.total === 22, `time to hire total should be 22, got ${t.total}`);

  const c = computeCostPerHire({ advertisingCost: 5000, recruiterCost: 8000, interviewOverheadCost: 2000, hired: 15 });
  assert(approx(c.costPerHire, 1000), `cost per hire should be 1000, got ${c.costPerHire}`);
}

// ---- Performance ----
{
  const ratings = generateRatings({ workforceSize: 500, meanRating: 3.2, stdDev: 0.7, seed: 1 });
  assert(ratings.length === 500, "should generate 500 ratings");
  assert(ratings.every((r) => r >= 1 && r <= 5), "all ratings should be clamped to 1-5");

  const ratingsA = generateRatings({ workforceSize: 100, meanRating: 3, stdDev: 0.5, seed: 99 });
  const ratingsB = generateRatings({ workforceSize: 100, meanRating: 3, stdDev: 0.5, seed: 99 });
  assert(JSON.stringify(ratingsA) === JSON.stringify(ratingsB), "same seed should produce identical ratings (reproducible)");

  const buckets = bucketRatings(ratings);
  assert(buckets.length === 5, "should have 5 rating buckets");
  const totalBucketed = buckets.reduce((s, b) => s + b.count, 0);
  assert(totalBucketed === 500, `bucket counts should sum to 500, got ${totalBucketed}`);

  const gap = calibrationGap(buckets, { top: 0.2, middle: 0.7, bottom: 0.1 });
  assert(typeof gap.top.gap === "number", "calibration gap should compute numeric gaps");

  const nineBox = generateNineBox({ workforceSize: 200, seed: 3 });
  assert(nineBox.length === 200, "should generate 200 nine-box points");
  assert(nineBox.every((p) => p.performance >= 1 && p.performance <= 5), "performance should be clamped");
  assert(classifyNineBox(5, 5) === "high-high", "top-right corner should classify as high-high");
  assert(classifyNineBox(1, 1) === "low-low", "bottom-left corner should classify as low-low");
}

// ---- Attrition ----
{
  const sumWeights = WEIGHTS.lowEngagement + WEIGHTS.lowManagerRating + WEIGHTS.belowMarketPay + WEIGHTS.promotionStall;
  assert(approx(sumWeights, 0.9, 0.001), `positive weights should sum to 0.9 (before tenure protection), got ${sumWeights}`);

  const highRisk = computeRiskScore({ engagementScore: 1, managerRating: 1, compRatio: 0.7, monthsSincePromotion: 60, tenureMonths: 0 });
  assert(highRisk.category === "high", `expected high risk category, got ${highRisk.category}`);

  const lowRisk = computeRiskScore({ engagementScore: 5, managerRating: 5, compRatio: 1.1, monthsSincePromotion: 3, tenureMonths: 36 });
  assert(lowRisk.category === "low", `expected low risk category, got ${lowRisk.category}`);
  assert(lowRisk.score < highRisk.score, "low-risk profile should score below high-risk profile");
  assert(highRisk.drivers.length === 4, "should return 4 ranked drivers");

  const forecast = forecastAttrition({ headcount: 1000, baselineMonthlyRatePct: 1.5, riskDistribution: { low: 0.6, medium: 0.3, high: 0.1 }, months: 12 });
  assert(forecast.length === 13, "forecast should include month 0 through 12");
  assert(forecast[12].headcount < forecast[0].headcount, "headcount should decline over time with attrition and no hiring");
}

// ---- Compensation ----
{
  const comp = computeCompaRatio({ salary: 85000, bandMin: 80000, bandMid: 100000, bandMax: 120000 });
  assert(approx(comp.compaRatio, 0.85), `compa-ratio should be 0.85, got ${comp.compaRatio}`);
  assert(comp.position === "below range", `0.85 compa-ratio should be below range, got ${comp.position}`);

  const inRange = computeCompaRatio({ salary: 100000, bandMin: 80000, bandMid: 100000, bandMax: 120000 });
  assert(inRange.position === "in range", `1.0 compa-ratio should be in range, got ${inRange.position}`);

  const rewards = computeTotalRewards({ salary: 100000, bonusTargetPct: 15, benefitsValue: 20000 });
  assert(approx(rewards.total, 135000), `total rewards should be 135000, got ${rewards.total}`);

  const budget = simulateMeritBudget({ headcount: 200, avgSalary: 80000, meritPoolPct: 3, belowRangeCount: 10, avgGapToMinPct: 5 });
  assert(budget.meritBudget > 0, "merit budget should be positive");
  assert(budget.costToCloseBelowRange > 0, "cost to close below-range gaps should be positive");
}

// ---- Learning & Development ----
{
  const gaps = computeSkillGaps({ required: [4, 4, 3, 4, 5], current: [2, 4, 3, 3, 3] });
  assert(gaps.length === SKILL_NAMES.length, "should return one gap entry per skill");
  assert(gaps[0].gap === 2, `Technical gap should be 2, got ${gaps[0].gap}`);
  assert(gaps[1].gap === 0, `Communication gap should be 0 (already at required), got ${gaps[1].gap}`);

  const plan = computeTrainingPlan({ gaps, upliftPerHour: 0.1, costPerHour: 50 });
  assert(approx(plan[0].hoursNeeded, 20), `Technical hours needed should be 20, got ${plan[0].hoursNeeded}`);
  assert(approx(plan[0].cost, 1000), `Technical training cost should be 1000, got ${plan[0].cost}`);

  const roi = computeTrainingROI({ trainingPlan: plan, valuePerSkillPoint: 2000 });
  assert(roi.totalGapClosed === gaps.reduce((s, g) => s + g.gap, 0), "ROI gap-closed should match sum of gaps");
  assert(roi.roiIndex > 0, "ROI index should be positive when there is a gap to close");
}

// ---- Workforce Planning ----
{
  const series = simulateHeadcount({ startingHeadcount: 500, monthlyAttritionRatePct: 1, monthlyHires: 10, months: 24, avgFullyLoadedCost: 90000 });
  assert(series.length === 25, "series should include month 0 through 24");
  assert(series[0].headcount === 500, "starting headcount should match input");
  assert(approx(series[24].cost, series[24].headcount * 90000, 0.01), "cost should approximately equal headcount * avg fully loaded cost");

  const growing = simulateHeadcount({ startingHeadcount: 100, monthlyAttritionRatePct: 0.5, monthlyHires: 5, months: 12, avgFullyLoadedCost: 80000 });
  assert(growing[12].headcount > growing[0].headcount, "with hires exceeding attrition, headcount should grow");

  const target = monthsToTarget(growing, 130);
  assert(target !== null && target > 0, "should find a month where target headcount is reached");
  assert(monthsToTarget(growing, 100000) === null, "unreachable target should return null");

  const span = computeSpanOfControl({ totalManagers: 20, totalIndividualContributors: 180 });
  assert(approx(span.avgSpan, 9), `average span should be 9, got ${span.avgSpan}`);
  assert(span.assessment === "balanced", `span of 9 should be balanced, got ${span.assessment}`);
}

// ---- CSV upload: recruitment funnel from real counts ----
{
  const f = funnelFromCounts({ applied: 800, screened: 320, interviewed: 160, offered: 90, hired: 70 });
  assert(f.hired === 70, `hired should pass through as 70, got ${f.hired}`);
  assert(approx(f.overallYield, 70 / 800), `overall yield mismatch, got ${f.overallYield}`);
  assert(approx(f.derivedRates.screenRate, 0.4), `derived screen rate should be 0.4, got ${f.derivedRates.screenRate}`);
}

// ---- CSV upload: performance 9-box from real records ----
{
  const points = nineBoxFromRecords([5, 1, 3], [5, 1, 3]);
  assert(points.length === 3, "should produce one point per record");
  assert(points[0].box === "high-high", `first point should be high-high, got ${points[0].box}`);
  const noPotential = nineBoxFromRecords([4, 2], []);
  assert(noPotential[0].potential === 4, "missing potential column should fall back to performance value");
}

// ---- CSV upload: attrition batch scoring ----
{
  const records = [
    { engagementScore: 1, managerRating: 1, compRatio: 0.7, monthsSincePromotion: 60, tenureMonths: 0 },
    { engagementScore: 5, managerRating: 5, compRatio: 1.1, monthsSincePromotion: 3, tenureMonths: 36 },
  ];
  const { scored, distribution } = computeRiskScoresBatch(records);
  assert(scored.length === 2, "should score every record");
  assert(scored[0].category === "high", `first record should be high risk, got ${scored[0].category}`);
  assert(scored[1].category === "low", `second record should be low risk, got ${scored[1].category}`);
  assert(approx(distribution.high + distribution.medium + distribution.low, 1), "distribution fractions should sum to 1");
}

// ---- CSV upload: compensation batch compa-ratio ----
{
  const records = [
    { salary: 85000, bandMin: 80000, bandMid: 100000, bandMax: 120000 },
    { salary: 100000, bandMin: 80000, bandMid: 100000, bandMax: 120000 },
    { salary: 130000, bandMin: 80000, bandMid: 100000, bandMax: 120000 },
  ];
  const result = computeCompaRatiosBatch(records);
  assert(result.counts.total === 3, "should score every salary record");
  assert(result.counts.belowRange === 1, `expected 1 below-range record, got ${result.counts.belowRange}`);
  assert(result.counts.aboveRange === 1, `expected 1 above-range record, got ${result.counts.aboveRange}`);
  assert(approx(result.avgCompaRatio, (0.85 + 1.0 + 1.3) / 3), `avg compa-ratio mismatch, got ${result.avgCompaRatio}`);
}

// ---- CSV upload: learning average skills from records ----
{
  const records = [
    { skill1: 2, skill2: 3, skill3: 2, skill4: 3, skill5: 4 },
    { skill1: 4, skill2: 3, skill3: 4, skill4: 3, skill5: 2 },
  ];
  const avgs = averageSkillsFromRecords(records);
  assert(avgs.length === SKILL_NAMES.length, "should return one average per skill");
  assert(approx(avgs[0], 3), `skill1 average should be 3, got ${avgs[0]}`);
  assert(approx(avgs[4], 3), `skill5 average should be 3, got ${avgs[4]}`);
}

// ---- CSV upload: workforce actual-vs-projected merge ----
{
  const projected = [{ month: 0, headcount: 100 }, { month: 1, headcount: 102 }, { month: 2, headcount: 104 }];
  const actual = [{ month: 0, headcount: 100 }, { month: 1, headcount: 99 }];
  const merged = mergeActualWithProjection(actual, projected);
  assert(merged.length === 3, "merged series should match projection length");
  assert(merged[1].actual === 99, `month 1 actual should be 99, got ${merged[1].actual}`);
  assert(merged[2].actual === null, "month with no actual data should be null, not missing");
}

// ---- CSV parsing helpers ----
{
  const map = requireColumns(["Engagement Score", "Manager Rating", "comp_ratio"], ["engagementScore", "managerRating", "compRatio"]);
  assert(map.engagementScore === "Engagement Score", "should map normalized column names back to original headers");

  let threw = false;
  try { requireColumns(["Engagement Score"], ["engagementScore", "managerRating"]); } catch { threw = true; }
  assert(threw, "should throw when a required column is missing");

  const nums = numericColumn([{ x: 5 }, { x: "not a number" }, { x: 7 }, { x: null }], { k: "x" }, "k");
  assert(JSON.stringify(nums) === JSON.stringify([5, 7]), `should filter to only valid numbers, got ${JSON.stringify(nums)}`);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
