# Kitchen ordering and audit sheet

**[Live demo](https://joepalo.github.io/pub-ops-toolkit/tools/kitchen-order/)**

## The problem

The kitchen order sheet and the audit checklist were separate, and both lived on one device. Chefs and duty managers couldn't open the same draft order or see past orders from their own phones.

## What I did in a real pub

I set out what the team needed: one shared place for the draft order, past orders and audit preparation, usable from any device. I worked with an AI coding assistant to build it. Supplier orders still went through the supplier's own system, so the tool prepared the order rather than replacing that step.

After I shared it, a colleague told me they couldn't open the link. I took their screenshots, worked out the access problem, issued a replacement link and tested it until the kitchen page loaded and order history came back correctly. Separate tests checked that a draft could be saved and reopened, and that an out-of-date edit was rejected.

## What this version does

1. Turns forecast sales for the days a delivery has to cover into expected food covers.
2. Works out what's needed per item, with a 10% buffer, and rounds the order up to the supplier's pack sizes.
3. **Asks for a count instead of guessing** when an item's stock level hasn't been entered.
4. Copies the order as text, or saves the draft on the device.
5. Runs an opening kitchen check based on public Food Standards Agency guidance: fridges at 8°C or below, freezers at -18°C or below, hot holding at 63°C or above, plus labelling, allergens and cleaning.

## What I learned rolling it out

- **The first real user finds the problem you didn't test for.** The access issue only showed up when someone else tried it on their own phone.
- **Turn feedback into an acceptance check.** "It loads the kitchen page and returns order history" became the test before the fix counted as done.
- **Don't let a tool invent stock.** An empty count is a question for the kitchen, not a zero.

## What I'd measure next

Order preparation time, the number of manual corrections, and whether a colleague can save a draft on one device and reopen it on another during a later shift.

*This demo doesn't replace a site's own food safety management system.*
