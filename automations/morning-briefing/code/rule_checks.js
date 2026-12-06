// Rule checks: the "never miss" layer. Plain rules run before the AI, so
// deadlines, allergies and complaints are caught even if the AI step fails.
const RULES = [
  { tag: 'Allergy', priority: 1, test: /allerg|anaphyla|coeliac|gluten[- ]free/i },
  { tag: 'Complaint', priority: 1, test: /disappoint|complain|unacceptable|cold food|was cold|refund|get back to me/i },
  { tag: 'Licensing / legal', priority: 1, test: /licen[cs]|temporary event notice|\bTEN\b|environmental health|inspection|hygiene rating/i },
  { tag: 'Stocktake', priority: 2, test: /stock ?take/i },
  { tag: 'Payment due', priority: 2, test: /invoice|payment due|overdue|remittance/i },
  { tag: 'Booking', priority: 2, test: /book(ing)? a table|table for \d+|reservation/i },
  { tag: 'Staff', priority: 3, test: /holiday request|book .* off|sickness|shift swap|rota/i },
  { tag: 'Supplier change', priority: 3, test: /delivery (day|moves|change)|change to your delivery/i },
];

const PROMO_RE = /% off|this week only|newsletter|huge savings|flash sale|limited[- ]time offer|special offer/i;
const PROMO_SENDER_RE = /^(?:offers|promo|promotions|marketing|newsletter|deals|sales)[@.+_-]/i;
const UNSUBSCRIBE_RE = /\bunsubscribe\b/i;

function isMarketing(e, text, matchedRules) {
  if (matchedRules.length > 0) return false;
  if (PROMO_RE.test(text)) return true;
  return UNSUBSCRIBE_RE.test(text) && (PROMO_SENDER_RE.test(e.from || '') || /\b(?:view in browser|mailing list|marketing preferences)\b/i.test(text));
}

const MONTH_MAP = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
};
const MONTH_NAMES = 'january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec';
const WORD_DATE_RE = new RegExp(`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)?,?\\s*(\\d{1,2})(?:st|nd|rd|th)?\\s+(${MONTH_NAMES})\\.?\\s+(\\d{4})\\b`, 'gi');
const SLASH_DATE_RE = /\b(\d{1,2})\/(\d{1,2})\/(\d{4})\b/g;
const ISO_DATE_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;

function makeLocalNoon(y, m, day) {
  if (m < 0 || m > 11 || day < 1 || day > 31) return null;
  const d = new Date(y, m, day, 12, 0, 0, 0);
  if (d.getFullYear() !== y || d.getMonth() !== m || d.getDate() !== day) return null;
  return d;
}

const isoLocal = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function findDates(text) {
  const byIso = new Map();
  const add = (d) => {
    if (d) byIso.set(isoLocal(d), d);
  };
  for (const m of text.matchAll(WORD_DATE_RE)) {
    const mon = MONTH_MAP[m[2].slice(0, 3).toLowerCase()];
    add(makeLocalNoon(Number(m[3]), mon, Number(m[1])));
  }
  for (const m of text.matchAll(SLASH_DATE_RE)) {
    add(makeLocalNoon(Number(m[3]), Number(m[2]) - 1, Number(m[1])));
  }
  for (const m of text.matchAll(ISO_DATE_RE)) {
    add(makeLocalNoon(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  }
  return [...byIso.values()];
}

const today = new Date();
today.setHours(0, 0, 0, 0);
const daysFromToday = (d) => Math.floor((d - today) / 86400000);

const emails = $input.all().map(({ json: e }) => {
  const text = `${e.subject} ${e.body}`;
  const matched = RULES.filter((r) => r.test.test(text));
  const marketing = isMarketing(e, text, matched);
  const tags = marketing ? [{ tag: 'Marketing', priority: 9 }] : matched;
  const priority = tags.length ? Math.min(...tags.map((t) => t.priority)) : 5;
  const dates = findDates(text).map((d) => ({ date: isoLocal(d), inDays: daysFromToday(d) }));
  const soonest = dates.filter((d) => d.inDays >= 0).sort((a, b) => a.inDays - b.inDays)[0] || null;
  const overdue = dates.filter((d) => d.inDays < 0).sort((a, b) => a.inDays - b.inDays)[0] || null;
  const warnings = [];
  if (/less than 24 hours'? notice|full charge/i.test(text)) warnings.push('Late cancellation is charged in full');
  if (overdue && priority < 9) warnings.push(`Overdue date (${Math.abs(overdue.inDays)} day${Math.abs(overdue.inDays) === 1 ? '' : 's'} overdue)`);
  if (soonest && soonest.inDays <= 7 && priority < 9) warnings.push(`Date within 7 days (${soonest.inDays === 0 ? 'today' : `in ${soonest.inDays} day${soonest.inDays === 1 ? '' : 's'}`})`);
  return { ...e, tags: tags.map((t) => t.tag), priority, dates, soonest, overdue, warnings };
});

const urgency = (e) => (e.overdue ? e.overdue.inDays : (e.soonest?.inDays ?? 99));
emails.sort((a, b) => a.priority - b.priority || urgency(a) - urgency(b));

// Prepare the AI request. The AI writes the summary and suggested replies;
// it is told to stick to the emails and never invent facts.
const forAi = emails
  .filter((e) => e.priority < 9)
  .map((e, i) => `#${i + 1} From: ${e.from}\nSubject: ${e.subject}\nTags: ${e.tags.join(', ') || 'none'}\n${e.body}`)
  .join('\n\n');

const aiRequest = {
  model: 'claude-haiku-5-5',
  max_tokens: 900,
  system:
    'You help a pub general manager start the day. Using ONLY the emails given, write: ' +
    '1) a three-sentence summary of what needs attention today, ' +
    '2) one short suggested reply for each email that needs a reply, labelled with its # number. ' +
    'Never invent dates, prices or promises. Never accept, refuse or cancel anything on the manager\'s behalf; draft only. Plain UK English.',
  messages: [{ role: 'user', content: forAi || 'No emails today.' }],
};

return [{ json: { emails, aiRequest, checkedAt: new Date().toISOString() } }];
