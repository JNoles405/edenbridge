# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 7.5, 6: 8.7, 7: 9.4, 8: 9.8 | 215 | 13455 | 2191 | 0 | 27 | 0 | ready 137, wood 56, stone 24, planks 10, tools 6, coins 5, store too small 2 | fire 4, raid 5, flood 1 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 2.2, 5: 2.5, 6: 3, 7: 6.4, 8: 7, 9: 8.8, 10: 9.9 | 327 | 10407 | 2891 | 0 | 37 | 0 | wood 102, ready 46, stone 34, coins 19, planks 17, store too small 17, tools 5 | fire 14, raid 7 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 3.4, 5: 5, 6: 6.4, 7: 7.5, 8: 8.5, 9: 9.2 | 225 | 32086 | 1861 | 0 | 28 | 0 | ready 103, wood 81, store too small 31, stone 12, planks 12, coins 1 | flood 2, fire 5, raid 3 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 5.3, 5: 6.9, 6: 7.2, 7: 8.9, 8: 9, 9: 10 | 196 | 8808 | 1332 | 0 | 28 | 0 | ready 119, wood 37, stone 31, coins 25, planks 13, store too small 9, tools 6 | raid 8, flood 2, fire 9 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2.7, 5: 2.8, 6: 3.8, 7: 4.1, 8: 6.7, 9: 7, 10: 8 | 302 | 11207 | 3765 | 0 | 38 | 0 | wood 68, store too small 39, ready 38, coins 26, planks 26, tools 25, stone 18 | raid 11, fire 1, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2, 5: 2.1, 6: 3, 7: 3.6, 8: 4.7, 9: 6.3, 10: 7.1 | 318 | 10216 | 2991 | 0 | 28 | 0 | store too small 75, wood 50, coins 31, planks 27, ready 24, tools 22, stone 11 | raid 11, flood 5 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 9112 | 1233 | 1357 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 28582 | 1777 | 1820 | 110 | 207 | 85 | 0 | 19 |
| 3 | 4 | 41 | 2 | 28681 | 3240 | 2617 | 69 | 219 | 91 | 0 | 23 |
| 4 | 4 | 41 | 0 | 32319 | 3571 | 2640 | 40 | 234 | 87 | 0 | 24 |
| 5 | 4 | 57 | 7 | 32684 | 2998 | 2532 | 67 | 581 | 98 | 0 | 31 |
| 6 | 4 | 57 | 2 | 52560 | 3630 | 3103 | 99 | 590 | 97 | 0 | 32 |
| 7 | 4 | 65 | 6 | 79328 | 3037 | 4047 | 206 | 701 | 99 | 0 | 34 |
| 8 | 5 | 93 | 5 | 51967 | 4988 | 4837 | 165 | 892 | 99 | 0 | 35 |
| 9 | 6 | 151 | 0 | 9322 | 8864 | 1264 | 241 | 1631 | 100 | 0 | 39 |
| 10 | 8 | 215 | 6 | 13455 | 6111 | 5295 | 834 | 2191 | 100 | 0 | 41 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 19233 | 1636 | 1378 | 178 | 238 | 88 | 0 | 23 |
| 3 | 5 | 74 | 4 | 530 | 1200 | 983 | 59 | 431 | 99 | 0 | 29 |
| 4 | 6 | 88 | 9 | 16499 | 6132 | 5430 | 381 | 577 | 100 | 0 | 31 |
| 5 | 6 | 130 | 1 | 491 | 5512 | 6050 | 1379 | 843 | 100 | 0 | 37 |
| 6 | 6 | 196 | 9 | 51540 | 7248 | 5996 | 2510 | 1563 | 100 | 0 | 39 |
| 7 | 7 | 232 | 0 | 3037 | 524 | 1562 | 1814 | 2040 | 100 | 0 | 41 |
| 8 | 8 | 285 | 8 | 15684 | 7315 | 8622 | 2410 | 2620 | 100 | 0 | 43 |
| 9 | 9 | 314 | 6 | 4731 | 7909 | 6481 | 5237 | 2743 | 100 | 0 | 43 |
| 10 | 10 | 327 | 6 | 10407 | 4041 | 4447 | 5605 | 2891 | 100 | 0 | 43 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 7808 | 1294 | 1182 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 21093 | 2147 | 1364 | 145 | 218 | 91 | 0 | 19 |
| 3 | 3 | 45 | 5 | 51943 | 2081 | 1553 | 113 | 273 | 92 | 0 | 25 |
| 4 | 4 | 47 | 0 | 46322 | 3280 | 3629 | 200 | 346 | 96 | 0 | 28 |
| 5 | 5 | 58 | 8 | 34101 | 3044 | 2012 | 23 | 511 | 100 | 0 | 31 |
| 6 | 5 | 96 | 9 | 23676 | 4954 | 3777 | 219 | 815 | 100 | 0 | 35 |
| 7 | 6 | 137 | 0 | 29693 | 5875 | 6246 | 336 | 1131 | 100 | 0 | 36 |
| 8 | 7 | 188 | 2 | 3540 | 3038 | 5605 | 2084 | 1595 | 100 | 0 | 37 |
| 9 | 8 | 220 | 6 | 18798 | 6300 | 15115 | 3877 | 1814 | 100 | 0 | 38 |
| 10 | 9 | 225 | 5 | 32086 | 10840 | 21894 | 8179 | 1861 | 100 | 0 | 38 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 28 | 4 | 12266 | 1500 | 800 | 0 | 152 | 62 | 0 | 13 |
| 2 | 2 | 36 | 7 | 27162 | 2100 | 2100 | 383 | 197 | 71 | 0 | 17 |
| 3 | 3 | 45 | 7 | 44088 | 1611 | 1357 | 0 | 231 | 82 | 0 | 22 |
| 4 | 3 | 45 | 5 | 62201 | 1682 | 1653 | 197 | 231 | 85 | 0 | 23 |
| 5 | 3 | 57 | 7 | 68041 | 2120 | 1492 | 2 | 357 | 90 | 0 | 31 |
| 6 | 4 | 59 | 6 | 31272 | 3352 | 2528 | 68 | 383 | 91 | 0 | 32 |
| 7 | 5 | 70 | 7 | 7664 | 4452 | 3710 | 37 | 436 | 96 | 0 | 33 |
| 8 | 6 | 120 | 8 | 11540 | 6295 | 6134 | 112 | 770 | 100 | 0 | 35 |
| 9 | 7 | 166 | 5 | 3360 | 1235 | 1524 | 275 | 1121 | 100 | 0 | 36 |
| 10 | 9 | 196 | 5 | 8808 | 4949 | 5887 | 2803 | 1332 | 100 | 0 | 36 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 7190 | 907 | 1409 | 260 | 193 | 71 | 0 | 18 |
| 2 | 3 | 39 | 2 | 34159 | 2848 | 1534 | 139 | 200 | 84 | 0 | 20 |
| 3 | 5 | 66 | 6 | 6965 | 3520 | 1661 | 120 | 366 | 88 | 0 | 25 |
| 4 | 6 | 124 | 9 | 12130 | 6874 | 5838 | 39 | 703 | 97 | 0 | 29 |
| 5 | 7 | 167 | 12 | 17314 | 9245 | 8680 | 535 | 1297 | 100 | 0 | 36 |
| 6 | 7 | 201 | 10 | 20458 | 11367 | 13003 | 1810 | 1824 | 99 | 0 | 41 |
| 7 | 9 | 224 | 5 | 6863 | 1163 | 3903 | 2327 | 2268 | 100 | 0 | 43 |
| 8 | 9 | 261 | 4 | 14014 | 5558 | 8712 | 5907 | 2955 | 100 | 0 | 44 |
| 9 | 10 | 282 | 6 | 23151 | 26564 | 26783 | 9146 | 3439 | 100 | 0 | 45 |
| 10 | 10 | 302 | 5 | 11207 | 29852 | 29704 | 9249 | 3765 | 100 | 0 | 50 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9805 | 936 | 1182 | 67 | 192 | 69 | 0 | 18 |
| 2 | 4 | 47 | 3 | 7646 | 2854 | 2150 | 83 | 275 | 91 | 0 | 24 |
| 3 | 6 | 107 | 9 | 11438 | 1541 | 1718 | 110 | 540 | 93 | 0 | 29 |
| 4 | 7 | 133 | 15 | 8657 | 6571 | 6730 | 85 | 758 | 96 | 0 | 32 |
| 5 | 8 | 161 | 9 | 16456 | 8666 | 11836 | 510 | 1019 | 100 | 0 | 39 |
| 6 | 8 | 182 | 7 | 22686 | 17484 | 17418 | 4650 | 1165 | 100 | 0 | 41 |
| 7 | 9 | 215 | 4 | 30415 | 21641 | 19044 | 7427 | 1383 | 100 | 0 | 41 |
| 8 | 10 | 247 | 3 | 7244 | 23939 | 24520 | 11370 | 1593 | 100 | 0 | 41 |
| 9 | 10 | 289 | 18 | 12039 | 24005 | 24013 | 16431 | 2272 | 100 | 0 | 43 |
| 10 | 10 | 318 | 2 | 10216 | 23285 | 26144 | 22978 | 2991 | 100 | 0 | 44 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 18, finds 580, find coins 24320, baskets 4, carts 40, cart worth 7490, letters 24, mine trips 10, mine coins 2077, games days 27, games won 24, games coins 30800, hall pieces 20, hall guests 105, hall coins 32735, favours 342, favour coins 75810, wagers 53, harvests by hand 155, harvest grain 3782, lantern evenings 28, lantern coins 33029, friends 7, bounty coins 20930, bounties lost 12, bounties won 18, wagers won 29, wagers lost 24, practices 21, parties 35, letter endings 6, letter coins 1740, rescued 12, jobs 17, glasses 11, dug out 21, animal homes 2, river journeys 5, crates 91, crate planks 5978, crate stone 13188, asks wedding 4, chapel coins -495, asks baby 5, asks favour 4, old rooms 5, crate tools 1020, mushrooms 4140, laid by 1500, asks trade 2, keystones 3, settlement buildings 14, asks settlement 3, rarities 1, saleroom coins 3210, lots won 1, horns 1, wolf hours 0, game % 89, forest % 78, lodge fish 4606, lodge coins 3290, settlement folk 71, settlement mood 86, settlement day 8.7, heirs 2, soldiers 0
- seed 42, normal: bells 5, perks 17, finds 584, find coins 33440, baskets 4, carts 51, cart worth 16760, letters 24, mine trips 10, mine coins 2585, practices 24, hall pieces 22, hall guests 106, hall coins 60885, favours 231, favour coins 52129, wagers 53, games days 27, games won 26, games coins 46320, harvests by hand 156, harvest grain 6830, lantern evenings 28, lantern coins 44473, friends 10, bounty coins 35540, bounties won 17, bounties lost 13, wagers won 25, wagers lost 28, parties 40, glasses 16, rescued 12, letter endings 6, letter coins 2520, jobs 2, crates 137, crate stone 22300, crate tools 4185, dug out 23, crate planks 11933, animal homes 2, old rooms 5, keystones 5, mushrooms 25575, river journeys 5, laid by 2000, settlement buildings 22, asks settlement 10, horns 10, lots won 7, saleroom coins 15230, rarities 2, wolf hours 0, game % 68, forest % 86, lodge fish 8340.7, lodge coins 5957.6, settlement folk 340, settlement mood 66, settlement day 3.5, settlement plundered 3, heirs 0, soldiers 0
- seed 7, easy: bells 6, perks 18, finds 589, find coins 28288, baskets 4, carts 44, cart worth 11650, letters 24, mine trips 10, mine coins 2438, hall pieces 20, hall guests 106, hall coins 46640, favours 325, favour coins 76833, wagers 55, games days 27, games won 25, games coins 37560, bounty coins 25280, bounties lost 12, wagers lost 29, harvests by hand 156, harvest grain 5803, bounties won 18, friends 6, lantern evenings 28, lantern coins 40211, wagers won 25, practices 24, letter endings 6, letter coins 2040, asks wedding 4, chapel coins -690, crates 121, crate stone 17268, crate planks 8383, parties 35, asks baby 5, glasses 13, rescued 12, dug out 23, animal homes 2, jobs 5, river journeys 4, crate tools 2551, old rooms 5, mushrooms 12780, asks favour 6, laid by 1600, keystones 4, settlement buildings 22, asks settlement 6, asks trade 2, rarities 7, saleroom coins 47350, lots won 20, horns 2, wolf hours 0, game % 78, forest % 80, lodge fish 6785, lodge coins 4846.4, settlement folk 340, settlement mood 84, settlement day 6.4, settlement plundered 2, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 16, finds 525, find coins 23208, baskets 4, carts 36, cart worth 7760, letters 21, mine trips 9, mine coins 1530, practices 22, hall pieces 20, hall guests 92, hall coins 33835, lantern evenings 25, lantern coins 30049, favours 270, favour coins 58380, wagers 46, harvests by hand 135, harvest grain 3150, friends 7, bounty coins 14840, bounties lost 12, bounties won 15, wagers lost 26, games days 23, games won 22, games coins 29280, wagers won 19, letter endings 5, letter coins 1440, crates 92, crate stone 12522, crate planks 5896, asks wedding 4, chapel coins -200, asks baby 4, parties 35, glasses 13, dug out 23, rescued 12, jobs 5, river journeys 3, crate tools 1265, old rooms 5, keystones 4, asks favour 4, mushrooms 7170, laid by 1600, settlement buildings 14, asks settlement 3, asks trade 2, animal homes 2, horns 2, wolf hours 0, game % 85, forest % 82, lodge fish 4360.9, lodge coins 3114.9, settlement folk 90, settlement mood 57, settlement day 7.9, settlement plundered 1, heirs 2, soldiers 0
- seed 99, normal: bells 42, perks 18, finds 580, find coins 36608, baskets 4, carts 45, cart worth 13210, letters 24, mine trips 10, mine coins 3098, practices 25, hall pieces 22, hall guests 108, hall coins 62635, favours 250, favour coins 67117, wagers 56, harvests by hand 160, harvest grain 9979, lantern evenings 29, lantern coins 47484, bounty coins 29590, bounties lost 12, wagers won 22, bounties won 18, games days 27, games won 26, games coins 50040, wagers lost 34, friends 10, letter endings 6, letter coins 2580, parties 34, glasses 24, rescued 12, dug out 23, jobs 3, old rooms 5, animal homes 2, crates 119, crate stone 24521, keystones 5, crate planks 9920, river journeys 4, mushrooms 27000, laid by 1600, settlement buildings 22, crate tools 4215, asks settlement 9, horns 11, rarities 21, saleroom coins 331580, lots won 94, spearmen 7, guards sent 1, wolf hours 0, game % 47, forest % 91, lodge fish 9040.7, lodge coins 6457.7, settlement folk 340, settlement mood 92, settlement day 4.6, settlement plundered 1, settlement held 1, heirs 0, soldiers 6
- seed 1234, normal: bells 37, perks 16, finds 584, find coins 39688, baskets 4, carts 36, cart worth 8620, letters 24, mine trips 10, mine coins 4508, practices 34, hall pieces 20, hall guests 108, hall coins 67810, favours 161, favour coins 47930, wagers 56, harvests by hand 160, harvest grain 5505, bounty coins 33740, bounties won 20, wagers lost 38, lantern evenings 29, lantern coins 50727, bounties lost 10, games days 27, games won 21, games coins 45480, friends 6, wagers won 17, parties 26, glasses 16, jobs 13, rescued 12, letter endings 6, letter coins 2880, keystones 5, dug out 23, crates 132, crate planks 11829, animal homes 2, old rooms 5, crate stone 25075, crate tools 4323, river journeys 4, mushrooms 30780, horns 2, settlement buildings 22, asks settlement 11, spearmen 7, laid by 1600, lots won 87, saleroom coins 187080, rarities 10, guards sent 3, wolf hours 0, game % 65, forest % 83, lodge fish 8474.3, lodge coins 6053.1, settlement folk 340, settlement mood 93, settlement day 3.8, settlement plundered 1, settlement held 2, heirs 0, soldiers 6
