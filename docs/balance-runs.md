# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 2.1, 4: 2.9, 5: 3.7, 6: 4.9, 7: 6.2, 8: 8.5 | 65 | 4304 | 484 | 0 | 24 | 0 | store too small 92, stone 64, wood 39, ready 20, tools 17, coins 4, planks 4 | raid 17, flood 6, sickness 2, fire 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 1.8, 5: 2.3, 6: 3.5, 7: 6.2, 8: 9.2 | 79 | 14506 | 624 | 0 | 23 | 0 | store too small 82, stone 66, wood 48, tools 22, coins 10, planks 8, ready 4 | flood 7, raid 21, fire 2 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 2.7, 5: 2.8, 6: 4, 7: 6.1, 8: 7.2 | 65 | 25151 | 450 | 0 | 20 | 0 | store too small 94, ready 40, wood 38, stone 32, tools 19, planks 17 | raid 15, flood 8, sickness 1, fire 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 1.4, 4: 2.4, 5: 3.7, 6: 4.7, 7: 7.1 | 62 | 22989 | 454 | 0 | 19 | 0 | store too small 89, stone 76, wood 34, tools 17, coins 12, ready 8, planks 4 | raid 24, flood 7, sickness 2 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1, 4: 2.7, 5: 3.2, 6: 4, 7: 5.3, 8: 7.6 | 71 | 14429 | 576 | 0 | 20 | 0 | store too small 123, wood 54, stone 34, ready 13, planks 7, tools 5, coins 4 | raid 27, fire 1, flood 4 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.6, 4: 2.3, 5: 3.3, 6: 4.4, 7: 5.9 | 78 | 65599 | 711 | 0 | 23 | 0 | store too small 100, wood 74, stone 30, ready 15, planks 8, tools 8, coins 5 | raid 27, flood 10, fire 2 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 2337 | 271 | 1276 | 0 | 121 | 62 | 0 | 12 |
| 2 | 2 | 42 | 10 | 10159 | 1418 | 2711 | 591 | 211 | 65 | 0 | 17 |
| 3 | 4 | 47 | 0 | 3027 | 509 | 517 | 166 | 263 | 83 | 0 | 26 |
| 4 | 5 | 58 | 9 | 4650 | 2133 | 1143 | 135 | 401 | 78 | 0 | 27 |
| 5 | 6 | 60 | 2 | 1750 | 2906 | 1217 | 151 | 416 | 85 | 0 | 29 |
| 6 | 6 | 60 | 2 | 9420 | 6656 | 3489 | 105 | 444 | 83 | 0 | 29 |
| 7 | 7 | 62 | 4 | 9468 | 8844 | 3024 | 164 | 473 | 87 | 0 | 29 |
| 8 | 7 | 62 | 4 | 13975 | 7678 | 4528 | 190 | 472 | 83 | 0 | 29 |
| 9 | 8 | 65 | 7 | 8362 | 7437 | 2947 | 247 | 485 | 86 | 0 | 29 |
| 10 | 8 | 65 | 7 | 4304 | 9614 | 3583 | 72 | 484 | 82 | 0 | 29 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 13 | 6209 | 916 | 1775 | 453 | 181 | 63 | 0 | 13 |
| 2 | 4 | 47 | 6 | 4801 | 2193 | 2347 | 792 | 232 | 76 | 0 | 22 |
| 3 | 5 | 50 | 5 | 5719 | 2785 | 2159 | 420 | 273 | 81 | 0 | 23 |
| 4 | 6 | 60 | 3 | 2559 | 3997 | 1938 | 347 | 391 | 82 | 0 | 27 |
| 5 | 6 | 60 | 1 | 4534 | 6222 | 3246 | 370 | 453 | 82 | 0 | 28 |
| 6 | 6 | 74 | 10 | 10595 | 5785 | 3654 | 93 | 601 | 89 | 0 | 31 |
| 7 | 7 | 76 | 11 | 10401 | 4775 | 4396 | 92 | 613 | 89 | 0 | 32 |
| 8 | 7 | 76 | 11 | 11685 | 4265 | 4179 | 120 | 612 | 85 | 0 | 32 |
| 9 | 7 | 76 | 10 | 13027 | 5757 | 6049 | 64 | 613 | 89 | 0 | 33 |
| 10 | 8 | 79 | 13 | 14506 | 5198 | 5643 | 167 | 624 | 84 | 0 | 33 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 14939 | 1319 | 972 | 0 | 122 | 65 | 0 | 13 |
| 2 | 2 | 42 | 9 | 33916 | 2696 | 2661 | 374 | 212 | 67 | 0 | 18 |
| 3 | 5 | 50 | 10 | 5495 | 1785 | 1082 | 304 | 277 | 81 | 0 | 22 |
| 4 | 6 | 52 | 2 | 3105 | 1549 | 450 | 474 | 287 | 84 | 0 | 25 |
| 5 | 6 | 52 | 2 | 10595 | 2414 | 1766 | 300 | 306 | 86 | 0 | 25 |
| 6 | 6 | 60 | 0 | 8843 | 6365 | 2810 | 503 | 425 | 82 | 0 | 29 |
| 7 | 7 | 62 | 0 | 15172 | 8873 | 4403 | 786 | 438 | 86 | 0 | 29 |
| 8 | 8 | 65 | 2 | 6112 | 9623 | 3857 | 1143 | 450 | 86 | 0 | 29 |
| 9 | 8 | 65 | 2 | 21038 | 9623 | 8269 | 1859 | 450 | 86 | 0 | 29 |
| 10 | 8 | 65 | 2 | 25151 | 9623 | 9124 | 2314 | 450 | 86 | 0 | 29 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 5665 | 2018 | 662 | 406 | 121 | 67 | 0 | 12 |
| 2 | 3 | 45 | 15 | 6477 | 1893 | 1427 | 379 | 218 | 67 | 0 | 18 |
| 3 | 4 | 47 | 3 | 3256 | 1495 | 954 | 70 | 253 | 81 | 0 | 22 |
| 4 | 5 | 50 | 0 | 2888 | 1004 | 962 | 51 | 273 | 78 | 0 | 24 |
| 5 | 6 | 60 | 5 | 2393 | 2286 | 1308 | 170 | 399 | 83 | 0 | 26 |
| 6 | 6 | 60 | 4 | 5184 | 3159 | 2858 | 101 | 434 | 82 | 0 | 27 |
| 7 | 6 | 60 | 0 | 9746 | 6491 | 3073 | 86 | 443 | 86 | 0 | 28 |
| 8 | 7 | 62 | 2 | 8443 | 5302 | 2386 | 165 | 454 | 82 | 0 | 28 |
| 9 | 7 | 62 | 2 | 10617 | 7623 | 5339 | 63 | 455 | 86 | 0 | 28 |
| 10 | 7 | 62 | 2 | 22989 | 5579 | 4053 | 169 | 454 | 82 | 0 | 28 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 3 | 4081 | 60 | 559 | 246 | 191 | 72 | 0 | 17 |
| 2 | 3 | 45 | 10 | 20786 | 2081 | 1864 | 401 | 224 | 74 | 0 | 19 |
| 3 | 4 | 53 | 5 | 4291 | 3073 | 2205 | 82 | 344 | 89 | 0 | 27 |
| 4 | 6 | 66 | 8 | 672 | 626 | 1016 | 122 | 492 | 94 | 0 | 31 |
| 5 | 6 | 66 | 6 | 1777 | 6452 | 2699 | 71 | 536 | 97 | 0 | 33 |
| 6 | 7 | 68 | 8 | 13472 | 5708 | 3779 | 149 | 564 | 96 | 0 | 33 |
| 7 | 7 | 68 | 8 | 14504 | 6554 | 5597 | 216 | 564 | 96 | 0 | 33 |
| 8 | 8 | 71 | 11 | 5526 | 2984 | 3427 | 138 | 576 | 96 | 0 | 33 |
| 9 | 8 | 71 | 11 | 10280 | 9623 | 5858 | 93 | 576 | 96 | 0 | 33 |
| 10 | 8 | 71 | 11 | 14429 | 9623 | 7993 | 132 | 576 | 96 | 0 | 33 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 8039 | 242 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 20235 | 1636 | 1559 | 564 | 234 | 80 | 0 | 21 |
| 3 | 4 | 47 | 0 | 3992 | 2104 | 2104 | 107 | 264 | 86 | 0 | 26 |
| 4 | 5 | 66 | 3 | 1074 | 2733 | 775 | 98 | 501 | 85 | 0 | 31 |
| 5 | 6 | 76 | 1 | 5215 | 2179 | 1902 | 50 | 690 | 84 | 0 | 34 |
| 6 | 7 | 78 | 3 | 3357 | 1513 | 2835 | 143 | 711 | 87 | 0 | 34 |
| 7 | 7 | 78 | 3 | 16699 | 3477 | 4796 | 172 | 710 | 83 | 0 | 34 |
| 8 | 7 | 78 | 3 | 24613 | 3622 | 3545 | 158 | 711 | 87 | 0 | 34 |
| 9 | 7 | 78 | 3 | 45364 | 3792 | 4199 | 80 | 710 | 83 | 0 | 34 |
| 10 | 7 | 78 | 3 | 65599 | 3754 | 4111 | 195 | 711 | 87 | 0 | 34 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 29520, baskets 4, favours 89, favour coins 15387, jobs 9, friends 6, crates 126, crate planks 5886, crate stone 14497, asks wedding 4, chapel coins -35, parties 35, rescued 12, asks baby 5, animal homes 2, crate tools 1918, keystones 3, asks favour 8, asks settlement 8, asks trade 2, wolf hours 0, game % 92, forest % 100, lodge fish 5050, lodge coins 3607.1, settlement folk 144, settlement mood 72, settlement day 5.5, settlement plundered 2, heirs 2, soldiers 0
- seed 42, normal: finds 580, find coins 31448, baskets 4, favours 68, favour coins 12523, jobs 5, friends 8, parties 40, rescued 12, crates 71, crate planks 3725, crate tools 1141, crate stone 7305, keystones 3, animal homes 2, asks settlement 7, wolf hours 0, game % 92, forest % 100, lodge fish 5606.8, lodge coins 4004.9, settlement folk 90, settlement mood 46, settlement day 5.1, settlement plundered 3, heirs 0, soldiers 0
- seed 7, easy: finds 585, find coins 31208, baskets 4, jobs 7, favours 60, favour coins 10173, friends 5, parties 35, rescued 12, keystones 3, asks settlement 8, wolf hours 0, game % 92, forest % 100, lodge fish 4922.4, lodge coins 3516, settlement folk 90, settlement mood 59, settlement day 4.8, settlement plundered 3, heirs 0, soldiers 0
- seed 7, hard: finds 574, find coins 29344, baskets 4, favours 47, favour coins 7346, jobs 9, friends 6, parties 35, rescued 12, crates 85, crate planks 4052, crate stone 10362, animal homes 2, crate tools 1158, keystones 2, asks settlement 7, wolf hours 0, game % 92, forest % 100, lodge fish 5079.4, lodge coins 3628.1, settlement folk 15, settlement mood 68, settlement day 6, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: finds 580, find coins 33280, baskets 4, favours 93, favour coins 14839, friends 7, crates 104, crate planks 5408, asks wedding 4, chapel coins 220, crate stone 11697, jobs 4, parties 34, rescued 12, asks baby 8, asks favour 14, crate tools 1412, animal homes 2, keystones 3, asks settlement 9, asks trade 2, wolf hours 0, game % 88, forest % 100, lodge fish 5215.4, lodge coins 3725.3, settlement folk 160, settlement mood 49, settlement day 4.6, settlement plundered 2, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 30704, baskets 4, jobs 5, favours 25, favour coins 2898, friends 4, parties 26, rescued 12, crates 90, crate planks 5637, crate stone 12306, animal homes 2, crate tools 1297, keystones 2, asks settlement 7, wolf hours 0, game % 90, forest % 100, lodge fish 5208.5, lodge coins 3720.4, settlement folk 73, settlement mood 50, settlement day 5.5, settlement plundered 3, heirs 0, soldiers 0
