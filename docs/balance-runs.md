# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 4.3, 5: 4.9, 6: 5.8, 7: 7.4, 8: 9.4 | 217 | 14080 | 1714 | 0 | 28 | 0 | store too small 90, ready 44, wood 36, stone 34, planks 18, coins 11, tools 7 | flood 5, raid 10, fire 6 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 4.6, 5: 4.9, 6: 5.9, 7: 10 | 266 | 2857 | 2059 | 0 | 26 | 0 | wood 151, ready 46, stone 16, coins 10, planks 10, tools 6, store too small 1 | fire 11, flood 4, raid 11 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 1.9, 4: 5, 5: 5.3, 6: 6, 7: 8.3, 8: 8.7 | 254 | 17103 | 1642 | 0 | 28 | 0 | ready 73, wood 51, coins 47, stone 27, tools 23, planks 17, store too small 2 | flood 5, fire 3, raid 3 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 4.4, 5: 5, 6: 7.4, 7: 8.4 | 193 | 12471 | 1340 | 0 | 24 | 0 | wood 85, coins 55, ready 46, stone 29, planks 18, tools 6, store too small 1 | flood 5, raid 12, fire 4 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 4.6, 5: 7.1 | 244 | 11888 | 1740 | 0 | 19 | 0 | ready 132, wood 69, stone 31, coins 6, planks 2 | raid 17, flood 4, fire 12 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.9, 4: 2.6, 5: 3.2, 6: 3.8, 7: 5.8, 8: 7.7 | 256 | 18417 | 2531 | 0 | 35 | 0 | stone 71, wood 59, coins 56, store too small 24, ready 19, tools 7, planks 4 | raid 20, flood 7, fire 1 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10033 | 1155 | 1114 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25204 | 1260 | 1777 | 110 | 203 | 79 | 0 | 19 |
| 3 | 3 | 45 | 5 | 34391 | 2155 | 1805 | 229 | 255 | 84 | 0 | 23 |
| 4 | 3 | 45 | 4 | 18298 | 1639 | 1889 | 222 | 274 | 85 | 0 | 25 |
| 5 | 5 | 66 | 10 | 5488 | 1731 | 561 | 73 | 505 | 91 | 0 | 31 |
| 6 | 6 | 76 | 0 | 2795 | 1750 | 1447 | 192 | 554 | 89 | 0 | 32 |
| 7 | 6 | 143 | 4 | 9433 | 5621 | 5625 | 0 | 1086 | 95 | 0 | 32 |
| 8 | 7 | 183 | 5 | 11426 | 6369 | 6375 | 111 | 1366 | 91 | 0 | 32 |
| 9 | 7 | 195 | 4 | 25219 | 6368 | 6375 | 372 | 1434 | 95 | 0 | 32 |
| 10 | 8 | 217 | 2 | 14080 | 3399 | 7048 | 188 | 1714 | 95 | 0 | 34 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9353 | 944 | 1426 | 113 | 161 | 72 | 0 | 15 |
| 2 | 3 | 45 | 3 | 23860 | 1132 | 1685 | 623 | 246 | 80 | 0 | 23 |
| 3 | 3 | 51 | 2 | 37967 | 1648 | 1740 | 191 | 298 | 86 | 0 | 27 |
| 4 | 3 | 57 | 0 | 28498 | 1923 | 2143 | 152 | 369 | 96 | 0 | 33 |
| 5 | 5 | 68 | 6 | 3815 | 325 | 760 | 99 | 456 | 98 | 0 | 36 |
| 6 | 6 | 78 | 2 | 2605 | 388 | 1988 | 189 | 526 | 99 | 0 | 38 |
| 7 | 6 | 145 | 3 | 1478 | 4788 | 5210 | 69 | 1012 | 100 | 0 | 42 |
| 8 | 6 | 193 | 2 | 1336 | 2627 | 5193 | 0 | 1359 | 97 | 0 | 42 |
| 9 | 6 | 232 | 3 | 10258 | 1237 | 5551 | 0 | 1581 | 98 | 0 | 42 |
| 10 | 7 | 266 | 10 | 2857 | 206 | 2102 | 0 | 2059 | 97 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13318 | 999 | 669 | 0 | 164 | 59 | 0 | 13 |
| 2 | 3 | 39 | 6 | 28241 | 18 | 1451 | 317 | 199 | 72 | 0 | 19 |
| 3 | 3 | 45 | 2 | 42828 | 1870 | 1604 | 447 | 234 | 84 | 0 | 23 |
| 4 | 3 | 51 | 3 | 37000 | 1715 | 1526 | 302 | 290 | 80 | 0 | 26 |
| 5 | 4 | 59 | 2 | 32351 | 2677 | 396 | 42 | 362 | 90 | 0 | 33 |
| 6 | 5 | 70 | 6 | 206 | 1433 | 1097 | 68 | 448 | 88 | 0 | 35 |
| 7 | 6 | 120 | 2 | 13222 | 6133 | 6314 | 18 | 773 | 95 | 0 | 35 |
| 8 | 6 | 176 | 9 | 12017 | 6193 | 7762 | 108 | 1168 | 96 | 0 | 37 |
| 9 | 8 | 213 | 7 | 2928 | 14563 | 10902 | 137 | 1387 | 96 | 0 | 38 |
| 10 | 8 | 254 | 3 | 17103 | 15275 | 15231 | 270 | 1642 | 96 | 0 | 39 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5319 | 1935 | 845 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25626 | 2099 | 1780 | 195 | 194 | 71 | 0 | 17 |
| 3 | 3 | 45 | 10 | 40222 | 1329 | 1158 | 259 | 237 | 78 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49710 | 1633 | 1369 | 380 | 237 | 80 | 0 | 23 |
| 5 | 4 | 55 | 7 | 3461 | 412 | 432 | 84 | 394 | 85 | 0 | 28 |
| 6 | 5 | 76 | 11 | 3300 | 2784 | 1819 | 133 | 500 | 82 | 0 | 32 |
| 7 | 5 | 126 | 6 | 8050 | 4692 | 5809 | 84 | 825 | 87 | 0 | 32 |
| 8 | 6 | 159 | 8 | 3010 | 5244 | 5169 | 97 | 1128 | 86 | 0 | 32 |
| 9 | 7 | 180 | 6 | 7439 | 8901 | 10375 | 116 | 1263 | 90 | 0 | 32 |
| 10 | 7 | 193 | 7 | 12471 | 6959 | 8040 | 279 | 1340 | 86 | 0 | 32 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 1659 | 264 | 1482 | 0 | 156 | 65 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8632 | 1036 | 2100 | 168 | 186 | 74 | 0 | 20 |
| 3 | 3 | 57 | 8 | 9430 | 1772 | 1624 | 319 | 278 | 81 | 0 | 28 |
| 4 | 3 | 57 | 2 | 22173 | 2616 | 3538 | 147 | 314 | 87 | 0 | 31 |
| 5 | 4 | 71 | 5 | 14687 | 3105 | 2953 | 59 | 442 | 94 | 0 | 38 |
| 6 | 4 | 71 | 3 | 53586 | 3190 | 4058 | 52 | 463 | 93 | 0 | 39 |
| 7 | 4 | 71 | 3 | 82439 | 4402 | 5427 | 55 | 484 | 97 | 0 | 39 |
| 8 | 5 | 129 | 0 | 8348 | 4425 | 6509 | 0 | 796 | 94 | 0 | 46 |
| 9 | 5 | 187 | 1 | 15974 | 3671 | 6711 | 0 | 1133 | 93 | 0 | 46 |
| 10 | 5 | 244 | 9 | 11888 | 5019 | 3593 | 0 | 1740 | 94 | 0 | 49 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9885 | 647 | 769 | 19 | 161 | 67 | 0 | 17 |
| 2 | 3 | 39 | 3 | 19104 | 187 | 1829 | 559 | 204 | 76 | 0 | 21 |
| 3 | 4 | 55 | 2 | 3876 | 1703 | 2384 | 107 | 281 | 84 | 0 | 29 |
| 4 | 6 | 90 | 4 | 1665 | 2598 | 1709 | 117 | 467 | 86 | 0 | 31 |
| 5 | 6 | 137 | 6 | 632 | 4329 | 3502 | 0 | 862 | 78 | 0 | 37 |
| 6 | 7 | 172 | 3 | 1380 | 3301 | 3025 | 118 | 1200 | 89 | 0 | 38 |
| 7 | 7 | 208 | 8 | 8497 | 6006 | 4397 | 19 | 1630 | 85 | 0 | 40 |
| 8 | 8 | 230 | 1 | 3529 | 7143 | 3880 | 20 | 1827 | 90 | 0 | 40 |
| 9 | 8 | 246 | 3 | 13878 | 11111 | 7356 | 210 | 2374 | 92 | 0 | 42 |
| 10 | 8 | 256 | 1 | 18417 | 14015 | 11109 | 164 | 2531 | 98 | 0 | 42 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 27240, baskets 4, mine trips 10, mine coins 2274, favours 211, favour coins 35131, friends 6, crates 105, crate planks 5818, crate stone 13329, asks wedding 4, chapel coins 5, asks baby 5, parties 35, rescued 12, animal homes 2, jobs 8, crate tools 1853, keystones 3, asks favour 4, asks trade 2, settlement buildings 14, asks settlement 3, wolf hours 0, game % 76, forest % 83, lodge fish 7021.1, lodge coins 5015.1, settlement folk 128, settlement mood 76, settlement day 8.1, heirs 2, soldiers 0
- seed 42, normal: finds 580, find coins 25344, baskets 4, mine trips 10, mine coins 1977, favours 171, favour coins 24221, friends 8, crates 111, crate planks 9020, crate stone 14814, asks wedding 4, chapel coins -100, asks baby 9, asks favour 13, parties 28, rescued 9, animal homes 2, jobs 5, crate tools 1967, keystones 2, asks trade 2, wolf hours 0, game % 59, forest % 86, lodge fish 9036.6, lodge coins 6454.7, heirs 2, soldiers 0
- seed 7, easy: finds 554, find coins 25792, baskets 4, mine trips 9, mine coins 1712, favours 289, favour coins 53574, friends 7, crates 91, crate planks 5960, crate stone 17082, asks wedding 4, chapel coins 120, asks baby 5, parties 35, rescued 12, crate tools 1661, animal homes 2, jobs 8, keystones 3, asks favour 4, asks trade 2, settlement buildings 14, asks settlement 3, wolf hours 0, game % 80, forest % 78, lodge fish 6169.6, lodge coins 4406.8, settlement folk 80, settlement mood 75, settlement day 8.6, heirs 2, soldiers 0
- seed 7, hard: finds 574, find coins 24712, baskets 4, mine trips 8, mine coins 1859, favours 149, favour coins 26953, friends 7, parties 35, crates 68, crate planks 3955, rescued 12, animal homes 2, jobs 6, crate stone 9973, crate tools 1400, keystones 2, settlement buildings 14, asks settlement 3, wolf hours 0, game % 87, forest % 83, lodge fish 4116.5, lodge coins 2940.4, settlement folk 128, settlement mood 67, settlement day 8.1, heirs 0, soldiers 0
- seed 99, normal: finds 584, find coins 21768, baskets 4, mine trips 8, mine coins 1496, favours 276, favour coins 42626, friends 11, crates 102, crate stone 14718, crate planks 7372, asks wedding 4, chapel coins -135, asks baby 8, parties 34, rescued 12, asks favour 11, animal homes 2, jobs 1, crate tools 862, asks trade 2, wolf hours 0, game % 73, forest % 92, lodge fish 5409.8, lodge coins 3864.2, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 30688, baskets 4, mine trips 9, mine coins 3423, favours 68, favour coins 12693, friends 8, crates 92, crate planks 6869, crate stone 12645, parties 26, jobs 8, rescued 12, animal homes 2, crate tools 2168, keystones 3, settlement buildings 14, asks settlement 5, wolf hours 0, game % 64, forest % 86, lodge fish 8404.2, lodge coins 6003, settlement folk 135, settlement mood 84, settlement day 7.3, settlement plundered 1, heirs 0, soldiers 0
