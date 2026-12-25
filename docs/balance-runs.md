# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 2.1, 4: 2.9, 5: 3.7, 6: 4.7, 7: 5.8, 8: 7 | 234 | 12971 | 1663 | 0 | 27 | 0 | coins 108, wood 44, stone 32, tools 25, ready 22, store too small 5, planks 4 | fire 4, raid 12, flood 5 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 1.8, 5: 2.3, 6: 4.3, 7: 5.5, 8: 7.6, 9: 8.5 | 265 | 24091 | 2532 | 0 | 34 | 0 | wood 130, coins 51, stone 28, store too small 10, tools 9, planks 8, ready 4 | flood 5, fire 9, raid 13, sickness 1 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 2.7, 5: 2.8, 6: 3.5, 7: 6.2, 8: 7.7, 9: 9.6 | 225 | 3810 | 1510 | 0 | 28 | 0 | wood 120, coins 42, ready 39, planks 17, store too small 14, stone 5, tools 3 | fire 11, sickness 1, flood 5, raid 5 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 1.4, 4: 2.4, 5: 3.7, 6: 5.3, 7: 7.2, 8: 9.2 | 229 | 3386 | 1497 | 0 | 28 | 0 | coins 65, stone 59, wood 44, store too small 32, tools 27, ready 8, planks 5 | raid 16, sickness 1, fire 3, flood 5 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1, 4: 2.7, 5: 3.2, 6: 3.8, 7: 5.6, 8: 7, 9: 9 | 258 | 27739 | 1882 | 0 | 28 | 0 | coins 102, wood 55, stone 47, ready 13, store too small 11, planks 7, tools 5 | raid 17, flood 4, fire 5 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.6, 4: 2.3, 5: 3.3, 6: 4.6, 7: 5.8, 8: 7.2, 9: 8.4 | 224 | 33218 | 1506 | 0 | 26 | 0 | store too small 71, wood 67, coins 55, stone 16, ready 15, planks 8, tools 8 | raid 23, flood 9, fire 6 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 2337 | 271 | 1276 | 0 | 121 | 62 | 0 | 12 |
| 2 | 2 | 42 | 10 | 10159 | 1418 | 2711 | 591 | 211 | 65 | 0 | 17 |
| 3 | 4 | 47 | 0 | 3027 | 509 | 517 | 166 | 263 | 83 | 0 | 26 |
| 4 | 5 | 66 | 7 | 3834 | 1668 | 1399 | 126 | 439 | 79 | 0 | 27 |
| 5 | 6 | 127 | 2 | 4037 | 5115 | 2904 | 78 | 858 | 87 | 0 | 29 |
| 6 | 7 | 160 | 5 | 6209 | 6487 | 5167 | 105 | 1132 | 83 | 0 | 29 |
| 7 | 7 | 172 | 2 | 2062 | 2665 | 2999 | 144 | 1207 | 87 | 0 | 29 |
| 8 | 8 | 195 | 6 | 8415 | 13745 | 12667 | 80 | 1317 | 83 | 0 | 29 |
| 9 | 8 | 217 | 12 | 3958 | 14056 | 15380 | 61 | 1493 | 87 | 0 | 31 |
| 10 | 8 | 234 | 2 | 12971 | 15621 | 12665 | 68 | 1663 | 87 | 0 | 32 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 13 | 6209 | 916 | 1775 | 453 | 181 | 63 | 0 | 13 |
| 2 | 4 | 47 | 6 | 4801 | 2193 | 2347 | 792 | 232 | 76 | 0 | 22 |
| 3 | 5 | 80 | 1 | 4686 | 1136 | 2677 | 344 | 444 | 84 | 0 | 26 |
| 4 | 5 | 128 | 9 | 1776 | 3099 | 5247 | 377 | 711 | 88 | 0 | 29 |
| 5 | 6 | 166 | 8 | 1155 | 6323 | 6274 | 87 | 1047 | 84 | 0 | 33 |
| 6 | 7 | 192 | 7 | 9378 | 2611 | 4407 | 0 | 1268 | 93 | 0 | 33 |
| 7 | 7 | 204 | 0 | 8146 | 10617 | 6600 | 240 | 1341 | 94 | 0 | 34 |
| 8 | 8 | 225 | 0 | 13773 | 4067 | 6174 | 168 | 1618 | 90 | 0 | 38 |
| 9 | 9 | 242 | 6 | 1066 | 3094 | 4909 | 155 | 1742 | 90 | 0 | 38 |
| 10 | 9 | 265 | 3 | 24091 | 3341 | 13133 | 53 | 2532 | 90 | 0 | 40 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 14939 | 1319 | 972 | 0 | 122 | 65 | 0 | 13 |
| 2 | 2 | 42 | 9 | 33916 | 2696 | 2661 | 374 | 212 | 67 | 0 | 18 |
| 3 | 5 | 58 | 11 | 7444 | 1772 | 1473 | 205 | 316 | 81 | 0 | 23 |
| 4 | 6 | 94 | 6 | 930 | 4269 | 4010 | 31 | 547 | 86 | 0 | 25 |
| 5 | 6 | 144 | 6 | 5294 | 1540 | 6144 | 0 | 832 | 86 | 0 | 27 |
| 6 | 6 | 160 | 1 | 5218 | 5217 | 9465 | 98 | 924 | 83 | 0 | 29 |
| 7 | 7 | 186 | 10 | 9105 | 6331 | 9897 | 81 | 1070 | 86 | 0 | 29 |
| 8 | 8 | 203 | 7 | 4419 | 2740 | 6528 | 283 | 1315 | 86 | 0 | 31 |
| 9 | 8 | 220 | 3 | 16446 | 7403 | 16716 | 330 | 1465 | 86 | 0 | 33 |
| 10 | 9 | 225 | 1 | 3810 | 2096 | 13802 | 89 | 1510 | 86 | 0 | 33 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 5665 | 2018 | 662 | 406 | 121 | 67 | 0 | 12 |
| 2 | 3 | 45 | 15 | 6477 | 1893 | 1427 | 379 | 218 | 67 | 0 | 18 |
| 3 | 4 | 47 | 3 | 3256 | 1495 | 954 | 70 | 253 | 81 | 0 | 22 |
| 4 | 5 | 66 | 6 | 3059 | 1522 | 1099 | 119 | 334 | 76 | 0 | 25 |
| 5 | 5 | 122 | 8 | 5209 | 4399 | 4182 | 67 | 615 | 80 | 0 | 27 |
| 6 | 6 | 144 | 0 | 2512 | 4832 | 4700 | 142 | 809 | 77 | 0 | 27 |
| 7 | 6 | 160 | 1 | 397 | 4698 | 4332 | 6 | 897 | 84 | 0 | 29 |
| 8 | 7 | 170 | 3 | 8691 | 4965 | 6478 | 128 | 948 | 80 | 0 | 29 |
| 9 | 7 | 204 | 6 | 2962 | 13955 | 11147 | 116 | 1276 | 84 | 0 | 31 |
| 10 | 8 | 229 | 6 | 3386 | 6168 | 9398 | 97 | 1497 | 84 | 0 | 31 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 3 | 4081 | 60 | 559 | 246 | 191 | 72 | 0 | 17 |
| 2 | 3 | 45 | 10 | 20786 | 2081 | 1864 | 401 | 224 | 74 | 0 | 19 |
| 3 | 4 | 53 | 5 | 4291 | 3073 | 2205 | 82 | 344 | 89 | 0 | 27 |
| 4 | 6 | 74 | 7 | 3114 | 2851 | 1437 | 258 | 466 | 95 | 0 | 32 |
| 5 | 6 | 138 | 4 | 2432 | 7160 | 6329 | 0 | 894 | 95 | 0 | 37 |
| 6 | 7 | 186 | 0 | 5637 | 5455 | 7929 | 313 | 1207 | 99 | 0 | 37 |
| 7 | 8 | 209 | 5 | 1615 | 4631 | 4451 | 0 | 1344 | 99 | 0 | 37 |
| 8 | 8 | 238 | 0 | 7492 | 13411 | 13346 | 33 | 1562 | 99 | 0 | 37 |
| 9 | 9 | 258 | 7 | 8058 | 5498 | 2151 | 285 | 1882 | 98 | 0 | 40 |
| 10 | 9 | 258 | 3 | 27739 | 19913 | 14727 | 532 | 1882 | 99 | 0 | 40 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 8039 | 242 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 20235 | 1636 | 1559 | 564 | 234 | 80 | 0 | 21 |
| 3 | 4 | 47 | 0 | 3992 | 2104 | 2104 | 107 | 264 | 86 | 0 | 26 |
| 4 | 5 | 96 | 9 | 5591 | 2358 | 2187 | 41 | 618 | 84 | 0 | 34 |
| 5 | 6 | 142 | 0 | 2195 | 3402 | 3419 | 0 | 933 | 79 | 0 | 34 |
| 6 | 7 | 180 | 2 | 5327 | 3125 | 4517 | 90 | 1239 | 89 | 0 | 34 |
| 7 | 7 | 188 | 0 | 12577 | 7736 | 9507 | 238 | 1278 | 88 | 0 | 34 |
| 8 | 8 | 210 | 0 | 12186 | 8952 | 8920 | 93 | 1410 | 92 | 0 | 34 |
| 9 | 9 | 212 | 0 | 17940 | 12795 | 9764 | 285 | 1420 | 88 | 0 | 34 |
| 10 | 9 | 224 | 3 | 33218 | 13825 | 14128 | 438 | 1506 | 92 | 0 | 34 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 30480, baskets 4, favours 224, favour coins 52373, jobs 15, friends 6, crates 96, crate planks 8987, crate stone 15898, asks wedding 4, chapel coins 475, parties 35, rescued 12, asks baby 5, animal homes 2, crate tools 2188, keystones 3, settlement buildings 14, asks settlement 8, asks favour 8, asks trade 2, wolf hours 0, game % 79, forest % 100, lodge fish 8443.7, lodge coins 6031.2, settlement folk 12, settlement mood 55, settlement day 5.1, settlement plundered 3, heirs 2, soldiers 0
- seed 42, normal: finds 580, find coins 32872, baskets 4, favours 139, favour coins 29678, jobs 13, friends 7, parties 40, rescued 12, crates 100, crate tools 2914, crate planks 7385, crate stone 13123, animal homes 2, keystones 4, settlement buildings 14, asks settlement 7, spearmen 9, guards sent 2, wolf hours 0, game % 76, forest % 100, lodge fish 8533.8, lodge coins 6095.6, settlement folk 150, settlement mood 92, settlement day 5.1, settlement plundered 1, settlement held 2, heirs 0, soldiers 6
- seed 7, easy: finds 585, find coins 31368, baskets 4, jobs 15, favours 155, favour coins 35243, friends 6, parties 35, rescued 12, crates 99, crate planks 6990, crate tools 3201, crate stone 18398, keystones 4, settlement buildings 22, asks settlement 9, wolf hours 0, game % 79, forest % 100, lodge fish 8306.4, lodge coins 5933.2, settlement folk 268, settlement mood 68, settlement day 4.8, settlement plundered 3, heirs 0, soldiers 0
- seed 7, hard: finds 574, find coins 29440, baskets 4, favours 82, favour coins 15212, jobs 15, friends 6, parties 35, rescued 12, crates 106, crate planks 7223, crate stone 13883, crate tools 2163, keystones 3, settlement buildings 8, asks settlement 8, wolf hours 0, game % 78, forest % 100, lodge fish 8235.8, lodge coins 5882.7, settlement folk 10, settlement mood 61, settlement day 5.8, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: finds 580, find coins 34016, baskets 4, favours 235, favour coins 53726, friends 7, crates 116, crate planks 9848, asks wedding 4, chapel coins 420, crate stone 16732, jobs 14, parties 34, rescued 12, asks baby 8, asks favour 14, crate tools 3044, animal homes 2, keystones 4, asks trade 2, settlement buildings 22, asks settlement 7, wolf hours 0, game % 65, forest % 100, lodge fish 8704.1, lodge coins 6217.2, settlement folk 340, settlement mood 68, settlement day 6.2, settlement plundered 1, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 32760, baskets 4, jobs 12, favours 67, favour coins 12650, friends 6, parties 26, rescued 12, crates 109, crate planks 7919, crate stone 20977, animal homes 2, crate tools 2246, keystones 4, settlement buildings 14, asks settlement 6, wolf hours 0, game % 83, forest % 100, lodge fish 6144.3, lodge coins 4388.8, settlement folk 135, settlement mood 75, settlement day 6.6, settlement plundered 2, heirs 0, soldiers 0
