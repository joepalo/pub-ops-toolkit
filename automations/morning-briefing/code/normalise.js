// Turn emails from the sample inbox or from Gmail into one simple shape:
// { from, subject, received, body }. Gmail's simplified output uses
// capitalised field names, so both shapes are handled.
return $input.all().map((item) => {
  const e = item.json;
  const from = e.from?.text || e.from?.value?.[0]?.address || e.From || e.from || '';
  const subject = e.subject || e.Subject || '(no subject)';
  const received = e.received || e.date || (e.internalDate ? new Date(Number(e.internalDate)).toISOString() : new Date().toISOString());
  const body = (e.body || e.text || e.snippet || '').replace(/\s+/g, ' ').trim().slice(0, 1500);
  return { json: { from: String(from), subject: String(subject), received, body } };
});
