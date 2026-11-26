// Kitchen ordering: turn forecast sales into covers, covers into stock needed,
// and stock needed into a draft order rounded up to supplier pack sizes.

export function coversFromSales(sales, avgSpendPerCover, foodShare = 0.55) {
  return Math.round((sales * foodShare) / avgSpendPerCover);
}

export function draftOrder(stock, covers, bufferPct = 10) {
  return stock.map((s) => {
    const needed = (covers / 100) * s.usePer100Covers * (1 + bufferPct / 100);
    if (s.onHand === null || s.onHand === undefined) {
      // Never guess a stock level: ask for a count instead.
      return { ...s, needed, order: null, status: "count" };
    }
    const shortfall = Math.max(0, needed - s.onHand);
    const packs = Math.ceil(shortfall / s.pack - 1e-9);
    const order = +(packs * s.pack).toFixed(2);
    return { ...s, needed, order, packs, status: order > 0 ? "order" : "ok" };
  });
}

// A generic opening and closing kitchen check, based on public UK guidance
// (Food Standards Agency "Safer food, better business"). It is a demo, not a
// substitute for a site's own food safety management system.
export const auditChecks = [
  { area: "Fridges", check: "Each fridge reading at 8°C or below (aim for 5°C or below)", type: "temp", max: 8 },
  { area: "Freezers", check: "Each freezer at -18°C or below", type: "temp", max: -18 },
  { area: "Hot holding", check: "Food held hot at 63°C or above", type: "temp", min: 63 },
  { area: "Labelling", check: "Opened and prepared food labelled with use-by dates", type: "yesno" },
  { area: "Allergens", check: "Allergen information up to date for today's menu and specials", type: "yesno" },
  { area: "Cleaning", check: "Opening cleaning schedule completed and signed", type: "yesno" },
  { area: "Probe", check: "Probe thermometer cleaned and checked today", type: "yesno" },
];

export function checkResult(check, value) {
  if (value === "" || value === null || value === undefined) return "missing";
  if (check.type === "yesno") return value === "yes" ? "pass" : "fail";
  const v = Number(value);
  if (Number.isNaN(v)) return "missing";
  if (check.max !== undefined && v > check.max) return "fail";
  if (check.min !== undefined && v < check.min) return "fail";
  return "pass";
}
