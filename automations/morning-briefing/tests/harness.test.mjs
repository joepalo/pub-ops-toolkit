// Runs the Code node scripts outside n8n with small stand-ins for $input and $().
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const load = (f) => readFileSync(new URL(`../code/${f}`, import.meta.url), 'utf8');
const run = (src, ctx) => new Function('$input', '$', `return (() => {${src}})()`)(ctx.$input, ctx.$);
const items = (arr) => ({ all: () => arr, first: () => arr[0] });

function pipeline(aiResponse) {
  const inbox = run(load('sample_inbox.js'), {});
  const norm = run(load('normalise.js'), { $input: items(inbox) });
  const rules = run(load('rule_checks.js'), { $input: items(norm) });
  const out = run(load('build_briefing.js'), {
    $input: items([{ json: aiResponse }]),
    $: () => items(rules),
  });
  return { rules: rules[0].json, briefing: out[0].json };
}

test('allergy, licensing and complaint come first', () => {
  const { rules } = pipeline({ error: 'Credentials not found' });
  const top = rules.emails.filter((e) => e.priority === 1).map((e) => e.tags[0]);
  assert.deepEqual(new Set(top), new Set(['Allergy', 'Licensing / legal', 'Complaint']));
});

test('stocktake keeps the late-cancellation warning', () => {
  const { rules } = pipeline({});
  const st = rules.emails.find((e) => e.tags.includes('Stocktake'));
  assert.ok(st.warnings.includes('Late cancellation is charged in full'));
  assert.equal(st.soonest.inDays, 2); // the accept-or-refuse deadline, not the stocktake itself
});

test('marketing is skipped, not listed', () => {
  const { briefing } = pipeline({});
  assert.ok(!briefing.html.includes('glassware'));
  assert.match(briefing.html, /1 marketing email\(s\) skipped/);
});

test('without AI the briefing still sends and says so', () => {
  const { briefing } = pipeline({ error: 'Credentials not found' });
  assert.equal(briefing.aiUsed, false);
  assert.match(briefing.html, /AI summary unavailable/);
  assert.equal(briefing.actToday, 3);
});

test('with AI the summary is included and escaped', () => {
  const { briefing } = pipeline({ content: [{ type: 'text', text: 'Summary <b>here</b>. #1 Reply: Thanks!' }] });
  assert.equal(briefing.aiUsed, true);
  assert.match(briefing.html, /Summary &lt;b&gt;here&lt;\/b&gt;/);
});

test('rule_checks parses DD/MM/YYYY, YYYY-MM-DD, DD MMM YYYY and flags overdue deadlines first', () => {
  const now = new Date();
  const fmtIso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fmtSlash = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const fmtShort = (d) => `${d.getDate()} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()]} ${d.getFullYear()}`;
  const addDays = (n) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 12);

  const custom = [
    { from: 'accounts@brewery.example', subject: 'Payment due later', body: `Due on ${fmtShort(addDays(4))}.` },
    { from: 'accounts@cellar.example', subject: 'Overdue invoice', body: `Was due on ${fmtSlash(addDays(-3))}.` },
    { from: 'events@local.example', subject: 'Upcoming match screening', body: `Confirmed for ${fmtIso(addDays(2))}.` },
  ];
  const norm = run(load('normalise.js'), { $input: items(custom.map((j) => ({ json: j }))) });
  const rules = run(load('rule_checks.js'), { $input: items(norm) })[0].json;

  assert.equal(rules.emails[0].subject, 'Overdue invoice');
  assert.equal(rules.emails[0].overdue.inDays, -3);
  assert.ok(rules.emails[0].warnings.some((w) => /overdue/i.test(w)));
  assert.equal(rules.emails[1].soonest.inDays, 4);
  assert.equal(rules.emails[2].soonest.inDays, 2);
});

test('unsubscribe in a non-marketing email footer does not drop it as marketing', () => {
  const custom = [
    { from: 'notices@council.example', subject: 'Trade waste collection change', body: 'Bank holiday pickup moves to Tuesday. Click to unsubscribe from service alerts.' },
    { from: 'supplier@hopfield.example', subject: 'Payment due reminder', body: 'Invoice 123 due tomorrow. Unsubscribe from billing reminders.' },
  ];
  const norm = run(load('normalise.js'), { $input: items(custom.map((j) => ({ json: j }))) });
  const rules = run(load('rule_checks.js'), { $input: items(norm) })[0].json;
  for (const e of rules.emails) {
    assert.ok(!e.tags.includes('Marketing'), `${e.subject} should not be tagged Marketing`);
    assert.ok(e.priority < 9, `${e.subject} should not be dropped to priority 9`);
  }
});
