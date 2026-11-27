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
  { tag: 'Marketing', priority: 9, test: /unsubscribe|% off|this week only|newsletter/i },
];

const MONTHS = 'january|february|march|april|may|june|july|august|september|october|november|december';
const DATE_RE = new RegExp(`(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)?,?\\s*(\\d{1,2})\\s+(${MONTHS})\\s+(\\d{4})`, 'gi');

function findDates(text) {
  const out = [];
  for (const m of text.matchAll(DATE_RE)) {
    const d = new Date(`${m[1]} ${m[2]} ${m[3]} 12:00`);
    if (!isNaN(d)) out.push(d);
  }
  return out;
}

const today = new Date();
today.setHours(0, 0, 0, 0);
const daysFromToday = (d) => Math.floor((d - today) / 86400000);

const emails = $input.all().map(({ json: e }) => {
  const text = `${e.subject} ${e.body}`;
  const tags = RULES.filter((r) => r.test.test(text));
  const priority = tags.length ? Math.min(...tags.map((t) => t.priority)) : 5;
  const dates = findDates(text).map((d) => ({ date: d.toISOString().slice(0, 10), inDays: daysFromToday(d) }));
  const soonest = dates.filter((d) => d.inDays >= 0).sort((a, b) => a.inDays - b.inDays)[0] || null;
  const warnings = [];
  if (/less than 24 hours'? notice|full charge/i.test(text)) warnings.push('Late cancellation is charged in full');
  if (soonest && soonest.inDays <= 7 && priority < 9) warnings.push(`Date within 7 days (${soonest.inDays === 0 ? 'today' : `in ${soonest.inDays} day${soonest.inDays === 1 ? '' : 's'}`})`);
  return { ...e, tags: tags.map((t) => t.tag), priority, dates, soonest, warnings };
});

emails.sort((a, b) => a.priority - b.priority || (a.soonest?.inDays ?? 99) - (b.soonest?.inDays ?? 99));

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
