# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.8, 4: 2.5, 5: 4.7, 6: 5.5, 7: 7.8 | 70 | 14971 | 528 | 0 | 19 | 0 | wood 90, store too small 55, coins 51, stone 40, tools 3, planks 1 | flood 7, raid 19, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 1.9, 5: 3.1, 6: 4.5, 7: 7.8 | 70 | 12820 | 543 | 0 | 19 | 0 | stone 118, wood 57, coins 49, ready 8, planks 6, tools 2 | flood 7, raid 20, fire 2 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 2.7, 5: 2.8, 6: 5.3, 7: 7.2 | 62 | 13695 | 436 | 0 | 23 | 0 | tools 79, store too small 68, ready 36, planks 19, wood 17, stone 17, coins 4 | raid 15, flood 8, sickness 2, fire 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2, 4: 3.1, 5: 4.6, 6: 5.4, 7: 8.2 | 66 | 9043 | 375 | 0 | 19 | 0 | stone 90, store too small 44, wood 38, coins 30, ready 25, planks 7, tools 6 | flood 7, raid 22, sickness 2 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2, 5: 2.9, 6: 4.7, 7: 6.6 | 78 | 13204 | 644 | 0 | 23 | 0 | wood 128, stone 72, coins 11, planks 9, tools 8, store too small 7, ready 5 | raid 24, sickness 1, fire 3, flood 4 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.7, 4: 2.8, 5: 4, 6: 6.2 | 74 | 9260 | 589 | 0 | 22 | 0 | wood 129, stone 69, ready 26, planks 8, coins 5, tools 3 | raid 22, flood 9 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 818 | 224 | 1467 | 0 | 121 | 57 | 0 | 12 |
| 2 | 3 | 45 | 13 | 410 | 611 | 2180 | 288 | 214 | 64 | 0 | 17 |
| 3 | 4 | 47 | 4 | 2662 | 1197 | 1253 | 93 | 246 | 68 | 0 | 21 |
| 4 | 4 | 47 | 4 | 4368 | 2675 | 2043 | 85 | 244 | 64 | 0 | 21 |
| 5 | 5 | 58 | 6 | 1474 | 2110 | 1528 | 135 | 362 | 68 | 0 | 24 |
| 6 | 6 | 60 | 8 | 2306 | 4074 | 3128 | 188 | 401 | 65 | 0 | 24 |
| 7 | 6 | 60 | 0 | 6096 | 5308 | 3484 | 76 | 402 | 71 | 0 | 25 |
| 8 | 7 | 70 | 10 | 6087 | 2257 | 1739 | 177 | 528 | 65 | 0 | 27 |
| 9 | 7 | 70 | 4 | 14234 | 8207 | 8173 | 90 | 529 | 71 | 0 | 28 |
| 10 | 7 | 70 | 4 | 14971 | 6120 | 6149 | 108 | 528 | 67 | 0 | 28 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 7 | 3756 | 870 | 1756 | 378 | 151 | 60 | 0 | 13 |
| 2 | 4 | 47 | 6 | 3265 | 513 | 885 | 928 | 230 | 67 | 0 | 22 |
| 3 | 4 | 47 | 2 | 4395 | 2922 | 2207 | 531 | 259 | 73 | 0 | 23 |
| 4 | 5 | 50 | 5 | 3480 | 3442 | 2138 | 396 | 272 | 71 | 0 | 23 |
| 5 | 6 | 60 | 6 | 484 | 3261 | 1965 | 250 | 388 | 67 | 0 | 26 |
| 6 | 6 | 60 | 0 | 3906 | 6516 | 3430 | 239 | 417 | 79 | 0 | 27 |
| 7 | 6 | 68 | 5 | 9741 | 6858 | 4975 | 99 | 532 | 78 | 0 | 29 |
| 8 | 7 | 70 | 6 | 3564 | 2494 | 2007 | 176 | 543 | 74 | 0 | 30 |
| 9 | 7 | 70 | 1 | 14551 | 9155 | 5444 | 147 | 543 | 75 | 0 | 32 |
| 10 | 7 | 70 | 1 | 12820 | 10519 | 7652 | 84 | 543 | 75 | 0 | 32 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 12115 | 1042 | 883 | 0 | 122 | 60 | 0 | 13 |
| 2 | 2 | 42 | 9 | 25922 | 2213 | 2786 | 341 | 212 | 62 | 0 | 18 |
| 3 | 5 | 50 | 10 | 6430 | 1695 | 1122 | 418 | 274 | 71 | 0 | 22 |
| 4 | 5 | 50 | 1 | 4373 | 2980 | 2094 | 676 | 273 | 74 | 0 | 24 |
| 5 | 5 | 50 | 1 | 6633 | 4007 | 2434 | 480 | 274 | 74 | 0 | 24 |
| 6 | 6 | 60 | 0 | 3783 | 2089 | 1200 | 503 | 396 | 74 | 0 | 29 |
| 7 | 6 | 60 | 0 | 10037 | 6424 | 4676 | 948 | 396 | 74 | 0 | 29 |
| 8 | 7 | 62 | 0 | 3348 | 5301 | 1278 | 772 | 408 | 74 | 0 | 29 |
| 9 | 7 | 62 | 0 | 8110 | 8872 | 3517 | 613 | 408 | 74 | 0 | 29 |
| 10 | 7 | 62 | 0 | 13695 | 8778 | 5885 | 848 | 436 | 76 | 0 | 29 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 2723 | 1970 | 693 | 318 | 121 | 62 | 0 | 11 |
| 2 | 3 | 45 | 11 | 13257 | 1323 | 865 | 624 | 218 | 63 | 0 | 19 |
| 3 | 3 | 51 | 2 | 8654 | 1716 | 1804 | 172 | 277 | 73 | 0 | 25 |
| 4 | 4 | 53 | 0 | 2951 | 2517 | 2282 | 62 | 288 | 69 | 0 | 27 |
| 5 | 5 | 62 | 5 | 6205 | 3372 | 1879 | 99 | 328 | 72 | 0 | 28 |
| 6 | 6 | 64 | 3 | 5470 | 3646 | 1799 | 95 | 341 | 68 | 0 | 29 |
| 7 | 6 | 64 | 3 | 7928 | 6601 | 2201 | 140 | 364 | 75 | 0 | 29 |
| 8 | 6 | 64 | 3 | 8849 | 6416 | 4125 | 175 | 364 | 71 | 0 | 29 |
| 9 | 7 | 66 | 5 | 10613 | 7622 | 3956 | 92 | 376 | 74 | 0 | 29 |
| 10 | 7 | 66 | 5 | 9043 | 6166 | 3660 | 155 | 375 | 70 | 0 | 29 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 5 | 2471 | 923 | 1435 | 190 | 181 | 62 | 0 | 15 |
| 2 | 3 | 45 | 7 | 4735 | 428 | 260 | 363 | 233 | 62 | 0 | 19 |
| 3 | 5 | 50 | 8 | 2413 | 747 | 267 | 422 | 257 | 66 | 0 | 20 |
| 4 | 5 | 58 | 8 | 5670 | 3193 | 1727 | 404 | 361 | 67 | 0 | 23 |
| 5 | 6 | 60 | 5 | 1170 | 3187 | 1383 | 543 | 374 | 72 | 0 | 25 |
| 6 | 6 | 76 | 3 | 4548 | 6403 | 4153 | 159 | 632 | 71 | 0 | 30 |
| 7 | 7 | 78 | 3 | 7319 | 3129 | 4154 | 113 | 644 | 75 | 0 | 32 |
| 8 | 7 | 78 | 3 | 12052 | 5275 | 5358 | 60 | 644 | 75 | 0 | 32 |
| 9 | 7 | 78 | 3 | 13196 | 9209 | 8517 | 75 | 644 | 75 | 0 | 32 |
| 10 | 7 | 78 | 3 | 13204 | 8718 | 8313 | 130 | 644 | 75 | 0 | 32 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 6904 | 226 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 8818 | 1864 | 1481 | 422 | 234 | 73 | 0 | 21 |
| 3 | 4 | 53 | 1 | 2717 | 1100 | 934 | 269 | 277 | 76 | 0 | 28 |
| 4 | 4 | 61 | 4 | 30 | 18 | 99 | 104 | 407 | 76 | 0 | 30 |
| 5 | 5 | 72 | 7 | 1021 | 2422 | 1044 | 181 | 529 | 70 | 0 | 33 |
| 6 | 5 | 72 | 7 | 6685 | 3540 | 3938 | 181 | 529 | 74 | 0 | 33 |
| 7 | 6 | 74 | 9 | 7230 | 2169 | 2746 | 78 | 589 | 72 | 0 | 33 |
| 8 | 6 | 74 | 9 | 10414 | 2984 | 2800 | 136 | 589 | 76 | 0 | 33 |
| 9 | 6 | 74 | 9 | 8525 | 4464 | 3147 | 55 | 589 | 72 | 0 | 33 |
| 10 | 6 | 74 | 9 | 9260 | 4180 | 3020 | 163 | 589 | 76 | 0 | 33 |

## The lodge, the chapel and the settlement

- seed 7, normal: crates 100, crate stone 13187, crate planks 4679, jobs 3, crate tools 1051, keystones 1, asks settlement 5, spearmen 8, guards sent 2, wolf hours 0, game % 92, forest % 100, lodge fish 5079.8, lodge coins 3628.5, settlement folk 72, settlement mood 65, settlement day 6.6, settlement held 1, settlement plundered 1, heirs 0, soldiers 3
- seed 42, normal: jobs 9, crates 97, crate planks 5838, crate stone 7941, crate tools 1868, spearmen 11, asks settlement 6, guards sent 3, keystones 1, wolf hours 0, game % 92, forest % 100, lodge fish 5571.6, lodge coins 3979.7, settlement folk 76, settlement mood 72, settlement day 5.6, settlement held 2, heirs 0, soldiers 0
- seed 7, easy: jobs 3, asks settlement 8, wolf hours 0, game % 92, forest % 100, lodge fish 5022.8, lodge coins 3587.7, settlement folk 90, settlement mood 74, settlement day 5.6, settlement plundered 2, heirs 0, soldiers 0
- seed 7, hard: jobs 3, crates 79, crate planks 3828, crate stone 9338, crate tools 1033, asks settlement 7, keystones 1, wolf hours 0, game % 92, forest % 100, lodge fish 4787.2, lodge coins 3419.4, settlement folk 28, settlement mood 68, settlement day 6, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: jobs 6, crates 54, crate planks 1893, crate stone 5699, crate tools 981, asks settlement 9, spearmen 11, guards sent 1, wolf hours 0, game % 88, forest % 100, lodge fish 5107.8, lodge coins 3648.4, settlement folk 10, settlement mood 98, settlement day 5.3, settlement held 1, heirs 0, soldiers 4
- seed 1234, normal: jobs 5, asks wedding 4, chapel coins 530, asks favour 11, asks baby 5, crates 80, crate planks 4753, crate stone 9407, crate tools 1149, asks trade 2, asks settlement 5, wolf hours 0, game % 90, forest % 100, lodge fish 5233.9, lodge coins 3738.5, settlement folk 10, settlement mood 66, settlement day 6.8, settlement plundered 1, heirs 2, soldiers 0
