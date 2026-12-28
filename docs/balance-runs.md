# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 8.4, 6: 8.5, 7: 9.6 | 165 | 14250 | 1683 | 0 | 25 | 0 | ready 120, wood 69, stone 25, planks 20, coins 4, tools 1, store too small 1 | raid 5, flood 1, fire 2 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 2.2, 5: 2.6, 6: 3.4, 7: 3.9, 8: 5.8, 9: 7.5, 10: 8.8 | 381 | 11740 | 4790 | 0 | 38 | 0 | wood 72, stone 53, store too small 39, ready 25, coins 23, planks 16, tools 12 | raid 6, flood 1, fire 9 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 4.5, 5: 6.4 | 198 | 202681 | 1698 | 0 | 21 | 0 | ready 169, wood 38, planks 21, stone 12 | flood 2, fire 7, raid 1 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 5.1, 5: 7.6, 6: 7.8, 7: 8.4 | 190 | 9421 | 1369 | 0 | 27 | 0 | ready 124, stone 35, wood 32, coins 22, tools 14, planks 12, store too small 1 | fire 8, raid 5, flood 1 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2.2, 5: 3.5, 6: 4.8, 7: 5, 8: 6.6, 9: 7.9, 10: 9 | 343 | 2051 | 4802 | 0 | 38 | 0 | stone 64, planks 51, wood 46, coins 34, ready 25, store too small 14, tools 6 | fire 5, raid 7, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2, 5: 4, 6: 4.3, 7: 9.5, 8: 9.5, 9: 9.6 | 309 | 30667 | 3531 | 0 | 37 | 0 | ready 126, wood 39, stone 35, planks 30, store too small 4, coins 3, tools 3 | raid 7, flood 2 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 9112 | 1233 | 1357 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 28967 | 1791 | 1645 | 115 | 207 | 87 | 0 | 19 |
| 3 | 4 | 41 | 4 | 44307 | 2005 | 1740 | 18 | 219 | 93 | 0 | 20 |
| 4 | 4 | 41 | 0 | 43489 | 3551 | 2932 | 129 | 238 | 91 | 0 | 23 |
| 5 | 4 | 57 | 9 | 54520 | 3407 | 2902 | 7 | 489 | 95 | 0 | 28 |
| 6 | 4 | 57 | 7 | 58877 | 3047 | 2914 | 148 | 579 | 100 | 0 | 31 |
| 7 | 4 | 65 | 8 | 66940 | 3316 | 2587 | 40 | 756 | 100 | 0 | 36 |
| 8 | 4 | 65 | 2 | 77716 | 3211 | 1938 | 183 | 803 | 100 | 0 | 39 |
| 9 | 6 | 99 | 0 | 13827 | 6667 | 5793 | 1 | 1033 | 100 | 0 | 44 |
| 10 | 7 | 165 | 5 | 14250 | 6202 | 8344 | 617 | 1683 | 100 | 0 | 47 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 20681 | 1638 | 1852 | 211 | 238 | 90 | 0 | 23 |
| 3 | 5 | 77 | 10 | 6722 | 3991 | 3083 | 0 | 454 | 96 | 0 | 29 |
| 4 | 7 | 87 | 8 | 4959 | 1503 | 259 | 479 | 570 | 100 | 0 | 31 |
| 5 | 7 | 151 | 0 | 8960 | 1959 | 3472 | 1113 | 1109 | 100 | 0 | 36 |
| 6 | 8 | 213 | 1 | 5661 | 2950 | 3122 | 2500 | 1739 | 100 | 0 | 43 |
| 7 | 8 | 261 | 0 | 9978 | 13696 | 12694 | 2880 | 2121 | 100 | 0 | 43 |
| 8 | 9 | 312 | 10 | 21934 | 14652 | 11278 | 5395 | 3070 | 100 | 0 | 46 |
| 9 | 10 | 346 | 5 | 6 | 11065 | 9118 | 7563 | 3843 | 100 | 0 | 47 |
| 10 | 10 | 381 | 12 | 11740 | 29566 | 12146 | 8076 | 4790 | 100 | 0 | 51 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 8148 | 1294 | 1232 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 24801 | 2011 | 1895 | 312 | 218 | 93 | 0 | 19 |
| 3 | 3 | 45 | 4 | 59590 | 1748 | 1371 | 109 | 283 | 99 | 0 | 25 |
| 4 | 3 | 45 | 0 | 62427 | 1851 | 1993 | 390 | 314 | 98 | 0 | 27 |
| 5 | 4 | 61 | 9 | 63529 | 2988 | 2744 | 55 | 536 | 100 | 0 | 33 |
| 6 | 4 | 61 | 9 | 93457 | 3318 | 2895 | 72 | 551 | 100 | 0 | 33 |
| 7 | 5 | 98 | 5 | 41238 | 5006 | 5794 | 122 | 780 | 100 | 0 | 39 |
| 8 | 5 | 143 | 2 | 89233 | 3999 | 6879 | 789 | 1093 | 100 | 0 | 42 |
| 9 | 5 | 180 | 3 | 143588 | 5239 | 8799 | 1310 | 1402 | 100 | 0 | 47 |
| 10 | 5 | 198 | 8 | 202681 | 5480 | 11074 | 2341 | 1698 | 100 | 0 | 48 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 28 | 4 | 12266 | 1500 | 800 | 0 | 152 | 62 | 0 | 13 |
| 2 | 2 | 36 | 7 | 27162 | 2100 | 2100 | 383 | 197 | 71 | 0 | 17 |
| 3 | 3 | 45 | 7 | 44515 | 1624 | 1174 | 0 | 231 | 86 | 0 | 22 |
| 4 | 3 | 45 | 5 | 63838 | 1860 | 1652 | 142 | 231 | 88 | 0 | 23 |
| 5 | 3 | 57 | 7 | 71359 | 1999 | 1866 | 0 | 370 | 91 | 0 | 31 |
| 6 | 4 | 59 | 4 | 67409 | 3233 | 2451 | 31 | 454 | 96 | 0 | 33 |
| 7 | 4 | 59 | 2 | 84203 | 3366 | 3346 | 20 | 467 | 100 | 0 | 35 |
| 8 | 6 | 88 | 11 | 4564 | 2298 | 2178 | 22 | 676 | 100 | 0 | 37 |
| 9 | 7 | 119 | 1 | 15637 | 10429 | 8670 | 340 | 890 | 100 | 0 | 40 |
| 10 | 7 | 190 | 8 | 9421 | 8729 | 9305 | 1431 | 1369 | 100 | 0 | 43 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 7280 | 907 | 1429 | 260 | 193 | 71 | 0 | 18 |
| 2 | 3 | 39 | 2 | 32713 | 1947 | 1811 | 104 | 200 | 86 | 0 | 20 |
| 3 | 4 | 49 | 1 | 35306 | 3953 | 2207 | 90 | 361 | 92 | 0 | 26 |
| 4 | 5 | 89 | 5 | 7148 | 4086 | 4540 | 60 | 725 | 97 | 0 | 30 |
| 5 | 6 | 137 | 4 | 12154 | 2649 | 2198 | 97 | 1137 | 100 | 0 | 35 |
| 6 | 7 | 173 | 2 | 16345 | 9170 | 8502 | 1042 | 1586 | 100 | 0 | 41 |
| 7 | 8 | 215 | 0 | 14915 | 15252 | 11912 | 2970 | 2197 | 100 | 0 | 47 |
| 8 | 9 | 270 | 2 | 5892 | 9633 | 7882 | 6578 | 2804 | 100 | 0 | 51 |
| 9 | 9 | 305 | 7 | 15184 | 8709 | 13144 | 8981 | 3452 | 100 | 0 | 53 |
| 10 | 10 | 343 | 4 | 2051 | 29246 | 25439 | 9770 | 4802 | 100 | 0 | 56 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9895 | 936 | 1202 | 67 | 192 | 69 | 0 | 18 |
| 2 | 4 | 47 | 3 | 10773 | 2913 | 2575 | 93 | 275 | 94 | 0 | 25 |
| 3 | 4 | 63 | 4 | 23526 | 3923 | 2582 | 80 | 583 | 98 | 0 | 32 |
| 4 | 4 | 63 | 4 | 44837 | 805 | 543 | 45 | 587 | 98 | 0 | 32 |
| 5 | 6 | 115 | 0 | 17630 | 6108 | 5522 | 164 | 966 | 100 | 0 | 39 |
| 6 | 6 | 169 | 9 | 61309 | 7677 | 8533 | 677 | 1466 | 100 | 0 | 42 |
| 7 | 6 | 217 | 4 | 164299 | 5924 | 8607 | 408 | 2063 | 100 | 0 | 44 |
| 8 | 6 | 254 | 13 | 223447 | 11751 | 6906 | 856 | 2799 | 100 | 0 | 48 |
| 9 | 6 | 263 | 7 | 326479 | 17972 | 10117 | 1306 | 2913 | 100 | 0 | 53 |
| 10 | 9 | 309 | 9 | 30667 | 22440 | 14237 | 2052 | 3531 | 100 | 0 | 58 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 17, finds 580, find coins 23752, baskets 4, carts 50, cart worth 8520, letters 24, mine trips 10, mine coins 2055, cases 30, court coins 3210, games days 27, games won 24, games coins 29920, hall pieces 20, hall guests 105, hall coins 30430, favours 319, favour coins 68164, wagers 53, harvests by hand 155, harvest grain 3518, lantern evenings 28, lantern coins 30181, friends 7, bounty coins 20100, bounties lost 12, bounties won 18, wagers won 23, wagers lost 29, practices 21, parties 35, letter endings 6, letter coins 1740, rescued 12, jobs 6, glasses 10, dug out 17, river journeys 4, animal homes 2, crates 85, crate planks 6176, crate stone 12647, asks wedding 4, chapel coins -440, asks baby 4, dice lost 15, dice coins 1214, clock fitted 8, clock coins 2080, dice won 3, concerts 5, concert coins 1560, asks favour 4, savings 2, old rooms 3, keystones 2, asks trade 2, laid by 1200, mushrooms 2385, settlement buildings 13, asks settlement 3, interest 273, crate tools 206, horns 1, lots won 6, saleroom coins 7640, rarities 1, wolf hours 0, game % 89, forest % 77, lodge fish 4373.5, lodge coins 3123.9, settlement folk 62, settlement mood 79, settlement day 8.7, heirs 2, soldiers 0
- seed 42, normal: bells 30, perks 16, finds 584, find coins 36160, baskets 4, carts 43, cart worth 12920, letters 24, mine trips 10, mine coins 2861, cases 30, court coins 4980, practices 24, hall pieces 22, hall guests 106, hall coins 64710, favours 136, favour coins 29259, wagers 52, games days 27, games won 26, games coins 51080, harvests by hand 156, harvest grain 8925, lantern evenings 28, lantern coins 49275, friends 11, bounty coins 38710, bounties won 17, bounties lost 13, wagers won 24, wagers lost 28, parties 40, glasses 17, rescued 12, letter endings 6, letter coins 2640, jobs 2, dug out 23, animal homes 2, old rooms 5, crates 131, crate tools 4243, crate planks 10251, crate stone 23200, mushrooms 29595, river journeys 5, keystones 5, laid by 2000, settlement buildings 22, asks settlement 9, horns 11, lots won 49, saleroom coins 110900, rarities 8, wolf hours 0, game % 62, forest % 79, lodge fish 9147, lodge coins 6533.6, settlement folk 340, settlement mood 57, settlement day 4.1, settlement plundered 3, heirs 0, soldiers 0
- seed 7, easy: bells 3, perks 19, finds 589, find coins 23016, baskets 4, carts 44, cart worth 6270, letters 24, mine trips 10, mine coins 1827, cases 30, court coins 3000, hall pieces 20, hall guests 106, hall coins 34790, favours 399, favour coins 81478, wagers 53, games days 27, games won 25, games coins 28400, bounty coins 18230, bounties lost 12, wagers lost 30, harvests by hand 156, harvest grain 4460, bounties won 18, lantern evenings 28, lantern coins 33019, wagers won 23, practices 24, friends 8, letter endings 6, letter coins 1500, asks wedding 4, chapel coins -415, crates 133, crate planks 9197, crate stone 17161, asks baby 5, parties 35, glasses 7, dice lost 18, dice coins 1249, rescued 12, dug out 11, animal homes 2, jobs 4, dice won 3, concerts 5, concert coins 1870, river journeys 3, asks favour 7, clock fitted 7, clock coins 1880, old rooms 1, crate tools 1694, asks trade 2, mushrooms 3900, laid by 400, mazes walked 2, maze coins 675, wolf hours 0, game % 84, forest % 73, lodge fish 5885.6, lodge coins 4204, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 16, finds 525, find coins 22360, baskets 4, carts 38, cart worth 6440, letters 21, mine trips 9, mine coins 1485, cases 27, court coins 3000, practices 22, hall pieces 20, hall guests 92, hall coins 30380, lantern evenings 25, lantern coins 26793, favours 287, favour coins 61952, wagers 46, harvests by hand 135, harvest grain 3205, friends 7, bounty coins 15230, bounties lost 12, bounties won 15, wagers lost 28, games days 23, games won 22, games coins 27360, wagers won 18, letter endings 5, letter coins 1380, crates 86, crate stone 13110, crate planks 5735, asks wedding 4, chapel coins 20, asks baby 4, parties 35, glasses 11, dug out 17, rescued 12, dice lost 14, dice coins 1484, jobs 5, dice won 4, animal homes 2, concerts 4, concert coins 1850, clock fitted 6, clock coins 1840, asks favour 4, river journeys 2, crate tools 496, keystones 2, old rooms 3, mushrooms 4365, asks trade 2, laid by 1200, settlement buildings 14, lots won 7, saleroom coins 8020, horns 1, asks settlement 3, rarities 1, wolf hours 0, game % 85, forest % 78, lodge fish 4204.7, lodge coins 3003.3, settlement folk 71, settlement mood 77, settlement day 8.8, heirs 2, soldiers 0
- seed 99, normal: bells 33, perks 18, finds 580, find coins 34664, baskets 4, carts 54, cart worth 13420, letters 24, mine trips 10, mine coins 2884, cases 30, court coins 4590, practices 25, hall pieces 22, hall guests 108, hall coins 58395, favours 279, favour coins 74035, wagers 56, harvests by hand 160, harvest grain 8332, lantern evenings 29, lantern coins 46091, bounty coins 28970, bounties lost 12, wagers won 24, bounties won 18, games days 27, games won 26, games coins 46760, wagers lost 31, friends 13, letter endings 6, letter coins 2580, parties 34, rescued 12, glasses 22, jobs 14, dug out 23, animal homes 2, crates 119, crate stone 20475, crate planks 9465, asks wedding 4, chapel coins -360, dice lost 14, dice coins 3971, dice won 10, old rooms 5, asks baby 8, crate tools 4018, river journeys 4, asks favour 13, mushrooms 23895, keystones 5, horns 11, laid by 1600, settlement buildings 22, lots won 75, saleroom coins 230530, asks settlement 9, rarities 16, spearmen 7, guards sent 1, asks trade 2, wolf hours 0, game % 59, forest % 85, lodge fish 7622.1, lodge coins 5444.4, settlement folk 340, settlement mood 79, settlement day 5.2, settlement held 1, heirs 2, soldiers 5
- seed 1234, normal: bells 3, perks 18, finds 584, find coins 29984, baskets 4, carts 47, cart worth 9465, letters 24, mine trips 10, mine coins 3202, cases 30, court coins 3930, practices 33, hall pieces 22, hall guests 108, hall coins 51165, favours 341, favour coins 86090, wagers 55, harvests by hand 160, harvest grain 6286, bounty coins 23620, bounties won 20, wagers lost 29, lantern evenings 29, lantern coins 42783, bounties lost 10, games days 27, games won 22, games coins 32880, friends 12, wagers won 25, parties 26, crates 130, crate planks 10461, rescued 12, jobs 8, crate stone 23364, glasses 23, dug out 23, letter endings 6, letter coins 2100, animal homes 2, asks wedding 4, chapel coins -120, dice won 10, dice coins 3311, dice lost 14, asks favour 9, asks baby 5, old rooms 5, keystones 4, crate tools 2752, river journeys 5, mushrooms 12285, laid by 1600, settlement buildings 14, asks settlement 8, asks trade 2, spearmen 6, guards sent 1, rarities 2, saleroom coins 11960, lots won 7, horns 10, wolf hours 0, game % 68, forest % 83, lodge fish 7732.6, lodge coins 5523.3, settlement folk 89, settlement mood 86, settlement day 5.1, settlement plundered 2, settlement held 1, heirs 2, soldiers 6
