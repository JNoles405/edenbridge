# Balance notes

`npm run balance` plays six towns for 10 in-game days with a simple bot
(`src/sim/bot.ts`), one process a town, and writes the numbers to
`docs/balance-runs.md`. It takes under a minute. `BALANCE_DAYS=30` plays longer.

The bot plays steadily but not cleverly: starter goals, food, homes, raw
materials, the Town Hall. It fills orders, studies, buys from the builders'
merchant and puts spare coins into museums, wonders and the like. It does not
plan harmony, hire heroes, go to war or run a second settlement. Read its
numbers as a floor on the pace, not the pace itself.

## 24 December 2026: coins with nowhere to go

Three weeks of play with the old numbers ended with **129,000 to 305,000 coins**
unspent in every town, while Town Halls waited up to a week for stone or tools.
Part of that was the bot hoarding, but the game also had no way to turn coins
into building goods. Three changes, each measured over the same six towns:

| | Town Hall levels on day 10, added up | Coins on day 10 |
| --- | --- | --- |
| Builders' merchant, and a bot that spends | 37 | 2,000 to 16,000 |
| Quarry 45 to 55 stone an hour | 41 | 1,800 to 15,000 |

- **Builders' merchant** (Trading Post): wood, stone, planks and, from Town
  Hall 5, tools, at three times their worth, 35% dearer with each lot until
  prices change (6 hours).
- **Quarry** 45 to 55: a quarryman made 11.7 coins' worth an hour against a
  woodcutter's 15. Now 14.3.
- **Second settlement** sends home twice as much. It paid for itself in 5 to 6
  days, far slower than anything else at that level.
- The steward now says when the next Town Hall costs more than the stores hold,
  and when the merchant could fill the gap.

No town went hungry for an hour or saw a strike in any run. A swing of a level
or two in one town is noise.

## Still to watch

- The dear crafts (jeweller, printer, university) take 30 to 68 hours to pay
  back in goods alone. They also feed taxes and studies, so they were left.
- The bot never tests war, heroes, plays or the settlement over days.
