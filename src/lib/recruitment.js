// Recruitment & Hiring — Funnel Conversion, Time-to-Hire, Cost-per-Hire
// Model: standard recruiting-funnel math (stage conversion rates applied
// sequentially) plus simple cost/time aggregation. Textbook TA metrics —
// no individual candidate data involved, only aggregate rates and counts.

export function computeFunnel({
  applicants, screenRate, interviewRate, offerRate, acceptRate,
}) {
  const screened = applicants * screenRate;
  const interviewed = screened * interviewRate;
  const offered = interviewed * offerRate;
  const hired = offered * acceptRate;

  const overallYield = applicants > 0 ? hired / applicants : 0;

  return {
    stages: [
      { name: "Applied", count: applicants },
      { name: "Screened", count: screened },
      { name: "Interviewed", count: interviewed },
      { name: "Offered", count: offered },
      { name: "Hired", count: hired },
    ],
    hired,
    overallYield,
  };
}

export function computeTimeToHire({ daysToScreen, daysToInterview, daysToOffer, daysToAccept }) {
  const total = daysToScreen + daysToInterview + daysToOffer + daysToAccept;
  return {
    total,
    breakdown: [
      { name: "Screening", days: daysToScreen },
      { name: "Interviewing", days: daysToInterview },
      { name: "Offer process", days: daysToOffer },
      { name: "Accept & onboarding prep", days: daysToAccept },
    ],
  };
}

export function computeCostPerHire({ advertisingCost, recruiterCost, interviewOverheadCost, hired }) {
  const totalCost = advertisingCost + recruiterCost + interviewOverheadCost;
  const costPerHire = hired > 0 ? totalCost / hired : 0;
  return { totalCost, costPerHire };
}

// Builds the same funnel shape directly from real stage counts (e.g. an
// uploaded CSV row of applied/screened/interviewed/offered/hired totals),
// bypassing the rate-based simulation above.
export function funnelFromCounts({ applied, screened, interviewed, offered, hired }) {
  const overallYield = applied > 0 ? hired / applied : 0;
  return {
    stages: [
      { name: "Applied", count: applied },
      { name: "Screened", count: screened },
      { name: "Interviewed", count: interviewed },
      { name: "Offered", count: offered },
      { name: "Hired", count: hired },
    ],
    hired,
    overallYield,
    derivedRates: {
      screenRate: applied > 0 ? screened / applied : 0,
      interviewRate: screened > 0 ? interviewed / screened : 0,
      offerRate: interviewed > 0 ? offered / interviewed : 0,
      acceptRate: offered > 0 ? hired / offered : 0,
    },
  };
}
