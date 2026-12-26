import { test } from "node:test";
import assert from "node:assert/strict";
import { pub, week, shiftTemplates, team, stock, sources, reportDate } from "../assets/data.js";
import { wape, compareForecasts } from "../assets/lib/forecast.js";
import { shiftHours, breakNeeded, buildRota, restHours, minRest } from "../assets/lib/rota.js";
import { draftOrder, checkResult, auditChecks } from "../assets/lib/kitchen.js";
import { sourceStatus, buildReport } from "../assets/lib/exceptions.js";

test("WAPE is total error over total actuals", () => {
  assert.equal(wape([110, 90], [100, 100]), 10);
});

test("forecast check keeps the more accurate forecast and flags event days", () => {
  const r = compareForecasts(week);
  assert.equal(r.winner, "company");
  const flagged = r.days.filter((d) => d.challenge).map((d) => d.day);
  assert.deepEqual(flagged, ["Wed", "Sat"]);
});

test("shift hours handle closing after midnight", () => {
  assert.equal(shiftHours("18:00", "00:30"), 6.5);
});

test("rest between shifts is measured across midnight", () => {
  assert.equal(restHours("00:30", "10:30"), 10);
  assert.equal(restHours("22:00", "10:30"), 12.5);
});

test("breaks follow UK working time rules", () => {
  assert.equal(breakNeeded(6.5, 30), 20);
  assert.equal(breakNeeded(6, 30), 0);
  assert.equal(breakNeeded(5, 17), 30);
});

test("rota respects availability, max hours and under-18 limits", () => {
  const r = buildRota({ week, templates: shiftTemplates, team, labourTargetPct: pub.labourTargetPct, avgHourlyRate: pub.avgHourlyRate });
  for (const s of r.shifts) {
    const p = team.find((t) => t.name === s.name);
    assert.ok(!p.unavailable.includes(s.day), `${s.name} rota'd on unavailable ${s.day}`);
    assert.ok(p.roles.includes(s.role));
    if (p.age < 18) assert.ok(!["close"].includes(s.shift), "under-18 on a late close");
  }
  for (const p of team) assert.ok(r.hoursUsed[p.name] <= p.maxHours);
  const order = week.map((d) => d.day);
  for (const s of r.shifts) {
    const p = team.find((t) => t.name === s.name);
    const next = r.shifts.find((x) => x.name === s.name && order.indexOf(x.day) === order.indexOf(s.day) + 1);
    if (next) assert.ok(restHours(s.end, next.start) >= minRest(p.age), `${s.name} short rest ${s.day}->${next.day}`);
  }
  const perDay = new Set(r.shifts.map((s) => s.day + s.name));
  assert.equal(perDay.size, r.shifts.length, "nobody works two shifts in one day");
});

test("weekly rest enforces >=1 day off for adults and >=2 consecutive days off for under-18s", () => {
  const shortTemplates = [{ id: "open", role: "floor", start: "10:00", end: "15:00" }];
  const heavyWeek = week.map((d) => ({ ...d, company: 1000 })); // 1 open shift every day (7 total)
  const adultOnly = [{ name: "Alex", roles: ["floor"], maxHours: 45, age: 25, unavailable: [] }];
  const adultRota = buildRota({ week: heavyWeek, templates: shortTemplates, team: adultOnly, labourTargetPct: 24, avgHourlyRate: 13.5 });
  assert.equal(adultRota.shifts.length, 6);
  assert.equal(adultRota.unfilled.length, 1);

  const youngOnly = [{ name: "Sammy", roles: ["floor"], maxHours: 40, age: 17, unavailable: [] }];
  const youngRota = buildRota({ week: heavyWeek, templates: shortTemplates, team: youngOnly, labourTargetPct: 24, avgHourlyRate: 13.5 });
  const workedIdx = new Set(youngRota.shifts.map((s) => week.findIndex((d) => d.day === s.day)));
  let hasTwoConsecutiveOff = false;
  for (let i = 0; i < week.length - 1; i++) {
    if (!workedIdx.has(i) && !workedIdx.has(i + 1)) hasTwoConsecutiveOff = true;
  }
  assert.ok(hasTwoConsecutiveOff, "under-18 must have at least two consecutive days off");
  assert.ok(youngRota.shifts.length <= 5, "under-18 cannot work more than 5 days in a 7-day week");
});

test("kitchen order rounds up to packs and never guesses an uncounted item", () => {
  const rows = draftOrder(stock, 100, 0);
  const brisket = rows.find((r) => r.item.startsWith("Beef"));
  assert.equal(brisket.order, 2.5); // needs 6, has 4.5, pack 2.5
  const potatoes = rows.find((r) => r.item.startsWith("Roasting"));
  assert.equal(potatoes.status, "count");
  assert.equal(potatoes.order, null);
});

test("audit checks pass and fail on the right side of the limit", () => {
  const fridge = auditChecks.find((c) => c.area === "Fridges");
  assert.equal(checkResult(fridge, 5), "pass");
  assert.equal(checkResult(fridge, 9), "fail");
  assert.equal(checkResult(fridge, ""), "missing");
});

test("exceptions report holds back lines that rely on stale or missing data", () => {
  assert.equal(sourceStatus({ lastUpdated: "2027-03-01", value: 1 }, reportDate).status, "stale");
  const r = buildReport({ sources, reportDate, forecast: 18760, avgHourlyRate: pub.avgHourlyRate, labourTargetPct: pub.labourTargetPct });
  const byId = Object.fromEntries(r.lines.map((l) => [l.id, l]));
  assert.equal(byId.gp.rag, "held");
  assert.equal(byId.waste.rag, "held");
  assert.notEqual(byId.labourPct.rag, "held");
  assert.ok(!byId.gp.text.includes("68.2"), "a stale figure must not be shown");
});

test("a template ending at 05:00 leaves only ten hours until 15:00, either planning order", () => {
  const worker = { name: "Example", roles: ["floor"], maxHours: 40, age: 25, unavailable: ["Wed"] };
  for (const [mon, tue] of [[900, 800], [800, 900]]) {
    const run = (start) => buildRota({
      week: [{ day: "Mon", company: mon }, { day: "Tue", company: tue }, { day: "Wed", company: 0 }],
      templates: [{ id: "open", role: "floor", start, end: "05:00" }],
      team: [worker], labourTargetPct: 24, avgHourlyRate: 15,
    });
    assert.deepEqual(run("15:00").shifts.map(s => s.day), [mon > tue ? "Mon" : "Tue"]);
    assert.deepEqual(run("16:00").shifts.map(s => s.day), ["Mon", "Tue"]);
  }
});
