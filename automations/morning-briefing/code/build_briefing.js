// Combine the rule checks with the AI summary into one email.
// If the AI step failed or wasn't set up, the briefing still goes out,
// clearly marked as rules-only.
const { emails, checkedAt } = $('Rule checks').first().json;
const ai = $input.first().json;
const aiText = ai?.content?.[0]?.text || null;
const aiNote = aiText
  ? ''
  : '<p style="color:#a86b00"><strong>AI summary unavailable</strong>: this briefing uses the rule checks only. Check the AI step\'s credentials.</p>';

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
const label = { 1: 'Act today', 2: 'This week', 3: 'When you can', 5: 'For info', 9: 'Ignored (marketing)' };

const groups = {};
for (const e of emails) (groups[e.priority] ||= []).push(e);

let list = '';
for (const p of Object.keys(groups).map(Number).sort((a, b) => a - b)) {
  if (p === 9) {
    list += `<p style="color:#5b6470">${groups[p].length} marketing email(s) skipped.</p>`;
    continue;
  }
  list += `<h3 style="margin:16px 0 6px">${label[p] || 'Other'}</h3><ul>`;
  for (const e of groups[p]) {
    list += `<li><strong>${esc(e.subject)}</strong> <span style="color:#5b6470">from ${esc(e.from)}</span>`;
    if (e.tags.length) list += `<br>${e.tags.map((t) => `[${esc(t)}]`).join(' ')}`;
    if (e.warnings.length) list += `<br><span style="color:#b42318">${e.warnings.map(esc).join(' · ')}</span>`;
    list += '</li>';
  }
  list += '</ul>';
}

const actToday = (groups[1] || []).length;
const dateText = new Date(checkedAt).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const subject = `Morning briefing, ${dateText}: ${actToday} to act on today`;

const html = `
<div style="font-family:system-ui,sans-serif;max-width:640px">
  <h2 style="margin:0">Morning briefing</h2>
  <p style="color:#5b6470;margin-top:4px">${esc(dateText)} · ${emails.length} emails checked</p>
  ${aiNote}
  ${aiText ? `<h3>Summary and suggested replies</h3><div style="white-space:pre-wrap">${esc(aiText)}</div>` : ''}
  <h3>Everything, by priority</h3>
  ${list}
  <p style="color:#5b6470;font-size:13px">Drafts only. Nothing has been accepted, refused or sent on your behalf.</p>
</div>`;

return [{ json: { subject, html, actToday, aiUsed: Boolean(aiText), emailCount: emails.length } }];
