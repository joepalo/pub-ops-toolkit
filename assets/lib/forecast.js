// Forecast check: score two frozen forecasts against the same actual sales.

export function mae(forecast, actual) {
  const errs = forecast.map((f, i) => Math.abs(f - actual[i]));
  return errs.reduce((a, b) => a + b, 0) / errs.length;
}

// Weighted absolute percentage error: total error divided by total actual sales.
export function wape(forecast, actual) {
  const err = forecast.reduce((s, f, i) => s + Math.abs(f - actual[i]), 0);
  const total = actual.reduce((a, b) => a + b, 0);
  return (err / total) * 100;
}

// Compare the company forecast with an independent baseline.
// Days where the two disagree by more than `challengePct` are flagged for a
// manager to look at before the rota is built.
export function compareForecasts(week, challengePct = 10) {
  const actual = week.map((d) => d.actual);
  const company = week.map((d) => d.company);
  const baseline = week.map((d) => d.baseline);

  const scores = {
    company: { wape: wape(company, actual), mae: mae(company, actual) },
    baseline: { wape: wape(baseline, actual), mae: mae(baseline, actual) },
  };
  const winner = scores.company.wape <= scores.baseline.wape ? "company" : "baseline";

  const days = week.map((d) => {
    const gapPct = (Math.abs(d.baseline - d.company) / d.company) * 100;
    const challenge = gapPct > challengePct;
    const closer = Math.abs(d.company - d.actual) <= Math.abs(d.baseline - d.actual) ? "company" : "baseline";
    return { ...d, gapPct, challenge, closer };
  });

  return { scores, winner, days };
}
