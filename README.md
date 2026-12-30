# Pub Ops Toolkit

Practical tools for running a pub, built by a pub general manager who has used AI to build his own tools since 2022.

**[Open the live demos →](https://joepalo.github.io/pub-ops-toolkit/)**

| Tool | The decision it supports | Demo | Notes |
| --- | --- | --- | --- |
| Sales forecast check | Which forecast to trust and which event days to challenge before building the rota | [Open](tools/forecast-rota/) | [Story](tools/forecast-rota/README.md) |
| Kitchen ordering and audit sheet | What to order for the next delivery, and whether the kitchen is safe to open | [Open](tools/kitchen-order/) | [Story](tools/kitchen-order/README.md) |
| A4 shift brief | Printable one-page brief for the bar at the start of a shift | [Open](tools/shift-brief/) | [Story](tools/shift-brief/README.md) |
| Weekly exceptions report | Weekly red, amber and green summary with freshness checks | [Open](tools/exceptions/) | [Story](tools/exceptions/README.md) |

## Other tools in the suite

- **Full weekly rota planning:** [Workforce Planner](https://rota.cellardoorhospitality.co.uk/) builds weekly rotas against sales forecasts, wage targets and minimum cover (with a 1-min tour).
- **Tronc calculator, GP calculator, P&L planner & offline Rota Legal Checker:** [Pub Audit tools](https://audit.cellardoorhospitality.co.uk/#/tools) run offline on your phone with printable PDF outputs.

## Automations

Scheduled workflows that run on their own, built in n8n. Start with the [morning inbox briefing](automations/morning-briefing/), and see [automations/](automations/) for the full list.

## Why these exist

I've worked in hospitality since I was 15. I've been a general manager for most of that time, built my own venue from an empty shop, and spent nine months training venue teams on hospitality systems for a tech company. For the last four years I've used AI to build the tools I needed at work.

The first versions of these tools ran in real pubs with real teams. The versions here are rebuilt from scratch for a made-up 40-cover pub, **The Fox & Lantern**, so they contain no employer data, names, reports or policies.

## What they have in common

- **They support a manager's decision rather than make it.** The forecast check recommends; the manager chooses.
- **They don't guess.** An uncounted stock item asks for a count. A stale report is held back instead of shown.
- **They respect the rules that matter on a shift:** availability, maximum hours, UK break rules, under-18 limits and food safety temperatures.
- **They're built for the person using them:** plain language, one screen or one printed page, and they work on a phone.

## Run it yourself

No install is needed for the browser demos. Open `index.html` through any local web server, for example:

```bash
npx serve .
```

To run the logic tests (Node 18 or newer):

```bash
npm test
```

## How it's built

The browser demos use plain HTML, CSS and JavaScript modules with no frameworks. Their decision logic lives in `assets/lib/` and is covered by tests in `tests/`. Their fictional data is in `assets/data.js`.

I designed the tools, set the requirements and acceptance checks, and tested them against how pubs actually run. AI coding assistants helped write the code.

## Licence

MIT. All data is fictional.
