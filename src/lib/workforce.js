// Workforce Planning — Headcount Trajectory, Cost Forecast, Span of Control
// Model: month-by-month headcount = previous - attrition + hires, a standard
// workforce-planning simulation pattern; span of control is a simple ratio.

export function simulateHeadcount({
  startingHeadcount, monthlyAttritionRatePct, monthlyHires, months, avgFullyLoadedCost,
}) {
  const attritionRate = monthlyAttritionRatePct / 100;
  let hc = startingHeadcount;
  const series = [{ month: 0, headcount: Math.round(hc), cost: Math.round(hc * avgFullyLoadedCost) }];

  for (let m = 1; m <= months; m++) {
    const attritionLoss = hc * attritionRate;
    hc = Math.max(0, hc - attritionLoss + monthlyHires);
    series.push({ month: m, headcount: Math.round(hc), cost: Math.round(hc * avgFullyLoadedCost) });
  }

  return series;
}

export function monthsToTarget(series, targetHeadcount) {
  const hit = series.find((s) => s.headcount >= targetHeadcount);
  return hit ? hit.month : null;
}

export function computeSpanOfControl({ totalManagers, totalIndividualContributors }) {
  const avgSpan = totalManagers > 0 ? totalIndividualContributors / totalManagers : 0;
  const assessment = avgSpan < 4 ? "narrow (potentially top-heavy)" : avgSpan > 10 ? "wide (managers may be stretched)" : "balanced";
  return { avgSpan, assessment };
}

// Merges an uploaded actual-headcount time series (month, headcount) with a
// projected series of the same length for side-by-side charting.
export function mergeActualWithProjection(actualRecords, projectedSeries) {
  return projectedSeries.map((p) => {
    const actual = actualRecords.find((r) => r.month === p.month);
    return { ...p, actual: actual ? actual.headcount : null };
  });
}
