# Morning inbox briefing (n8n)

A scheduled automation that reads the pub inbox, catches what matters, and emails the manager one briefing before the day starts.

![Example briefing](example-briefing.png)

## The problem

A pub inbox mixes urgent things (an allergy on a large booking, a licensing deadline, a complaint) with supplier admin and marketing. Something important gets missed when the manager is on the floor.

## What I did in a real pub

I built a version of this that has run three mornings a week since September 2026: about two dozen briefings so far. It reads new email since the last run, flags anything overdue or due within seven days, picks out supplier stocktake proposals along with their late-cancellation charges, and emails me a summary. It never accepts, refuses or replies on my behalf. That version used my employer's systems, so this one is rebuilt from scratch on a made-up inbox and personal accounts.

## How it works

```
Schedule (Sun, Mon, Thu 08:00)  ─┐
                                 ├─> Inbox ─> Normalise ─> Rule checks ─> AI summary ─> Build briefing ─> Email me
Run now (test)                  ─┘
```

1. **Inbox:** a sample inbox of eight made-up emails, so it runs with no accounts connected. A Gmail node is included, switched off, to swap in later.
2. **Normalise:** puts every email into the same simple shape.
3. **Rule checks:** plain rules catch allergies, complaints, licensing, stocktakes, invoices, bookings, staff requests and marketing, and work out any date within the next seven days. This is the "never miss" layer, so it runs before the AI.
4. **AI summary (Claude):** writes a three-sentence summary and draft replies, using only the emails it's given. It's told never to invent facts or commit to anything.
5. **Build briefing:** groups everything into **Act today**, **This week** and **When you can**, and skips marketing. **If the AI step fails, the briefing still goes out, clearly marked as rules-only.**
6. **Email me:** sends the briefing to your own inbox (switched off until you connect Gmail).

## Set it up yourself

1. **Get n8n.** The easiest option is an n8n Cloud free trial: 14 days, no card needed. Or run it free on your own computer (`npx n8n`).
2. **Import:** create a new workflow, open the **⋯** menu, choose **Import from file**, and pick `morning-briefing.n8n.json`.
3. **Test it:** click **Execute workflow**. With nothing connected you'll get a rules-only briefing from the sample inbox. Open the **Build briefing** node to see it.
4. **Add the AI (optional):** create a **Header Auth** credential named `x-api-key` with your Anthropic API key as the value, and select it on the **AI summary** node. Each run costs a fraction of a penny.
5. **Use your real inbox:** connect Gmail on the **Gmail: new emails** node, enable it, and connect it in place of **Sample inbox**. Do the same on **Gmail: send briefing to me**, and change `sendTo` to your address.
6. **Turn it on:** activate the workflow. It runs at 08:00 on Sunday, Monday and Thursday, UK time.

## Tested

- Imported and run end to end in n8n 2.49.8.
- `tests/harness.test.mjs` runs the Code node scripts outside n8n, covering the rule order, the stocktake warning, skipped marketing, and both the AI and no-AI paths: `node --test tests/`.
- The Code node scripts are in `code/`, and `build_workflow.py` rebuilds the workflow file from them.

## What I'd measure

Minutes spent on the inbox each morning before and after, and the number of time-sensitive emails missed in a month.
