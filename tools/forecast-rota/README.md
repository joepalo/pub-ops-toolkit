# Sales forecast check

**[Live demo](https://joepalo.github.io/pub-ops-toolkit/tools/forecast-rota/)**

## The problem

The rota depends on the sales forecast. If the forecast is wrong, you're either short-staffed on a busy night or paying for hours you didn't need. Most pubs are handed a company forecast and simply follow it.

## What I did in a real pub

I built an independent forecast from comparable weekdays and saved it alongside the company forecast before the week started. Then I scored both against the same week of actual sales.

The company forecast was more accurate overall, so I kept it. The comparison was still useful, though: on days with events, like a quiz or a football match, the two forecasts disagreed, and those were exactly the days worth questioning.

## What this version does

1. Scores two frozen forecasts against actual sales using weighted error (WAPE) and the average daily miss.
2. Flags any day where the forecasts are more than 10% apart.
3. Hands off to **Workforce Planner** for building weekly rotas against sales forecasts, wage targets and minimum cover, or **Pub Audit's Rota Legal & Cost Checker** for quick offline single-week Working Time checks.

## What I'd measure next

Forecast error before event overrides versus after, alongside planned hours against hours actually worked, across at least four weeks.
