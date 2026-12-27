# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 7.5, 6: 8.7, 7: 9.4, 8: 9.8 | 215 | 16744 | 2191 | 0 | 27 | 0 | ready 137, wood 56, stone 24, planks 10, tools 6, coins 5, store too small 2 | fire 4, raid 5, flood 1 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 2.2, 5: 2.5, 6: 3, 7: 6.4, 8: 7, 9: 8, 10: 9 | 318 | 77490 | 3781 | 0 | 38 | 0 | wood 79, store too small 60, ready 46, stone 23, planks 17, coins 10, tools 5 | raid 9, flood 1, fire 14 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 3.4, 5: 5, 6: 6.4, 7: 7.5, 8: 8.2, 9: 9.1 | 211 | 32195 | 1690 | 0 | 28 | 0 | ready 103, wood 78, store too small 34, stone 12, planks 12, coins 1 | fire 6, flood 2, raid 3 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 5.3, 5: 6.9, 6: 7.2, 7: 8.9, 8: 9, 9: 10 | 196 | 8808 | 1332 | 0 | 28 | 0 | ready 119, wood 37, stone 31, coins 25, planks 13, store too small 9, tools 6 | raid 8, flood 2, fire 9 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2.7, 5: 2.8, 6: 3.8, 7: 4.1, 8: 6.6, 9: 6.9, 10: 7.9 | 298 | 120080 | 2946 | 0 | 38 | 0 | wood 67, store too small 56, ready 32, planks 30, tools 25, stone 18, coins 12 | raid 13, fire 1, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2, 5: 2.1, 6: 3, 7: 3.6, 8: 4.8, 9: 6.3, 10: 7.3 | 329 | 50589 | 4019 | 0 | 38 | 0 | store too small 70, wood 54, ready 38, planks 31, tools 22, coins 14, stone 11 | flood 6, fire 1, raid 11 |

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
| 10 | 8 | 215 | 6 | 16744 | 6111 | 5295 | 834 | 2191 | 100 | 0 | 41 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 19233 | 1636 | 1378 | 178 | 238 | 88 | 0 | 23 |
| 3 | 5 | 74 | 4 | 530 | 1200 | 983 | 59 | 431 | 99 | 0 | 29 |
| 4 | 6 | 88 | 9 | 16499 | 6132 | 5430 | 381 | 577 | 100 | 0 | 31 |
| 5 | 6 | 130 | 1 | 491 | 5512 | 6050 | 1379 | 843 | 100 | 0 | 37 |
| 6 | 6 | 196 | 9 | 51540 | 7248 | 5996 | 2510 | 1563 | 100 | 0 | 39 |
| 7 | 7 | 232 | 0 | 4315 | 524 | 1562 | 1814 | 2053 | 100 | 0 | 41 |
| 8 | 8 | 266 | 1 | 2171 | 3798 | 2681 | 2253 | 2341 | 100 | 0 | 41 |
| 9 | 10 | 285 | 5 | 20723 | 3122 | 2452 | 5149 | 2678 | 100 | 0 | 41 |
| 10 | 10 | 318 | 9 | 77490 | 7649 | 0 | 5981 | 3781 | 100 | 0 | 44 |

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
| 8 | 7 | 188 | 5 | 60746 | 3840 | 7372 | 2023 | 1532 | 100 | 0 | 36 |
| 9 | 8 | 213 | 4 | 21326 | 8547 | 16082 | 5417 | 1684 | 100 | 0 | 38 |
| 10 | 9 | 211 | 1 | 32195 | 13918 | 19550 | 10113 | 1690 | 100 | 0 | 38 |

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
| 5 | 7 | 167 | 12 | 24454 | 9245 | 8680 | 535 | 1297 | 100 | 0 | 36 |
| 6 | 7 | 201 | 11 | 45804 | 9498 | 11747 | 1760 | 1824 | 99 | 0 | 41 |
| 7 | 9 | 232 | 8 | 10285 | 4099 | 4177 | 2266 | 2049 | 100 | 0 | 43 |
| 8 | 10 | 272 | 5 | 4898 | 9005 | 10525 | 6102 | 2315 | 100 | 0 | 45 |
| 9 | 10 | 294 | 17 | 56527 | 27285 | 27239 | 8252 | 2866 | 100 | 0 | 47 |
| 10 | 10 | 298 | 8 | 120080 | 19050 | 28101 | 7517 | 2946 | 100 | 0 | 49 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9805 | 936 | 1182 | 67 | 192 | 69 | 0 | 18 |
| 2 | 4 | 47 | 3 | 7646 | 2854 | 2150 | 83 | 275 | 91 | 0 | 24 |
| 3 | 6 | 107 | 9 | 11438 | 1541 | 1718 | 110 | 540 | 93 | 0 | 29 |
| 4 | 7 | 133 | 15 | 8657 | 6571 | 6730 | 85 | 758 | 96 | 0 | 32 |
| 5 | 8 | 165 | 3 | 17177 | 8947 | 9589 | 524 | 1080 | 100 | 0 | 39 |
| 6 | 8 | 195 | 11 | 58048 | 16074 | 15597 | 4211 | 1285 | 100 | 0 | 41 |
| 7 | 9 | 218 | 7 | 31810 | 23845 | 24846 | 6994 | 1460 | 100 | 0 | 41 |
| 8 | 10 | 243 | 1 | 28211 | 21539 | 26745 | 10816 | 1830 | 100 | 0 | 43 |
| 9 | 10 | 281 | 9 | 51633 | 26162 | 27442 | 15118 | 2520 | 100 | 0 | 44 |
| 10 | 10 | 329 | 10 | 50589 | 29056 | 27259 | 21328 | 4019 | 100 | 0 | 50 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 18, finds 580, find coins 24320, baskets 4, carts 40, cart worth 7490, letters 24, mine trips 10, mine coins 2077, games days 27, games won 24, games coins 30800, hall pieces 20, hall guests 105, hall coins 32735, favours 342, favour coins 75889, wagers 53, harvests by hand 155, harvest grain 3782, lantern evenings 28, lantern coins 33029, friends 7, bounty coins 20930, bounties lost 12, bounties won 18, wagers won 29, wagers lost 24, practices 21, parties 35, letter endings 6, letter coins 1740, rescued 12, jobs 17, glasses 11, dug out 21, animal homes 2, river journeys 5, crates 91, crate planks 5978, crate stone 13188, asks wedding 4, chapel coins -495, asks baby 5, asks favour 4, old rooms 5, crate tools 1020, mushrooms 4140, laid by 1500, asks trade 2, keystones 3, settlement buildings 14, asks settlement 3, horns 1, wolf hours 0, game % 89, forest % 78, lodge fish 4606, lodge coins 3290, settlement folk 71, settlement mood 86, settlement day 8.7, heirs 2, soldiers 0
- seed 42, normal: bells 3, perks 16, finds 584, find coins 34304, baskets 4, carts 42, cart worth 12300, letters 24, mine trips 10, mine coins 2692, practices 24, hall pieces 22, hall guests 106, hall coins 62085, favours 180, favour coins 35775, wagers 53, games days 27, games won 26, games coins 47680, harvests by hand 156, harvest grain 6501, lantern evenings 28, lantern coins 45268, friends 9, bounty coins 36150, bounties won 17, bounties lost 13, wagers won 21, wagers lost 31, parties 40, glasses 18, rescued 12, letter endings 6, letter coins 2580, jobs 2, crates 138, crate stone 22323, crate tools 4001, dug out 23, crate planks 11562, animal homes 2, old rooms 5, keystones 5, mushrooms 26490, river journeys 5, laid by 2000, settlement buildings 22, asks settlement 10, horns 11, stages started 1, wolf hours 0, game % 72, forest % 86, lodge fish 7862.9, lodge coins 5616.3, settlement folk 340, settlement mood 85, settlement day 3.5, settlement plundered 3, heirs 0, soldiers 0
- seed 7, easy: bells 3, perks 17, finds 589, find coins 28480, baskets 4, carts 41, cart worth 10210, letters 24, mine trips 10, mine coins 2438, hall pieces 20, hall guests 106, hall coins 46880, favours 320, favour coins 75368, wagers 54, games days 27, games won 25, games coins 37840, bounty coins 25280, bounties lost 12, wagers lost 33, harvests by hand 156, harvest grain 5319, bounties won 18, friends 6, lantern evenings 28, lantern coins 39969, wagers won 21, practices 24, letter endings 6, letter coins 2100, asks wedding 4, chapel coins -690, crates 121, crate stone 17111, crate planks 7860, parties 35, asks baby 5, glasses 13, rescued 12, dug out 23, animal homes 2, jobs 5, river journeys 4, crate tools 2529, old rooms 5, mushrooms 13410, asks favour 6, laid by 1600, keystones 4, settlement buildings 22, asks settlement 6, asks trade 2, horns 2, wolf hours 0, game % 81, forest % 80, lodge fish 6114.3, lodge coins 4367.3, settlement folk 340, settlement mood 68, settlement day 6.4, settlement plundered 2, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 16, finds 525, find coins 23208, baskets 4, carts 36, cart worth 7760, letters 21, mine trips 9, mine coins 1530, practices 22, hall pieces 20, hall guests 92, hall coins 33835, lantern evenings 25, lantern coins 30049, favours 270, favour coins 58380, wagers 46, harvests by hand 135, harvest grain 3150, friends 7, bounty coins 14840, bounties lost 12, bounties won 15, wagers lost 26, games days 23, games won 22, games coins 29280, wagers won 19, letter endings 5, letter coins 1440, crates 92, crate stone 12522, crate planks 5896, asks wedding 4, chapel coins -200, asks baby 4, parties 35, glasses 13, dug out 23, rescued 12, jobs 5, river journeys 3, crate tools 1265, old rooms 5, keystones 4, asks favour 4, mushrooms 7170, laid by 1600, settlement buildings 14, asks settlement 3, asks trade 2, animal homes 2, horns 2, wolf hours 0, game % 85, forest % 82, lodge fish 4360.9, lodge coins 3114.9, settlement folk 90, settlement mood 57, settlement day 7.9, settlement plundered 1, heirs 2, soldiers 0
- seed 99, normal: bells 3, perks 17, finds 580, find coins 36760, baskets 4, carts 42, cart worth 11630, letters 24, mine trips 10, mine coins 3098, practices 25, hall pieces 22, hall guests 108, hall coins 62805, favours 239, favour coins 64240, wagers 56, harvests by hand 160, harvest grain 10310, lantern evenings 29, lantern coins 48573, bounty coins 29590, bounties lost 12, wagers won 22, bounties won 18, games days 27, games won 26, games coins 50320, wagers lost 34, friends 9, letter endings 6, letter coins 2580, parties 34, glasses 16, rescued 12, dug out 23, jobs 3, old rooms 5, animal homes 2, crates 115, crate stone 22710, keystones 5, crate planks 10327, river journeys 5, mushrooms 27180, laid by 1600, settlement buildings 22, crate tools 4180, asks settlement 9, horns 11, spearmen 7, guards sent 1, wolf hours 0, game % 60, forest % 91, lodge fish 8254.2, lodge coins 5895.8, settlement folk 340, settlement mood 92, settlement day 4.6, settlement plundered 1, settlement held 1, heirs 0, soldiers 6
- seed 1234, normal: bells 3, perks 17, finds 584, find coins 39552, baskets 4, carts 36, cart worth 8620, letters 24, mine trips 10, mine coins 4466, practices 34, hall pieces 22, hall guests 108, hall coins 68070, favours 205, favour coins 66338, wagers 57, harvests by hand 160, harvest grain 5169, bounty coins 33740, bounties won 20, wagers lost 36, lantern evenings 29, lantern coins 50797, bounties lost 10, games days 27, games won 21, games coins 45240, friends 6, wagers won 20, parties 26, glasses 23, jobs 13, rescued 12, letter endings 6, letter coins 2880, keystones 5, dug out 23, crates 133, crate planks 11599, animal homes 2, old rooms 5, crate stone 25126, crate tools 3731, river journeys 5, mushrooms 30375, horns 11, settlement buildings 22, asks settlement 11, spearmen 6, laid by 1600, guards sent 3, stages started 1, wolf hours 0, game % 67, forest % 83, lodge fish 8342.5, lodge coins 5959, settlement folk 340, settlement mood 85, settlement day 3.8, settlement held 3, heirs 0, soldiers 6
