# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 4.3, 5: 4.9, 6: 5.8, 7: 6.9, 8: 9.4 | 217 | 4811 | 1715 | 0 | 28 | 0 | store too small 90, ready 44, stone 35, wood 33, planks 18, coins 13, tools 7 | raid 10, flood 4, fire 6 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 4.6, 5: 4.9, 6: 5.9, 7: 9.2 | 230 | 14251 | 1737 | 0 | 32 | 0 | wood 129, ready 46, store too small 20, stone 16, coins 13, planks 10, tools 6 | flood 2, raid 9, fire 7 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 1.9, 4: 5, 5: 5.3, 6: 6, 7: 8.6, 8: 9.4 | 251 | 14941 | 1571 | 0 | 27 | 0 | wood 81, ready 78, coins 31, stone 27, planks 17, tools 5, store too small 1 | raid 3, flood 4, fire 4 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 4.4, 5: 5, 6: 7.3, 7: 8.3 | 212 | 11534 | 1443 | 0 | 24 | 0 | wood 93, ready 48, coins 44, stone 31, planks 19, tools 4, store too small 1 | raid 10, flood 4, fire 7 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 4.6, 5: 7.1 | 240 | 21963 | 1676 | 0 | 19 | 0 | ready 143, wood 64, stone 28, coins 3, planks 2 | raid 12, flood 2, fire 10 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.9, 4: 2.6, 5: 3.2, 6: 3.8, 7: 7.8, 8: 9.7 | 289 | 5248 | 2358 | 0 | 33 | 0 | wood 89, stone 57, coins 53, ready 19, store too small 11, tools 7, planks 4 | fire 6, raid 16, flood 6 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10033 | 1155 | 1114 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25204 | 1260 | 1777 | 110 | 203 | 79 | 0 | 19 |
| 3 | 3 | 45 | 5 | 34391 | 2155 | 1805 | 229 | 255 | 84 | 0 | 23 |
| 4 | 3 | 45 | 4 | 18298 | 1639 | 1889 | 222 | 274 | 85 | 0 | 25 |
| 5 | 5 | 66 | 10 | 5488 | 1731 | 561 | 73 | 505 | 91 | 0 | 31 |
| 6 | 6 | 76 | 0 | 2795 | 1750 | 1447 | 192 | 554 | 89 | 0 | 32 |
| 7 | 7 | 139 | 0 | 4444 | 2787 | 2877 | 12 | 1056 | 95 | 0 | 32 |
| 8 | 7 | 179 | 2 | 14528 | 5525 | 6375 | 154 | 1328 | 91 | 0 | 32 |
| 9 | 7 | 195 | 6 | 19586 | 5909 | 6315 | 457 | 1421 | 95 | 0 | 32 |
| 10 | 8 | 217 | 3 | 4811 | 5020 | 7194 | 145 | 1715 | 95 | 0 | 35 |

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
| 8 | 6 | 197 | 10 | 7438 | 3947 | 6276 | 0 | 1374 | 97 | 0 | 42 |
| 9 | 6 | 232 | 2 | 10630 | 2851 | 6873 | 0 | 1582 | 100 | 0 | 44 |
| 10 | 7 | 230 | 1 | 14251 | 130 | 9123 | 0 | 1737 | 98 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13318 | 999 | 669 | 0 | 164 | 59 | 0 | 13 |
| 2 | 3 | 39 | 6 | 28241 | 18 | 1451 | 317 | 199 | 72 | 0 | 19 |
| 3 | 3 | 45 | 2 | 42828 | 1870 | 1604 | 447 | 234 | 84 | 0 | 23 |
| 4 | 3 | 51 | 3 | 37000 | 1715 | 1526 | 302 | 290 | 80 | 0 | 26 |
| 5 | 4 | 59 | 2 | 32351 | 2677 | 396 | 42 | 362 | 90 | 0 | 33 |
| 6 | 5 | 70 | 6 | 206 | 1433 | 1097 | 68 | 448 | 88 | 0 | 35 |
| 7 | 6 | 120 | 2 | 13477 | 6133 | 6314 | 22 | 773 | 95 | 0 | 35 |
| 8 | 6 | 164 | 8 | 14795 | 5924 | 10062 | 89 | 1062 | 95 | 0 | 39 |
| 9 | 7 | 218 | 8 | 6566 | 4192 | 11375 | 50 | 1367 | 95 | 0 | 39 |
| 10 | 8 | 251 | 6 | 14941 | 3945 | 15960 | 486 | 1571 | 95 | 0 | 39 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5319 | 1935 | 845 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25626 | 2099 | 1780 | 195 | 194 | 71 | 0 | 17 |
| 3 | 3 | 45 | 10 | 40222 | 1329 | 1158 | 259 | 237 | 78 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49710 | 1633 | 1369 | 380 | 237 | 80 | 0 | 23 |
| 5 | 4 | 55 | 7 | 3461 | 412 | 432 | 84 | 394 | 85 | 0 | 28 |
| 6 | 5 | 76 | 11 | 3300 | 2784 | 1819 | 133 | 500 | 82 | 0 | 32 |
| 7 | 5 | 125 | 5 | 8219 | 5223 | 4830 | 46 | 777 | 87 | 0 | 32 |
| 8 | 6 | 165 | 8 | 6219 | 3040 | 5942 | 63 | 1171 | 86 | 0 | 32 |
| 9 | 7 | 180 | 4 | 7789 | 9637 | 9915 | 102 | 1264 | 90 | 0 | 32 |
| 10 | 7 | 212 | 8 | 11534 | 7294 | 8110 | 64 | 1443 | 86 | 0 | 34 |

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
| 8 | 5 | 129 | 0 | 5805 | 4347 | 6509 | 0 | 796 | 94 | 0 | 46 |
| 9 | 5 | 187 | 1 | 31303 | 3641 | 6617 | 0 | 1133 | 93 | 0 | 46 |
| 10 | 5 | 240 | 1 | 21963 | 5412 | 3588 | 16 | 1676 | 97 | 0 | 48 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9885 | 647 | 769 | 19 | 161 | 67 | 0 | 17 |
| 2 | 3 | 39 | 3 | 19104 | 187 | 1829 | 559 | 204 | 76 | 0 | 21 |
| 3 | 4 | 55 | 2 | 3876 | 1703 | 2384 | 107 | 281 | 84 | 0 | 29 |
| 4 | 6 | 90 | 4 | 1665 | 2598 | 1709 | 117 | 467 | 86 | 0 | 31 |
| 5 | 6 | 137 | 4 | 1200 | 5055 | 3848 | 0 | 930 | 81 | 0 | 37 |
| 6 | 6 | 194 | 11 | 2858 | 6466 | 5013 | 30 | 1549 | 88 | 0 | 41 |
| 7 | 6 | 238 | 6 | 7906 | 5247 | 3826 | 144 | 1878 | 86 | 0 | 42 |
| 8 | 7 | 252 | 6 | 2970 | 3250 | 2131 | 0 | 2095 | 91 | 0 | 42 |
| 9 | 7 | 276 | 7 | 2427 | 4478 | 4278 | 0 | 2192 | 85 | 0 | 42 |
| 10 | 8 | 289 | 6 | 5248 | 2100 | 3358 | 0 | 2358 | 90 | 0 | 42 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 27480, baskets 4, mine trips 10, mine coins 2274, favours 171, favour coins 25149, friends 6, crates 104, crate planks 5659, crate stone 13621, asks wedding 4, chapel coins 50, asks baby 5, parties 35, rescued 12, animal homes 2, jobs 8, crate tools 1821, keystones 3, asks favour 4, asks trade 2, settlement buildings 14, asks settlement 3, wolf hours 0, game % 80, forest % 82, lodge fish 6365, lodge coins 4546.4, settlement folk 128, settlement mood 76, settlement day 8.1, heirs 2, soldiers 0
- seed 42, normal: finds 580, find coins 25736, baskets 4, mine trips 10, mine coins 2030, favours 188, favour coins 27857, friends 8, crates 113, crate planks 8597, crate stone 16842, asks wedding 4, chapel coins -100, asks baby 9, asks favour 13, parties 26, rescued 9, animal homes 2, jobs 5, crate tools 1873, keystones 2, asks trade 2, wolf hours 0, game % 57, forest % 86, lodge fish 9091.3, lodge coins 6493.8, heirs 2, soldiers 0
- seed 7, easy: finds 554, find coins 25280, baskets 4, mine trips 9, mine coins 1712, favours 285, favour coins 51088, friends 7, crates 97, crate planks 5737, crate stone 18374, asks wedding 4, chapel coins 190, asks baby 5, parties 35, rescued 12, crate tools 2213, animal homes 2, jobs 8, keystones 3, asks favour 4, asks trade 2, settlement buildings 9, asks settlement 2, wolf hours 0, game % 77, forest % 78, lodge fish 6135.1, lodge coins 4382.2, settlement folk 44, settlement mood 61, settlement day 9.2, heirs 2, soldiers 0
- seed 7, hard: finds 574, find coins 24792, baskets 4, mine trips 8, mine coins 1859, favours 146, favour coins 26424, friends 7, parties 35, crates 66, crate planks 3465, rescued 12, animal homes 2, jobs 6, crate stone 8613, crate tools 1620, keystones 2, settlement buildings 4, wolf hours 0, game % 86, forest % 83, lodge fish 4117.6, lodge coins 2941.1, settlement folk 23, settlement mood 60, settlement day 9.8, heirs 0, soldiers 0
- seed 99, normal: finds 584, find coins 21768, baskets 4, mine trips 8, mine coins 1496, favours 283, favour coins 43908, friends 11, crates 103, crate stone 14770, crate planks 7584, asks wedding 4, chapel coins -135, asks baby 8, parties 34, rescued 12, asks favour 11, animal homes 2, jobs 1, crate tools 862, asks trade 2, wolf hours 0, game % 73, forest % 92, lodge fish 5422.7, lodge coins 3873.3, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 28760, baskets 4, mine trips 9, mine coins 3127, favours 79, favour coins 13929, friends 8, crates 79, crate planks 6074, crate stone 12087, parties 26, jobs 7, rescued 12, animal homes 2, crate tools 1996, keystones 3, settlement buildings 16, asks settlement 6, wolf hours 0, game % 66, forest % 84, lodge fish 8025.6, lodge coins 5732.6, settlement folk 150, settlement mood 60, settlement day 6.4, settlement plundered 2, heirs 0, soldiers 0
