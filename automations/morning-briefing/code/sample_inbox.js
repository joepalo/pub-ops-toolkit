// A made-up inbox for The Fox & Lantern, so the workflow runs with no accounts
// connected. Dates are set relative to today, so the demo always looks current.
const day = 24 * 60 * 60 * 1000;
const now = Date.now();
const at = (offsetDays) => new Date(now + offsetDays * day);
const fmt = (d) => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

const emails = [
  {
    from: 'bookings@tallyright-stocktakes.example',
    subject: 'Proposed stocktake date for The Fox & Lantern',
    received: at(-1).toISOString(),
    body: `Hello, we propose your next stocktake on ${fmt(at(6))} at 07:30. Please accept or refuse by ${fmt(at(2))}. Please note cancellations with less than 24 hours' notice incur a full charge.`,
  },
  {
    from: 'sarah.hughes@example.com',
    subject: 'Table for 12 this weekend - one nut allergy',
    received: at(-0.5).toISOString(),
    body: `Hi, could we book a table for 12 at 19:00 on ${fmt(at(2))}? One of our group has a severe nut allergy. Is that OK with your kitchen?`,
  },
  {
    from: 'accounts@hopfield-brewery.example',
    subject: 'Invoice 4471 - payment due',
    received: at(-2).toISOString(),
    body: `Invoice 4471 for £1,284.60 is due for payment on ${fmt(at(3))}. Thank you for your custom.`,
  },
  {
    from: 'licensing@riverside-council.example',
    subject: 'Temporary Event Notice - New Year\'s Eve',
    received: at(-1.5).toISOString(),
    body: `We have received a draft Temporary Event Notice for your late opening on New Year's Eve. The completed notice must reach us no later than ${fmt(at(5))}.`,
  },
  {
    from: 'tom.p@example.com',
    subject: 'Disappointed with Sunday lunch',
    received: at(-1).toISOString(),
    body: 'We waited 50 minutes for our roasts on Sunday and the beef was cold. Not what we expect from you. Please get back to me.',
  },
  {
    from: 'priya.staff@example.com',
    subject: 'Holiday request',
    received: at(-0.3).toISOString(),
    body: `Could I please book ${fmt(at(14))} to ${fmt(at(17))} off? Thanks, Priya`,
  },
  {
    from: 'deliveries@hopfield-brewery.example',
    subject: 'Change to your delivery day',
    received: at(-0.8).toISOString(),
    body: `From next week your beer delivery moves from Tuesday to Wednesday. Your next delivery is ${fmt(at(5))}.`,
  },
  {
    from: 'offers@bar-supplies-deals.example',
    subject: '50% off glassware this week only!!!',
    received: at(-0.2).toISOString(),
    body: 'Huge savings on glassware. Unsubscribe at any time.',
  },
];

return emails.map((e) => ({ json: e }));
