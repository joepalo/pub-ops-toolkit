// Rota builder: turns a sales forecast into a staffed rota and checks it.
// The cover rules below are a simple, readable starting point for a 40-cover pub.
// A real site would tune them with the manager.

export function shiftHours(start, end) {
  const toMin = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  let mins = toMin(end) - toMin(start);
  if (mins <= 0) mins += 24 * 60; // shift runs past midnight
  return mins / 60;
}

export function endsAfter(end, limit) {
  // Treat early-morning end times (before 05:00) as after midnight.
  const [h, m] = end.split(":").map(Number);
  const [lh, lm] = limit.split(":").map(Number);
  const e = (h < 5 ? h + 24 : h) * 60 + m;
  return e > lh * 60 + lm;
}

// How many people each shift needs at a given sales level.
export function coverNeeded(sales) {
  return {
    open: sales > 2500 ? 2 : 1,
    mid: sales < 1800 ? 0 : sales > 3000 ? 2 : 1,
    close: sales > 4000 ? 3 : 2,
    kAM: sales > 3000 ? 2 : 1,
    kPM: sales > 2000 ? 2 : 1,
  };
}

// Break needed under UK working time rules: adults get 20 minutes when working
// more than 6 hours; under-18s get 30 minutes when working more than 4.5 hours.
export function breakNeeded(hours, age) {
  if (age < 18) return hours > 4.5 ? 30 : 0;
  return hours > 6 ? 20 : 0;
}

// Minimum rest between the end of one working day and the start of the next:
// 11 hours for adults, 12 hours for under-18s.
export function restHours(prevEnd, nextStart) {
  const toMin = (t) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  const end = toMin(prevEnd) < 5 * 60 ? toMin(prevEnd) + 24 * 60 : toMin(prevEnd);
  return (toMin(nextStart) + 24 * 60 - end) / 60;
}
export const minRest = (age) => (age < 18 ? 12 : 11);

const YOUNG_MAX_DAY = 8;
const YOUNG_MAX_WEEK = 40;
const YOUNG_LATEST_END = "22:00"; // house rule in this demo, kept deliberately cautious

// Weekly rest under UK working time rules: adults require at least 1 day off
// in the 7-day week; under-18s require at least 2 consecutive days off.
export function hasWeeklyRest(workedIndices, weekLength, age) {
  if (age < 18) {
    if (weekLength < 2) return true;
    for (let i = 0; i < weekLength - 1; i++) {
      if (!workedIndices.has(i) && !workedIndices.has(i + 1)) return true;
    }
    return false;
  }
  return workedIndices.size <= Math.max(0, weekLength - 1);
}

export function buildRota({ week, templates, team, forecastKey = "company", labourTargetPct, avgHourlyRate }) {
  const dayIndex = Object.fromEntries(week.map((d, i) => [d.day, i]));
  const hoursUsed = Object.fromEntries(team.map((p) => [p.name, 0]));
  const daysWorked = Object.fromEntries(team.map((p) => [p.name, new Set()]));
  const shifts = [];
  const unfilled = [];
  const daily = [];

  // Staff the busiest days first so they get first pick of the team's hours.
  const byBusiest = [...week].sort((a, b) => b[forecastKey] - a[forecastKey]);
  for (const d of byBusiest) {
    const sales = d[forecastKey];
    const need = coverNeeded(sales);
    const workingToday = new Set();
    const todayHours = Object.fromEntries(team.map((p) => [p.name, 0]));

    for (const t of templates) {
      const hrs = shiftHours(t.start, t.end);
      for (let slot = 0; slot < need[t.id]; slot++) {
        const candidates = team
          .filter((p) => p.roles.includes(t.role))
          .filter((p) => !p.unavailable.includes(d.day))
          .filter((p) => !workingToday.has(p.name))
          .filter((p) => hoursUsed[p.name] + hrs <= p.maxHours)
          .filter((p) => {
            const i = dayIndex[d.day];
            const prev = shifts.find((x) => x.name === p.name && dayIndex[x.day] === i - 1);
            const next = shifts.find((x) => x.name === p.name && dayIndex[x.day] === i + 1);
            if (prev && restHours(prev.end, t.start) < minRest(p.age)) return false;
            if (next && restHours(t.end, next.start) < minRest(p.age)) return false;
            return true;
          })
          .filter((p) => {
            if (p.age >= 18) return true;
            return (
              hrs <= YOUNG_MAX_DAY &&
              hoursUsed[p.name] + hrs <= YOUNG_MAX_WEEK &&
              !endsAfter(t.end, YOUNG_LATEST_END)
            );
          })
          .filter((p) => {
            const nextDays = new Set(daysWorked[p.name]);
            nextDays.add(dayIndex[d.day]);
            return hasWeeklyRest(nextDays, week.length, p.age);
          })
          // Spread hours fairly: fewest hours so far goes first.
          .sort((a, b) => hoursUsed[a.name] - hoursUsed[b.name]);

        const pick = candidates[0];
        if (!pick) {
          unfilled.push({ day: d.day, shift: t.id, role: t.role, start: t.start, end: t.end });
          continue;
        }
        workingToday.add(pick.name);
        daysWorked[pick.name].add(dayIndex[d.day]);
        hoursUsed[pick.name] += hrs;
        todayHours[pick.name] += hrs;
        shifts.push({
          day: d.day,
          shift: t.id,
          role: t.role,
          start: t.start,
          end: t.end,
          hours: hrs,
          name: pick.name,
          breakMins: breakNeeded(hrs, pick.age),
        });
      }
    }

    const planned = shifts.filter((s) => s.day === d.day).reduce((a, s) => a + s.hours, 0);
    const allowance = (sales * labourTargetPct) / 100 / avgHourlyRate;
    daily.push({ day: d.day, sales, planned, allowance, variance: planned - allowance });
  }

  const order = week.map((d) => d.day);
  daily.sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day));
  shifts.sort((a, b) => order.indexOf(a.day) - order.indexOf(b.day));
  return { shifts, unfilled, daily, hoursUsed };
}
