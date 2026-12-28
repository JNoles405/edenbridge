# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 7.5, 6: 8.8, 7: 9, 8: 9.4, 9: 9.9 | 183 | 10860 | 1777 | 0 | 21 | 0 | ready 127, wood 61, stone 23, planks 14, coins 10, store too small 3, tools 2 | flood 2, raid 5, fire 3 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 2.2, 5: 2.5, 6: 3.3, 7: 5, 8: 5.8, 9: 7.3, 10: 8.8 | 307 | 22728 | 4103 | 0 | 38 | 0 | wood 88, store too small 55, coins 24, ready 23, stone 21, planks 18, tools 11 | raid 8, flood 1, fire 7 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 4.5, 5: 7.2, 6: 8.2, 7: 8.5, 8: 8.7 | 196 | 1866 | 1603 | 0 | 28 | 0 | ready 151, wood 52, stone 13, tools 13, planks 5, coins 5, store too small 1 | flood 2, fire 3, raid 2 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 5.3, 5: 7.5, 6: 8.5, 7: 8.6, 8: 8.9, 9: 9.6 | 160 | 5252 | 1121 | 0 | 22 | 0 | ready 143, wood 33, stone 26, store too small 18, coins 7, tools 7, planks 6 | raid 7, flood 2, fire 8 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2.2, 5: 3.5, 6: 4.8, 7: 6.8, 8: 7.9, 9: 8.6, 10: 9.1 | 370 | 5789 | 4984 | 0 | 38 | 0 | wood 81, ready 58, stone 36, store too small 25, planks 19, coins 12, tools 9 | raid 9, fire 6, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2, 5: 2.2, 6: 4.9, 7: 5, 8: 5.4, 9: 6.8, 10: 8 | 308 | 5973 | 3324 | 0 | 37 | 0 | store too small 81, wood 54, ready 49, planks 20, tools 16, stone 13, coins 7 | flood 5, raid 10, fire 1 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 9112 | 1233 | 1357 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 29034 | 1788 | 1836 | 115 | 207 | 87 | 0 | 19 |
| 3 | 4 | 41 | 2 | 29661 | 3114 | 2676 | 75 | 219 | 94 | 0 | 23 |
| 4 | 4 | 49 | 3 | 30876 | 3175 | 2704 | 30 | 362 | 91 | 0 | 25 |
| 5 | 4 | 57 | 7 | 36823 | 2847 | 3081 | 66 | 539 | 98 | 0 | 30 |
| 6 | 4 | 57 | 7 | 47975 | 3099 | 3151 | 99 | 567 | 100 | 0 | 32 |
| 7 | 4 | 57 | 0 | 63961 | 3543 | 4446 | 210 | 614 | 100 | 0 | 35 |
| 8 | 5 | 85 | 5 | 54369 | 4928 | 5246 | 189 | 800 | 100 | 0 | 35 |
| 9 | 6 | 143 | 6 | 40314 | 3799 | 2064 | 256 | 1410 | 100 | 0 | 37 |
| 10 | 9 | 183 | 18 | 10860 | 3872 | 5151 | 880 | 1777 | 100 | 0 | 38 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 19691 | 1638 | 1394 | 182 | 238 | 90 | 0 | 23 |
| 3 | 5 | 62 | 5 | 7446 | 4491 | 2721 | 106 | 377 | 100 | 0 | 29 |
| 4 | 6 | 85 | 4 | 9858 | 6337 | 5301 | 545 | 558 | 100 | 0 | 31 |
| 5 | 7 | 138 | 6 | 12607 | 2653 | 3823 | 1470 | 896 | 100 | 0 | 35 |
| 6 | 8 | 181 | 7 | 2216 | 2261 | 5067 | 3082 | 1152 | 100 | 0 | 36 |
| 7 | 8 | 207 | 0 | 21453 | 9940 | 11074 | 3061 | 1516 | 100 | 0 | 37 |
| 8 | 9 | 242 | 7 | 28054 | 10382 | 8443 | 4788 | 2788 | 100 | 0 | 41 |
| 9 | 10 | 282 | 10 | 5932 | 5013 | 8547 | 7894 | 3432 | 100 | 0 | 41 |
| 10 | 10 | 307 | 6 | 22728 | 5552 | 1 | 7529 | 4103 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 7808 | 1294 | 1182 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 21567 | 2138 | 1583 | 175 | 218 | 93 | 0 | 19 |
| 3 | 3 | 45 | 4 | 58740 | 1649 | 2378 | 65 | 276 | 96 | 0 | 24 |
| 4 | 3 | 45 | 0 | 64411 | 1676 | 1974 | 401 | 314 | 98 | 0 | 27 |
| 5 | 4 | 61 | 8 | 57617 | 3130 | 3231 | 122 | 536 | 100 | 0 | 33 |
| 6 | 4 | 61 | 8 | 105398 | 4158 | 5384 | 37 | 551 | 100 | 0 | 33 |
| 7 | 4 | 61 | 7 | 154604 | 3362 | 6799 | 52 | 576 | 100 | 0 | 35 |
| 8 | 5 | 103 | 1 | 141360 | 4091 | 8284 | 475 | 850 | 100 | 0 | 35 |
| 9 | 8 | 164 | 13 | 22115 | 3853 | 13190 | 159 | 1332 | 100 | 0 | 39 |
| 10 | 8 | 196 | 5 | 1866 | 808 | 8417 | 4003 | 1603 | 100 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 28 | 4 | 12266 | 1500 | 800 | 0 | 152 | 62 | 0 | 13 |
| 2 | 2 | 36 | 7 | 27162 | 2100 | 2100 | 383 | 197 | 71 | 0 | 17 |
| 3 | 3 | 45 | 7 | 44552 | 1621 | 1366 | 0 | 231 | 84 | 0 | 22 |
| 4 | 3 | 45 | 5 | 63679 | 1611 | 1673 | 204 | 231 | 88 | 0 | 23 |
| 5 | 3 | 57 | 7 | 70772 | 1755 | 1670 | 33 | 358 | 93 | 0 | 31 |
| 6 | 4 | 59 | 4 | 50897 | 3237 | 2450 | 63 | 438 | 95 | 0 | 33 |
| 7 | 4 | 59 | 4 | 52359 | 3247 | 2930 | 39 | 438 | 100 | 0 | 34 |
| 8 | 5 | 94 | 0 | 36541 | 4298 | 5080 | 265 | 639 | 100 | 0 | 35 |
| 9 | 8 | 149 | 12 | 8513 | 3215 | 5056 | 131 | 1025 | 100 | 0 | 35 |
| 10 | 9 | 160 | 5 | 5252 | 8709 | 7418 | 2194 | 1121 | 100 | 0 | 36 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 7190 | 907 | 1409 | 260 | 193 | 71 | 0 | 18 |
| 2 | 3 | 39 | 2 | 34618 | 2870 | 1553 | 145 | 200 | 86 | 0 | 20 |
| 3 | 4 | 57 | 11 | 17534 | 2952 | 2717 | 42 | 484 | 91 | 0 | 26 |
| 4 | 5 | 89 | 2 | 18257 | 3975 | 4449 | 50 | 733 | 98 | 0 | 30 |
| 5 | 6 | 141 | 7 | 15185 | 6375 | 5680 | 94 | 1300 | 100 | 0 | 38 |
| 6 | 6 | 190 | 6 | 32001 | 6403 | 7199 | 1232 | 1814 | 100 | 0 | 41 |
| 7 | 7 | 250 | 0 | 9964 | 5397 | 5432 | 1852 | 2876 | 100 | 0 | 46 |
| 8 | 8 | 293 | 0 | 2389 | 6920 | 5352 | 1714 | 3647 | 100 | 0 | 49 |
| 9 | 9 | 333 | 9 | 20550 | 13496 | 14531 | 3427 | 4416 | 100 | 0 | 49 |
| 10 | 10 | 370 | 2 | 5789 | 21093 | 18749 | 8549 | 4984 | 100 | 0 | 50 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9805 | 936 | 1182 | 67 | 192 | 69 | 0 | 18 |
| 2 | 4 | 47 | 3 | 9834 | 2828 | 2332 | 122 | 275 | 94 | 0 | 24 |
| 3 | 5 | 102 | 2 | 7164 | 4195 | 3583 | 89 | 699 | 99 | 0 | 32 |
| 4 | 5 | 147 | 6 | 39712 | 4050 | 6013 | 91 | 991 | 99 | 0 | 36 |
| 5 | 6 | 188 | 3 | 2331 | 2185 | 1631 | 182 | 1605 | 100 | 0 | 42 |
| 6 | 8 | 192 | 2 | 15366 | 12934 | 11431 | 1720 | 1864 | 100 | 0 | 42 |
| 7 | 9 | 220 | 8 | 14799 | 6885 | 10622 | 3696 | 2065 | 100 | 0 | 42 |
| 8 | 10 | 236 | 11 | 6509 | 3391 | 7807 | 6952 | 2193 | 100 | 0 | 42 |
| 9 | 10 | 269 | 6 | 3359 | 21863 | 22151 | 11908 | 2559 | 100 | 0 | 45 |
| 10 | 10 | 308 | 14 | 5973 | 18774 | 23870 | 18093 | 3324 | 100 | 0 | 45 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 18, finds 580, find coins 24648, baskets 4, carts 47, cart worth 9560, letters 24, mine trips 10, mine coins 2147, cases 30, court coins 3240, games days 27, games won 24, games coins 31360, hall pieces 18, hall guests 105, hall coins 32940, favours 361, favour coins 83599, wagers 53, harvests by hand 155, harvest grain 3722, lantern evenings 28, lantern coins 33491, friends 6, bounty coins 21840, bounties lost 12, bounties won 18, wagers won 28, wagers lost 25, practices 25, parties 35, letter endings 6, letter coins 1740, rescued 12, jobs 17, glasses 8, dug out 23, animal homes 2, river journeys 5, crates 114, crate planks 7405, crate stone 17682, asks wedding 4, chapel coins -445, dice lost 13, dice coins 1645, asks baby 4, clock fitted 8, clock coins 2120, dice won 5, concerts 5, concert coins 2330, asks favour 4, old rooms 5, crate tools 1055, laid by 1600, mushrooms 4815, asks trade 2, keystones 4, settlement buildings 14, asks settlement 3, horns 1, rarities 2, saleroom coins 10640, lots won 6, wolf hours 0, game % 88, forest % 80, lodge fish 4934.9, lodge coins 3524.9, settlement folk 71, settlement mood 68, settlement day 8.8, heirs 2, soldiers 0
- seed 42, normal: bells 18, perks 16, finds 584, find coins 35856, baskets 4, carts 44, cart worth 15070, letters 24, mine trips 10, mine coins 2823, cases 30, court coins 4890, practices 24, hall pieces 22, hall guests 106, hall coins 64240, favours 165, favour coins 35208, wagers 53, games days 27, games won 26, games coins 50800, harvests by hand 156, harvest grain 7446, lantern evenings 28, lantern coins 47395, friends 5, bounty coins 38060, bounties won 17, bounties lost 13, wagers won 23, wagers lost 29, parties 40, glasses 19, rescued 12, letter endings 6, letter coins 2640, jobs 2, dug out 23, animal homes 2, crates 142, crate tools 4198, crate planks 10616, crate stone 22630, old rooms 5, mushrooms 29685, keystones 5, laid by 2000, river journeys 5, settlement buildings 22, asks settlement 10, horns 12, lots won 40, saleroom coins 116410, rarities 9, stages started 1, wolf hours 0, game % 72, forest % 86, lodge fish 7496.2, lodge coins 5354.4, settlement folk 340, settlement mood 66, settlement day 3.4, settlement plundered 4, heirs 0, soldiers 0
- seed 7, easy: bells 3, perks 18, finds 589, find coins 24840, baskets 4, carts 35, cart worth 8580, letters 24, mine trips 10, mine coins 2045, cases 30, court coins 3270, hall pieces 20, hall guests 106, hall coins 35055, favours 376, favour coins 81341, wagers 55, games days 27, games won 25, games coins 31960, bounty coins 21920, bounties lost 12, wagers lost 27, harvests by hand 156, harvest grain 3751, bounties won 18, friends 7, lantern evenings 28, lantern coins 33236, wagers won 27, practices 24, letter endings 6, letter coins 1680, asks wedding 4, chapel coins -530, crates 134, crate stone 19688, crate planks 8695, asks baby 5, parties 35, glasses 13, dug out 23, rescued 12, jobs 5, dice lost 15, dice coins 1323, animal homes 2, dice won 3, river journeys 3, asks favour 6, asks trade 2, concerts 4, concert coins 2320, crate tools 1110, old rooms 5, mushrooms 7410, laid by 1600, keystones 4, settlement buildings 22, rarities 2, saleroom coins 13460, lots won 8, asks settlement 3, horns 2, wolf hours 0, game % 86, forest % 78, lodge fish 5423.1, lodge coins 3873.6, settlement folk 114, settlement mood 68, settlement day 8.2, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 16, finds 525, find coins 22656, baskets 4, carts 35, cart worth 7260, letters 21, mine trips 9, mine coins 1511, cases 27, court coins 3180, practices 23, hall pieces 20, hall guests 92, hall coins 30660, lantern evenings 25, lantern coins 28744, favours 271, favour coins 53733, wagers 46, harvests by hand 135, harvest grain 3237, friends 7, bounty coins 15750, bounties lost 12, bounties won 15, wagers lost 27, games days 23, games won 22, games coins 28720, wagers won 19, letter endings 5, letter coins 1440, crates 94, crate stone 14702, crate planks 5770, asks wedding 4, chapel coins -410, asks baby 4, parties 35, glasses 9, dice lost 14, dice coins 1606, dug out 23, rescued 12, jobs 5, dice won 4, river journeys 3, concerts 4, concert coins 2230, animal homes 2, asks favour 4, crate tools 799, old rooms 5, mushrooms 6675, asks trade 2, keystones 4, settlement buildings 14, rarities 3, saleroom coins 14790, lots won 6, horns 2, laid by 1600, asks settlement 3, wolf hours 0, game % 87, forest % 82, lodge fish 4246, lodge coins 3032.9, settlement folk 90, settlement mood 68, settlement day 8.5, heirs 2, soldiers 0
- seed 99, normal: bells 21, perks 18, finds 580, find coins 32824, baskets 4, carts 48, cart worth 11700, letters 24, mine trips 10, mine coins 2713, cases 30, court coins 4290, practices 25, hall pieces 22, hall guests 108, hall coins 55700, favours 313, favour coins 77278, wagers 58, harvests by hand 160, harvest grain 5498, lantern evenings 29, lantern coins 45708, bounty coins 26880, bounties lost 12, wagers won 26, bounties won 18, games days 27, games won 26, games coins 44000, wagers lost 31, friends 11, letter endings 6, letter coins 2340, parties 34, rescued 12, glasses 19, jobs 4, dug out 23, animal homes 2, crates 114, crate stone 21468, crate planks 10036, asks wedding 4, chapel coins -620, dice lost 15, dice coins 3394, dice won 9, old rooms 5, asks baby 8, river journeys 4, asks favour 14, crate tools 3595, mushrooms 20610, laid by 1600, keystones 5, settlement buildings 22, asks settlement 9, spearmen 10, guards sent 1, horns 11, asks trade 2, lots won 46, saleroom coins 102470, rarities 8, wolf hours 0, game % 61, forest % 91, lodge fish 8013.6, lodge coins 5724, settlement folk 325, settlement mood 83, settlement day 5, settlement held 1, heirs 2, soldiers 6
- seed 1234, normal: bells 27, perks 16, finds 584, find coins 37032, baskets 4, carts 35, cart worth 7165, letters 24, mine trips 10, mine coins 4022, cases 30, court coins 4890, practices 34, hall pieces 20, hall guests 108, hall coins 64800, favours 202, favour coins 53596, wagers 54, harvests by hand 160, harvest grain 5233, bounty coins 31420, bounties won 20, wagers lost 36, lantern evenings 29, lantern coins 50244, bounties lost 10, games days 27, games won 21, games coins 42160, friends 9, wagers won 18, parties 26, glasses 26, jobs 8, rescued 12, crates 142, crate stone 25975, dug out 23, crate planks 12104, letter endings 6, letter coins 2760, old rooms 5, crate tools 4586, animal homes 2, mushrooms 27885, river journeys 5, asks wedding 4, chapel coins 1405, asks favour 8, asks baby 5, laid by 1600, dice won 7, dice coins 3392, dice lost 14, keystones 5, settlement buildings 22, spearmen 6, asks settlement 8, horns 11, lots won 65, saleroom coins 133440, guards sent 3, rarities 8, asks trade 2, wolf hours 0, game % 55, forest % 83, lodge fish 9781.2, lodge coins 6986.6, settlement folk 340, settlement mood 94, settlement day 4.9, settlement held 2, heirs 2, soldiers 6
