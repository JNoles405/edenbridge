# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 2.1, 4: 2.9, 5: 3.7, 6: 4.7, 7: 5.5, 8: 7.1, 9: 9.9 | 237 | 15997 | 1770 | 0 | 24 | 0 | coins 96, wood 43, tools 38, stone 30, ready 22, store too small 7, planks 4 | raid 14, fire 5, flood 5, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 1.8, 5: 2.3, 6: 4.3, 7: 5.5, 8: 8.4 | 276 | 10512 | 1925 | 1 | 35 | 0 | wood 100, coins 51, store too small 42, stone 26, tools 9, planks 8, ready 4 | flood 5, fire 11, raid 13 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 2.7, 5: 2.8, 6: 3.5, 7: 6.3, 8: 8.2 | 234 | 15748 | 1606 | 0 | 28 | 0 | wood 136, ready 39, coins 36, planks 17, stone 5, store too small 4, tools 3 | raid 7, fire 3, flood 5 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 1.4, 4: 2.4, 5: 3.7, 6: 5.3, 7: 7.1, 8: 8 | 229 | 3893 | 1484 | 0 | 27 | 0 | store too small 60, stone 57, coins 56, wood 33, tools 21, ready 8, planks 5 | raid 15, fire 2, flood 5 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1, 4: 2.7, 5: 3.2, 6: 3.8, 7: 5.6, 8: 7, 9: 9.4 | 280 | 15553 | 2221 | 0 | 28 | 0 | coins 112, wood 56, stone 35, ready 13, store too small 12, planks 7, tools 5 | raid 17, flood 4, fire 7, sickness 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.6, 4: 2.3, 5: 3.3, 6: 4.6, 7: 5.8, 8: 7.3, 9: 8.3 | 228 | 27151 | 1574 | 0 | 26 | 0 | store too small 69, wood 66, coins 58, stone 16, ready 15, planks 8, tools 8 | raid 22, flood 9, fire 5 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 2337 | 271 | 1276 | 0 | 121 | 62 | 0 | 12 |
| 2 | 2 | 42 | 10 | 10159 | 1418 | 2711 | 591 | 211 | 65 | 0 | 17 |
| 3 | 4 | 47 | 0 | 3027 | 509 | 517 | 166 | 263 | 83 | 0 | 26 |
| 4 | 5 | 66 | 7 | 3834 | 1668 | 1399 | 126 | 439 | 79 | 0 | 27 |
| 5 | 6 | 127 | 2 | 4037 | 5115 | 2904 | 78 | 858 | 87 | 0 | 29 |
| 6 | 7 | 160 | 7 | 4638 | 9669 | 6672 | 87 | 1187 | 83 | 0 | 29 |
| 7 | 7 | 172 | 6 | 11255 | 9143 | 8724 | 144 | 1261 | 87 | 0 | 29 |
| 8 | 8 | 195 | 11 | 3356 | 16368 | 10573 | 64 | 1371 | 82 | 0 | 29 |
| 9 | 8 | 219 | 12 | 904 | 16367 | 14410 | 71 | 1566 | 86 | 0 | 31 |
| 10 | 9 | 237 | 4 | 15997 | 4778 | 4896 | 129 | 1770 | 87 | 0 | 32 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 13 | 6209 | 916 | 1775 | 453 | 181 | 63 | 0 | 13 |
| 2 | 4 | 47 | 6 | 4801 | 2193 | 2347 | 792 | 232 | 76 | 0 | 22 |
| 3 | 5 | 80 | 1 | 4686 | 1136 | 2677 | 344 | 444 | 84 | 0 | 26 |
| 4 | 5 | 128 | 9 | 1776 | 3099 | 5247 | 377 | 711 | 88 | 0 | 29 |
| 5 | 6 | 166 | 8 | 1155 | 6323 | 6274 | 87 | 1047 | 84 | 0 | 33 |
| 6 | 7 | 188 | 7 | 9146 | 4543 | 4076 | 0 | 1247 | 87 | 0 | 33 |
| 7 | 7 | 220 | 8 | 1821 | 10004 | 4576 | 55 | 1471 | 90 | 0 | 38 |
| 8 | 7 | 244 | 11 | 11802 | 3382 | 8237 | 186 | 1683 | 86 | 0 | 38 |
| 9 | 8 | 255 | 7 | 3845 | 6678 | 8332 | 0 | 1653 | 90 | 0 | 38 |
| 10 | 8 | 276 | 7 | 10512 | 7717 | 12364 | 263 | 1925 | 87 | 0 | 40 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 14939 | 1319 | 972 | 0 | 122 | 65 | 0 | 13 |
| 2 | 2 | 42 | 9 | 33916 | 2696 | 2661 | 374 | 212 | 67 | 0 | 18 |
| 3 | 5 | 58 | 11 | 7444 | 1772 | 1473 | 205 | 316 | 81 | 0 | 23 |
| 4 | 6 | 94 | 6 | 930 | 4269 | 4010 | 31 | 547 | 86 | 0 | 25 |
| 5 | 6 | 140 | 1 | 3423 | 2141 | 5303 | 0 | 810 | 86 | 0 | 29 |
| 6 | 6 | 170 | 9 | 5826 | 1714 | 8155 | 263 | 1151 | 86 | 0 | 29 |
| 7 | 7 | 192 | 11 | 2349 | 4564 | 9145 | 159 | 1264 | 85 | 0 | 29 |
| 8 | 7 | 200 | 9 | 11362 | 7054 | 10963 | 188 | 1303 | 86 | 0 | 31 |
| 9 | 8 | 219 | 2 | 8456 | 3984 | 12289 | 186 | 1492 | 86 | 0 | 33 |
| 10 | 8 | 234 | 0 | 15748 | 6861 | 20193 | 104 | 1606 | 86 | 0 | 34 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 5665 | 2018 | 662 | 406 | 121 | 67 | 0 | 12 |
| 2 | 3 | 45 | 15 | 6477 | 1893 | 1427 | 379 | 218 | 67 | 0 | 18 |
| 3 | 4 | 47 | 3 | 3256 | 1495 | 954 | 70 | 253 | 81 | 0 | 22 |
| 4 | 5 | 66 | 6 | 3059 | 1522 | 1099 | 119 | 334 | 76 | 0 | 25 |
| 5 | 5 | 122 | 8 | 5209 | 4399 | 4182 | 67 | 615 | 80 | 0 | 27 |
| 6 | 6 | 148 | 6 | 2015 | 5838 | 3836 | 161 | 902 | 77 | 0 | 29 |
| 7 | 6 | 173 | 0 | 6987 | 5580 | 5850 | 0 | 1068 | 84 | 0 | 29 |
| 8 | 7 | 200 | 7 | 975 | 1524 | 2389 | 225 | 1257 | 80 | 0 | 29 |
| 9 | 8 | 217 | 2 | 4158 | 11603 | 12875 | 413 | 1397 | 84 | 0 | 29 |
| 10 | 8 | 229 | 1 | 3893 | 15304 | 9868 | 238 | 1484 | 80 | 0 | 31 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 3 | 4081 | 60 | 559 | 246 | 191 | 72 | 0 | 17 |
| 2 | 3 | 45 | 10 | 20786 | 2081 | 1864 | 401 | 224 | 74 | 0 | 19 |
| 3 | 4 | 53 | 5 | 4291 | 3073 | 2205 | 82 | 344 | 89 | 0 | 27 |
| 4 | 6 | 74 | 7 | 3114 | 2851 | 1437 | 258 | 466 | 95 | 0 | 32 |
| 5 | 6 | 138 | 4 | 2432 | 7160 | 6329 | 0 | 894 | 95 | 0 | 37 |
| 6 | 7 | 186 | 0 | 5637 | 5455 | 7929 | 313 | 1207 | 99 | 0 | 37 |
| 7 | 8 | 217 | 5 | 5718 | 3982 | 5269 | 0 | 1404 | 99 | 0 | 37 |
| 8 | 8 | 238 | 5 | 8070 | 13900 | 11997 | 120 | 1561 | 99 | 0 | 37 |
| 9 | 8 | 269 | 12 | 13567 | 12893 | 10594 | 180 | 2046 | 98 | 0 | 42 |
| 10 | 9 | 280 | 2 | 15553 | 12951 | 8340 | 240 | 2221 | 98 | 0 | 43 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 8039 | 242 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 20235 | 1636 | 1559 | 564 | 234 | 80 | 0 | 21 |
| 3 | 4 | 47 | 0 | 3992 | 2104 | 2104 | 107 | 264 | 86 | 0 | 26 |
| 4 | 5 | 96 | 9 | 5591 | 2358 | 2187 | 41 | 618 | 84 | 0 | 34 |
| 5 | 6 | 142 | 0 | 2195 | 3402 | 3419 | 0 | 933 | 79 | 0 | 34 |
| 6 | 7 | 180 | 2 | 5327 | 3125 | 4517 | 90 | 1239 | 89 | 0 | 34 |
| 7 | 7 | 192 | 0 | 8906 | 7302 | 9105 | 222 | 1297 | 85 | 0 | 34 |
| 8 | 8 | 214 | 1 | 10054 | 7888 | 8254 | 187 | 1478 | 89 | 0 | 34 |
| 9 | 9 | 216 | 1 | 25551 | 12697 | 10248 | 672 | 1488 | 85 | 0 | 34 |
| 10 | 9 | 228 | 3 | 27151 | 13106 | 12932 | 774 | 1574 | 89 | 0 | 34 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 30680, baskets 4, favours 211, favour coins 48980, jobs 16, friends 7, crates 94, crate planks 8040, crate stone 16095, asks wedding 4, chapel coins 365, parties 35, rescued 12, asks baby 5, animal homes 2, crate tools 2358, keystones 4, asks settlement 8, asks favour 8, asks trade 2, wolf hours 0, game % 79, forest % 100, lodge fish 8443.7, lodge coins 6031.2, settlement folk 12, settlement mood 55, settlement day 5.1, settlement plundered 3, heirs 2, soldiers 0
- seed 42, normal: finds 580, find coins 31832, baskets 4, favours 165, favour coins 35791, jobs 13, friends 8, parties 40, rescued 12, crates 91, crate tools 2476, crate planks 7313, crate stone 13828, animal homes 2, keystones 3, asks settlement 7, spearmen 8, guards sent 3, wolf hours 0, game % 78, forest % 100, lodge fish 7981, lodge coins 5700.7, settlement folk 90, settlement mood 54, settlement day 5.1, settlement plundered 3, heirs 0, soldiers 6
- seed 7, easy: finds 585, find coins 30888, baskets 4, jobs 13, favours 146, favour coins 32531, friends 6, parties 35, rescued 12, crates 99, crate planks 7478, crate tools 3427, crate stone 17060, keystones 3, asks settlement 9, spearmen 6, wolf hours 0, game % 80, forest % 100, lodge fish 8544.8, lodge coins 6103.5, settlement folk 160, settlement mood 63, settlement day 4.8, settlement plundered 3, heirs 0, soldiers 6
- seed 7, hard: finds 574, find coins 30040, baskets 4, favours 90, favour coins 17434, jobs 15, friends 6, parties 35, rescued 12, crates 106, crate planks 7149, crate stone 16226, crate tools 2455, keystones 3, asks settlement 8, wolf hours 0, game % 79, forest % 100, lodge fish 8106, lodge coins 5790, settlement folk 73, settlement mood 53, settlement day 5.8, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: finds 580, find coins 33784, baskets 4, favours 224, favour coins 50062, friends 8, crates 110, crate planks 9294, asks wedding 4, chapel coins 630, crate stone 18301, jobs 14, parties 34, rescued 12, asks baby 8, asks favour 14, crate tools 2434, animal homes 2, keystones 4, asks trade 2, asks settlement 7, wolf hours 0, game % 64, forest % 100, lodge fish 8917, lodge coins 6369.3, settlement folk 160, settlement mood 55, settlement day 6.2, settlement plundered 1, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 32792, baskets 4, jobs 12, favours 97, favour coins 21829, friends 6, parties 26, rescued 12, crates 103, crate planks 7667, crate stone 20521, animal homes 2, crate tools 2101, keystones 4, asks settlement 6, wolf hours 0, game % 83, forest % 100, lodge fish 6094.6, lodge coins 4353.3, settlement folk 90, settlement mood 46, settlement day 6.6, settlement plundered 2, heirs 0, soldiers 0
