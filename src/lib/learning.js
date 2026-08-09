// Learning & Development — Skill Gap Analysis & Training Investment
// Model: gap = required - current per skill; training hours and cost scale
// linearly off a configurable uplift-per-hour rate (diminishing returns are
// a reasonable real-world refinement, intentionally left as a documented
// simplification here). ROI is expressed as a relative index, not a
// currency figure — it's for comparing training options, not accounting.

export const SKILL_NAMES = ["Technical", "Communication", "Leadership", "Problem Solving", "Domain Knowledge"];

export function computeSkillGaps({ required, current }) {
  return SKILL_NAMES.map((name, i) => {
    const gap = Math.max(0, required[i] - current[i]);
    return { name, required: required[i], current: current[i], gap };
  });
}

export function computeTrainingPlan({ gaps, upliftPerHour, costPerHour }) {
  return gaps.map((g) => {
    const hoursNeeded = upliftPerHour > 0 ? g.gap / upliftPerHour : 0;
    const cost = hoursNeeded * costPerHour;
    return { ...g, hoursNeeded, cost };
  });
}

export function computeTrainingROI({ trainingPlan, valuePerSkillPoint }) {
  const totalGapClosed = trainingPlan.reduce((s, t) => s + t.gap, 0);
  const totalCost = trainingPlan.reduce((s, t) => s + t.cost, 0);
  const totalValue = totalGapClosed * valuePerSkillPoint;
  const roiIndex = totalCost > 0 ? totalValue / totalCost : 0;
  return { totalGapClosed, totalCost, totalValue, roiIndex };
}

// Averages current skill levels across an uploaded team roster (one row per
// employee, one column per skill) into the same shape computeSkillGaps
// expects — so a real team's current-state input can replace the manual
// slider guess.
export function averageSkillsFromRecords(records) {
  return SKILL_NAMES.map((name, i) => {
    const key = `skill${i + 1}`;
    const values = records.map((r) => r[key]).filter((v) => typeof v === "number" && !Number.isNaN(v));
    const avg = values.length > 0 ? values.reduce((s, v) => s + v, 0) / values.length : 0;
    return avg;
  });
}
