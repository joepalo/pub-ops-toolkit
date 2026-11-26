# Forecast check and rota builder

**[Live demo](https://joepalo.github.io/pub-ops-toolkit/tools/forecast-rota/)**

## The problem

The rota depends on the sales forecast. If the forecast is wrong, you're either short-staffed on a busy night or paying for hours you didn't need. Most pubs are handed a company forecast and simply follow it.

## What I did in a real pub

I built an independent forecast from comparable weekdays and saved it alongside the company forecast before the week started. Then I scored both against the same week of actual sales.

The company forecast was more accurate overall, so I kept it. The comparison was still useful, though: on days with events, like a quiz or a football match, the two forecasts disagreed, and those were exactly the days worth questioning. I then set the rota rules (prep, breaks, service peaks and closing cover), built the rotas, reopened the saved drafts and checked over 200 shift assignments.

## What this version does

1. Scores two frozen forecasts against actual sales using weighted error (WAPE) and the average daily miss.
2. Flags any day where the forecasts are more than 10% apart.
3. Offers a **manager's call**: keep the more accurate forecast, but use the other one on flagged event days.
4. Builds a rota from shift templates. It staffs the busiest days first, spreads hours fairly, and respects availability and maximum hours.
5. Applies UK break rules (20 minutes for adults over 6 hours, 30 minutes for under-18s over 4.5 hours) and keeps under-18s on shorter shifts that finish by 22:00. It also checks there are at least 11 hours of rest between shifts (12 for under-18s).
6. Compares planned hours with the labour allowance for each day and flags any gap.

## What I learned rolling it out

- **Keep the better forecast, even if it isn't yours.** Being able to show that the existing forecast won made the team trust the challenge days more.
- **Minimum cover beats the allowance on quiet days.** Some days will always be over. The tool shows this instead of hiding it, so it's a decision rather than a surprise.
- **Check the saved result, not the plan.** Reopening saved drafts caught differences that a plan on its own would never show.

## What I'd measure next

Rota-building time per week, planned hours against hours actually worked, and the number of last-minute changes, across at least four weeks.
