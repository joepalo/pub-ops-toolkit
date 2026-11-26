// Weekly exceptions report: check each data source is present and current
// before using it, then rate the week red / amber / green.
// A figure from a missing or stale source is never shown as if it were current.

export function daysBetween(a, b) {
  return Math.round((new Date(b) - new Date(a)) / 86400000);
}

export function sourceStatus(source, reportDate, maxAgeDays = 2) {
  if (!source.lastUpdated || source.value === null || source.value === undefined) {
    return { ...source, status: "missing", age: null };
  }
  const age = daysBetween(source.lastUpdated, reportDate);
  return { ...source, status: age > maxAgeDays ? "stale" : "current", age };
}

// Rules a manager would read on a Monday morning. Each one names the source it
// depends on, so it can be held back if that source isn't current.
export const rules = [
  {
    id: "salesVsForecast",
    label: "Sales against forecast",
    needs: ["sales"],
    evaluate: ({ sales }, ctx) => {
      const pct = ((sales - ctx.forecast) / ctx.forecast) * 100;
      const rag = pct >= -3 ? "green" : pct >= -8 ? "amber" : "red";
      return { rag, text: `£${sales.toLocaleString("en-GB")} against £${ctx.forecast.toLocaleString("en-GB")} forecast (${pct >= 0 ? "+" : ""}${pct.toFixed(1)}%)` };
    },
  },
  {
    id: "labourPct",
    label: "Labour as % of sales",
    needs: ["sales", "labour"],
    evaluate: ({ sales, labour }, ctx) => {
      const pct = ((labour * ctx.avgHourlyRate) / sales) * 100;
      const rag = pct <= ctx.labourTargetPct ? "green" : pct <= ctx.labourTargetPct + 2 ? "amber" : "red";
      return { rag, text: `${pct.toFixed(1)}% against a ${ctx.labourTargetPct}% target (${labour} hours worked)` };
    },
  },
  {
    id: "gp",
    label: "Gross profit",
    needs: ["gp"],
    evaluate: ({ gp }) => {
      const rag = gp >= 70 ? "green" : gp >= 67 ? "amber" : "red";
      return { rag, text: `${gp}% GP` };
    },
  },
  {
    id: "waste",
    label: "Waste",
    needs: ["waste"],
    evaluate: ({ waste }) => ({ rag: waste <= 150 ? "green" : "amber", text: `£${waste} logged` }),
  },
  {
    id: "training",
    label: "Training",
    needs: ["train"],
    evaluate: ({ train }) => ({ rag: train === 0 ? "green" : "amber", text: `${train} certificate(s) expired` }),
  },
];

export function buildReport({ sources, reportDate, forecast, avgHourlyRate, labourTargetPct }) {
  const checked = sources.map((s) => sourceStatus(s, reportDate));
  const byId = Object.fromEntries(checked.map((s) => [s.id, s]));
  const ctx = { forecast, avgHourlyRate, labourTargetPct };

  const lines = rules.map((rule) => {
    const blocked = rule.needs.map((id) => byId[id]).filter((s) => s.status !== "current");
    if (blocked.length) {
      return {
        ...rule,
        rag: "held",
        text: `Held back: ${blocked.map((s) => `${s.name} is ${s.status === "missing" ? "missing" : `${s.age} day${s.age === 1 ? "" : "s"} old`}`).join("; ")}`,
      };
    }
    const values = Object.fromEntries(rule.needs.map((id) => [id, byId[id].value]));
    return { ...rule, ...rule.evaluate(values, ctx) };
  });

  return { sources: checked, lines };
}
