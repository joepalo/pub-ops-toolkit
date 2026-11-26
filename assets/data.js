// Fictional data for The Fox & Lantern, a made-up 40-cover community pub.
// Every name, figure and booking in this file is invented for demonstration.

export const pub = {
  name: "The Fox & Lantern",
  covers: 40,
  tradingDayStartsAt: "05:00",
  labourTargetPct: 24, // labour allowance as % of forecast sales
  avgHourlyRate: 12.6,
};

// One trading week. Two forecasts are frozen before the week starts,
// then compared with what actually happened.
export const week = [
  { day: "Mon", date: "2027-03-01", event: "",              company: 1430, baseline: 1340, actual: 1412 },
  { day: "Tue", date: "2027-03-02", event: "",              company: 1500, baseline: 1620, actual: 1478 },
  { day: "Wed", date: "2027-03-03", event: "Quiz night",    company: 2100, baseline: 2350, actual: 2290 },
  { day: "Thu", date: "2027-03-04", event: "",              company: 2000, baseline: 1840, actual: 2015 },
  { day: "Fri", date: "2027-03-05", event: "",              company: 3850, baseline: 3600, actual: 3820 },
  { day: "Sat", date: "2027-03-06", event: "Football 17:30", company: 4300, baseline: 5100, actual: 4980 },
  { day: "Sun", date: "2027-03-07", event: "Sunday roast",  company: 3580, baseline: 3300, actual: 3540 },
];

// Shift templates. "need" is filled in from the forecast by the rota builder.
export const shiftTemplates = [
  { id: "open",  role: "floor",   start: "10:30", end: "17:00" },
  { id: "mid",   role: "floor",   start: "16:00", end: "22:00" },
  { id: "close", role: "floor",   start: "18:00", end: "00:30" },
  { id: "kAM",   role: "kitchen", start: "10:00", end: "16:00" },
  { id: "kPM",   role: "kitchen", start: "16:00", end: "21:30" },
];

export const team = [
  { name: "Sam",    roles: ["floor"],            maxHours: 40, age: 34, unavailable: [] },
  { name: "Priya",  roles: ["floor"],            maxHours: 32, age: 27, unavailable: ["Mon"] },
  { name: "Tom",    roles: ["floor"],            maxHours: 24, age: 17, unavailable: ["Tue", "Wed"] },
  { name: "Grace",  roles: ["floor"],            maxHours: 30, age: 22, unavailable: ["Sun"] },
  { name: "Owen",   roles: ["floor"],            maxHours: 20, age: 19, unavailable: ["Thu"] },
  { name: "Leah",   roles: ["floor", "kitchen"], maxHours: 36, age: 29, unavailable: [] },
  { name: "Marco",  roles: ["kitchen"],          maxHours: 45, age: 41, unavailable: ["Mon"] },
  { name: "Dev",    roles: ["kitchen"],          maxHours: 38, age: 24, unavailable: ["Fri"] },
  { name: "Ella",   roles: ["floor"],            maxHours: 40, age: 31, unavailable: ["Tue"] },
  { name: "Ben",    roles: ["floor"],            maxHours: 30, age: 21, unavailable: ["Mon", "Thu"] },
  { name: "Kofi",   roles: ["kitchen"],          maxHours: 32, age: 26, unavailable: ["Wed"] },
  { name: "Jas",    roles: ["kitchen"],          maxHours: 40, age: 36, unavailable: ["Tue"] },
];

// Kitchen stock. onHand: null means "not counted yet".
export const stock = [
  { item: "Beef brisket (kg)",        usePer100Covers: 6.0,  onHand: 4.5,  pack: 2.5, unit: "kg" },
  { item: "Chicken thighs (kg)",      usePer100Covers: 5.0,  onHand: 9.0,  pack: 5,   unit: "kg" },
  { item: "Burger patties (each)",    usePer100Covers: 28,   onHand: 40,   pack: 24,  unit: "each" },
  { item: "Brioche buns (each)",      usePer100Covers: 28,   onHand: 18,   pack: 12,  unit: "each" },
  { item: "Chips (kg)",               usePer100Covers: 14,   onHand: 20,   pack: 10,  unit: "kg" },
  { item: "Roasting potatoes (kg)",   usePer100Covers: 8,    onHand: null, pack: 12.5, unit: "kg" },
  { item: "Yorkshire puddings (each)",usePer100Covers: 30,   onHand: 60,   pack: 60,  unit: "each" },
  { item: "Mixed leaf (kg)",          usePer100Covers: 1.2,  onHand: 0.5,  pack: 1,   unit: "kg" },
  { item: "Vegan sausages (each)",    usePer100Covers: 6,    onHand: null, pack: 20,  unit: "each" },
];

export const avgSpendPerCover = 21.5;

// Bookings for the shift brief demo.
export const bookings = [
  { time: "18:00", name: "Hughes", covers: 6, note: "Birthday, cake brought in" },
  { time: "18:30", name: "Patel", covers: 4, note: "One nut allergy, flag to kitchen" },
  { time: "19:15", name: "Football club", covers: 12, note: "Pre-order sent, two vegetarian" },
];

// Report sources for the weekly exceptions report.
// lastUpdated is compared with the report date to catch stale data.
export const reportDate = "2027-03-08";
export const sources = [
  { id: "sales",  name: "Till sales export",       lastUpdated: "2027-03-08", value: 19535, unit: "£" },
  { id: "labour", name: "Worked hours export",     lastUpdated: "2027-03-08", value: 372,   unit: "hours" },
  { id: "gp",     name: "Stock and GP report",     lastUpdated: "2027-03-01", value: 68.2,  unit: "%" },
  { id: "waste",  name: "Waste log",               lastUpdated: null,         value: null,  unit: "£" },
  { id: "train",  name: "Training matrix",         lastUpdated: "2027-03-07", value: 3,     unit: "expired" },
];
