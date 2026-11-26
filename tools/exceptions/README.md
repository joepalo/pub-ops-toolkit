# Weekly exceptions report

**[Live demo](https://joepalo.github.io/pub-ops-toolkit/tools/exceptions/)**

## The problem

Every Monday there's an area call. Getting ready for it means pulling figures from several reports, and it's easy to quote a number from a report that hasn't refreshed, or from the wrong site or period.

## What I did in a real pub

I set up a reusable Monday exceptions routine as part of the weekly review. It defines which site and period every figure must come from, which inputs are entered by hand, and how missing data is shown.

The first real test was a failure, and a useful one. A report showed a refresh time but couldn't confirm it covered the right site and period. The routine reported no figure rather than a doubtful one. That's the behaviour I wanted: on a call with your area manager, "I can't confirm that yet" beats a wrong number.

## What this version does

1. Checks every source before reporting. Anything older than two days is **stale**, and anything absent is **missing**.
2. Rates sales against forecast, labour percentage, GP, waste and training red, amber or green.
3. **Holds back any line that depends on a source that isn't current**, and says which source and why. An old figure is never shown as if it were current.
4. Lets you change a source's date to watch the report respond.
5. Prints for the call.

## What I learned rolling it out

- **Data freshness is part of the answer.** A figure without its date and source isn't ready to use.
- **A held-back line is useful information.** It tells the area manager exactly what's being chased.

## What I'd measure next

Time spent preparing for the call, and how often a figure quoted on the call later needs correcting.
