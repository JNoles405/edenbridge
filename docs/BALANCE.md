# Balance notes

`npm run balance` plays four towns for 14 in-game days with a simple bot
(`src/sim/bot.ts`) and writes the numbers to `docs/balance-runs.md`.
`BALANCE_DAYS=30 npm run balance` plays longer runs. One pass takes about a minute.

The bot plays steadily but not cleverly. It follows the starter goals, then
food, homes, raw materials and the Town Hall. It lays roads on a grid every
4 tiles and saves for the next Town Hall before upgrading anything else. A
good player will beat it; a new player probably won't. So read its numbers as
a floor on the pace, not the pace itself.

## What the first runs showed (21 December 2026)

| Run | Town Hall reached (day) | Coins at day 14 |
| --- | --- | --- |
| seed 7, normal | 2: 0.4, 3: 3.1, 4: 4.4, 5: 6.0 | 36,063 |
| seed 42, normal | 2: 0.5, 3: 1.3, 4: 2.0, 5: 3.5, 6: 8.8 | 69,251 |
| seed 7, easy | 2: 0.3, 3: 1.8, 4: 2.7, 5: 6.1, 6: 10.0 | 23,671 |
| seed 7, hard | 2: 1.0, 3: 2.5, 4: 5.3, 5: 9.0 | 60,203 |

1. **Coins stop mattering by the mid-game.** Every run ends with 20,000 to
   70,000 coins it can't spend, while wood and stone hold it back. The coin
   sinks that exist (laws, the market, land) don't take enough. Possible fixes:
   make coins a bigger share of later Town Hall costs, or add something
   worthwhile to buy with them.
2. **The later Town Halls are walls of wood and stone.** Town Hall 6 asks for
   4,924 wood and 4,924 stone, against storage of about 5,500. A town has to
   build warehouses before it can even hold the cost. That step isn't
   explained anywhere in the game.
3. **Tools gate Town Hall 6.** It needs 8 tools, which take a mine and a
   smithy (both from Town Hall 5). A town with no rock near its roads can't
   build a mine. Seed 7 on normal never got past Town Hall 5 for that reason.
4. **Food at Town Hall 1 is fish or nothing.** Bread needs a bakery, which
   unlocks at Town Hall 2. Until then, a town whose riverbank is out of reach
   has no food at all. "Hours with no bread" in the runs (up to 41) is mostly
   this, plus later towns outgrowing their bakeries.
5. **Easy can be slower than normal.** On seed 7, easy took 6.1 days to reach
   Town Hall 5 against 6.0 on normal. Easy doubles the starting goods but
   changes nothing after the first day. Bandits and fires coming half as often
   barely matter to the bot.
6. **Hard is about right.** It's slower throughout (Town Hall 5 at day 9
   against 6), with more raids and strikes, but it doesn't collapse.

None of these numbers have been changed yet: which ones to tune is the owner's
call. Re-run the balance pass after any change to costs, rates or storage.
