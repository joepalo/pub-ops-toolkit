// Forecast check: score two frozen forecasts against the same complete actual sales.

// Distinguish valid numbers (including explicit 0) from missing/blank and invalid/negative values.
export function classifyAmount(raw) {
  if (raw === null || raw === undefined) {
    return { ok: false, reason: "missing", value: null };
  }
  if (typeof raw === "string" && raw.trim() === "") {
    return { ok: false, reason: "missing", value: null };
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) {
    return { ok: false, reason: "invalid", value: null };
  }
  return { ok: true, reason: "ok", value };
}

export function mae(forecast, actual) {
  if (!forecast.length || forecast.length !== actual.length) return null;
  const errs = forecast.map((f, i) => Math.abs(f - actual[i]));
  return errs.reduce((a, b) => a + b, 0) / errs.length;
}

// Weighted absolute percentage error: total error divided by total actual sales.
// Returns null when there are no observations or total actual sales are zero.
export function wape(forecast, actual) {
  if (!forecast.length || forecast.length !== actual.length) return null;
  const total = actual.reduce((a, b) => a + b, 0);
  if (total <= 0) return null;
  const err = forecast.reduce((s, f, i) => s + Math.abs(f - actual[i]), 0);
  return (err / total) * 100;
}

// Compare the company forecast with an independent baseline strictly on complete valid dates.
// Days where the two forecasts disagree by more than `challengePct` are flagged for a
// manager to look at before the rota is built.
export function compareForecasts(week, challengePct = 10) {
  const days = week.map((d) => {
    const companyCheck = classifyAmount(d.company);
    const baselineCheck = classifyAmount(d.baseline);
    const actualCheck = classifyAmount(d.actual);
    const missingFields = [];
    const invalidFields = [];
    for (const [k, c] of [
      ["company", companyCheck],
      ["baseline", baselineCheck],
      ["actual", actualCheck],
    ]) {
      if (c.reason === "missing") missingFields.push(k);
      else if (c.reason === "invalid") invalidFields.push(k);
    }

    const eligible = companyCheck.ok && baselineCheck.ok && actualCheck.ok;
    const forecastsValid = companyCheck.ok && baselineCheck.ok;
    const rowStatus = eligible
      ? "ok"
      : invalidFields.length
        ? "invalid"
        : "missing";

    const gapPct =
      forecastsValid && companyCheck.value > 0
        ? (Math.abs(baselineCheck.value - companyCheck.value) / companyCheck.value) * 100
        : null;
    const challenge = gapPct !== null && gapPct > challengePct;

    let closer = null;
    if (eligible) {
      const dc = Math.abs(companyCheck.value - actualCheck.value);
      const db = Math.abs(baselineCheck.value - actualCheck.value);
      closer = dc === db ? "tie" : dc < db ? "company" : "baseline";
    }

    return {
      ...d,
      companyValue: companyCheck.ok ? companyCheck.value : null,
      baselineValue: baselineCheck.ok ? baselineCheck.value : null,
      actualValue: actualCheck.ok ? actualCheck.value : null,
      eligible,
      rowStatus,
      missingFields,
      invalidFields,
      gapPct,
      challenge,
      closer,
    };
  });

  const eligibleDays = days.filter((d) => d.eligible);
  const actual = eligibleDays.map((d) => d.actualValue);
  const company = eligibleDays.map((d) => d.companyValue);
  const baseline = eligibleDays.map((d) => d.baselineValue);
  const actualTotal = actual.reduce((a, b) => a + b, 0);

  const scores = {
    company: { wape: wape(company, actual), mae: mae(company, actual) },
    baseline: { wape: wape(baseline, actual), mae: mae(baseline, actual) },
  };

  let winner = null;
  let winnerReason = "no-complete-days";
  if (eligibleDays.length === 0) {
    winner = null;
    winnerReason = "no-complete-days";
  } else if (actualTotal <= 0) {
    winner = null;
    winnerReason = "zero-actuals";
  } else if (scores.company.wape === scores.baseline.wape) {
    winner = "tie";
    winnerReason = "tie";
  } else {
    winner = scores.company.wape < scores.baseline.wape ? "company" : "baseline";
    winnerReason = "lowest-wape";
  }

  return {
    scores,
    winner,
    winnerReason,
    comparableCount: eligibleDays.length,
    totalDays: days.length,
    comparedDays: eligibleDays.map((d) => d.day),
    excludedDays: days
      .filter((d) => !d.eligible)
      .map((d) => ({
        day: d.day,
        reason: d.rowStatus,
        missingFields: d.missingFields,
        invalidFields: d.invalidFields,
      })),
    actualTotal,
    days,
  };
}

// Build a validated 7-day payload for Workforce Planner's client-side #forecast-import hash.
// Basis: "recommended" (winner overall, falling back to whichever forecast is valid),
// "company", or "baseline".
export function buildPlannerImportPayload(cmp, basis = "recommended") {
  const chosenBasis =
    basis === "company" || basis === "baseline"
      ? basis
      : cmp.winner === "baseline"
        ? "baseline"
        : "company";
  const order = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const days = order.map((dayName) => {
    const d = cmp.days.find((x) => x.day === dayName);
    if (!d) return { day: dayName, totalPence: null, basis: null };
    let val = null;
    let used = null;
    if (chosenBasis === "baseline") {
      val = d.baselineValue;
      used = val !== null ? "baseline" : null;
    } else if (chosenBasis === "company") {
      val = d.companyValue;
      used = val !== null ? "company" : null;
    }
    if (val === null && basis === "recommended") {
      if (d.companyValue !== null) {
        val = d.companyValue;
        used = "company";
      } else if (d.baselineValue !== null) {
        val = d.baselineValue;
        used = "baseline";
      }
    }
    if (val === null || !Number.isFinite(val) || val < 0) {
      return { day: dayName, totalPence: null, basis: null };
    }
    const pence = Math.round(val * 100);
    if (!Number.isSafeInteger(pence) || pence > 1000000000) {
      return { day: dayName, totalPence: null, basis: null };
    }
    return { day: dayName, totalPence: pence, basis: used };
  });
  return {
    v: 1,
    source: "pub-ops-toolkit/forecast-rota",
    days,
  };
}
