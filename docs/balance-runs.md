# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.8, 4: 2.5, 5: 4.7, 6: 5.5, 7: 7.8 | 70 | 12892 | 529 | 0 | 19 | 0 | wood 90, coins 58, store too small 54, stone 34, tools 3, planks 1 | flood 7, raid 19, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 1.9, 5: 3.1, 6: 4.4, 7: 7.5, 8: 9.6 | 71 | 5029 | 472 | 0 | 19 | 0 | coins 85, wood 75, stone 56, store too small 10, planks 6, ready 6, tools 2 | raid 22, flood 7, fire 1 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 2.7, 5: 2.8, 6: 5.5, 7: 7.8 | 62 | 14354 | 436 | 0 | 22 | 0 | tools 90, store too small 55, ready 36, stone 19, planks 19, wood 13, coins 8 | raid 15, flood 8, sickness 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2, 4: 3.1, 5: 4.6, 6: 5.5, 7: 8.7 | 66 | 5416 | 376 | 0 | 18 | 0 | stone 101, wood 43, store too small 32, ready 27, coins 25, planks 7, tools 5 | raid 23, flood 6 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2, 5: 2.9, 6: 4.7, 7: 7, 8: 8.8 | 81 | 23484 | 656 | 0 | 23 | 0 | stone 75, store too small 74, wood 54, coins 16, planks 9, tools 8, ready 4 | raid 27, flood 4, fire 2 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.7, 4: 2.8, 5: 5.4, 6: 9.5 | 66 | 1886 | 459 | 0 | 20 | 0 | stone 100, wood 75, ready 26, coins 20, tools 11, planks 8 | raid 23, flood 10 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 818 | 224 | 1467 | 0 | 121 | 57 | 0 | 12 |
| 2 | 3 | 45 | 13 | 410 | 611 | 2180 | 288 | 214 | 64 | 0 | 17 |
| 3 | 4 | 47 | 4 | 2662 | 1197 | 1253 | 93 | 246 | 68 | 0 | 21 |
| 4 | 4 | 47 | 4 | 4368 | 2675 | 2043 | 85 | 244 | 64 | 0 | 21 |
| 5 | 5 | 58 | 6 | 994 | 2110 | 1528 | 135 | 362 | 68 | 0 | 24 |
| 6 | 6 | 60 | 8 | 1890 | 4075 | 3128 | 188 | 401 | 65 | 0 | 24 |
| 7 | 6 | 60 | 0 | 5790 | 5306 | 3483 | 79 | 402 | 71 | 0 | 25 |
| 8 | 7 | 70 | 10 | 4000 | 2062 | 1721 | 167 | 528 | 65 | 0 | 27 |
| 9 | 7 | 70 | 5 | 12296 | 8873 | 6602 | 52 | 529 | 71 | 0 | 28 |
| 10 | 7 | 70 | 5 | 12892 | 7644 | 4940 | 143 | 529 | 71 | 0 | 28 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 7 | 3756 | 870 | 1756 | 378 | 151 | 60 | 0 | 13 |
| 2 | 4 | 47 | 6 | 2020 | 583 | 780 | 921 | 230 | 67 | 0 | 22 |
| 3 | 4 | 47 | 2 | 4920 | 3029 | 2179 | 524 | 259 | 73 | 0 | 23 |
| 4 | 5 | 50 | 5 | 4805 | 3362 | 2353 | 345 | 272 | 71 | 0 | 23 |
| 5 | 6 | 60 | 6 | 1541 | 2575 | 2313 | 238 | 416 | 73 | 0 | 26 |
| 6 | 6 | 60 | 4 | 3109 | 5957 | 3314 | 180 | 416 | 74 | 0 | 27 |
| 7 | 6 | 66 | 3 | 2848 | 6666 | 3350 | 165 | 448 | 79 | 0 | 29 |
| 8 | 7 | 68 | 0 | 3257 | 3963 | 3985 | 142 | 460 | 75 | 0 | 32 |
| 9 | 7 | 68 | 0 | 4698 | 7471 | 7150 | 85 | 460 | 79 | 0 | 32 |
| 10 | 8 | 71 | 3 | 5029 | 3375 | 3995 | 71 | 472 | 79 | 0 | 32 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 12115 | 1042 | 883 | 0 | 122 | 60 | 0 | 13 |
| 2 | 2 | 42 | 9 | 25922 | 2213 | 2786 | 341 | 212 | 62 | 0 | 18 |
| 3 | 5 | 50 | 10 | 5950 | 1695 | 1122 | 418 | 274 | 71 | 0 | 22 |
| 4 | 5 | 50 | 1 | 5683 | 2980 | 1795 | 676 | 273 | 74 | 0 | 24 |
| 5 | 5 | 50 | 1 | 6153 | 4007 | 2547 | 480 | 274 | 74 | 0 | 24 |
| 6 | 6 | 60 | 1 | 677 | 1518 | 964 | 599 | 396 | 74 | 0 | 28 |
| 7 | 6 | 60 | 0 | 9848 | 5281 | 3372 | 963 | 396 | 74 | 0 | 29 |
| 8 | 7 | 62 | 0 | 6009 | 1289 | 1218 | 744 | 408 | 74 | 0 | 29 |
| 9 | 7 | 62 | 0 | 9924 | 4303 | 3381 | 776 | 408 | 74 | 0 | 29 |
| 10 | 7 | 62 | 0 | 14354 | 6031 | 6421 | 824 | 436 | 76 | 0 | 29 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 2723 | 1970 | 693 | 318 | 121 | 62 | 0 | 11 |
| 2 | 3 | 45 | 11 | 13257 | 1323 | 865 | 624 | 218 | 63 | 0 | 19 |
| 3 | 3 | 51 | 2 | 8294 | 1716 | 1804 | 172 | 277 | 73 | 0 | 25 |
| 4 | 4 | 53 | 0 | 4004 | 2368 | 2328 | 63 | 288 | 69 | 0 | 27 |
| 5 | 5 | 62 | 5 | 3898 | 3320 | 1754 | 110 | 328 | 72 | 0 | 28 |
| 6 | 6 | 64 | 3 | 6134 | 3207 | 1648 | 126 | 341 | 68 | 0 | 29 |
| 7 | 6 | 64 | 3 | 9446 | 6620 | 2474 | 122 | 364 | 75 | 0 | 29 |
| 8 | 6 | 64 | 3 | 9085 | 6502 | 4614 | 116 | 364 | 71 | 0 | 29 |
| 9 | 7 | 66 | 5 | 7389 | 5201 | 2274 | 123 | 376 | 74 | 0 | 29 |
| 10 | 7 | 66 | 5 | 5416 | 6195 | 3296 | 194 | 376 | 74 | 0 | 29 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 5 | 2471 | 923 | 1435 | 190 | 181 | 62 | 0 | 15 |
| 2 | 3 | 45 | 7 | 4615 | 428 | 260 | 363 | 233 | 62 | 0 | 19 |
| 3 | 5 | 50 | 8 | 1750 | 747 | 267 | 422 | 257 | 66 | 0 | 20 |
| 4 | 5 | 58 | 8 | 5007 | 3403 | 1727 | 404 | 361 | 67 | 0 | 23 |
| 5 | 6 | 60 | 5 | 251 | 2897 | 1382 | 544 | 374 | 72 | 0 | 25 |
| 6 | 6 | 68 | 0 | 1099 | 5130 | 2815 | 138 | 517 | 72 | 0 | 29 |
| 7 | 7 | 78 | 0 | 3769 | 800 | 817 | 72 | 644 | 76 | 0 | 32 |
| 8 | 7 | 78 | 0 | 13056 | 5237 | 5381 | 142 | 644 | 76 | 0 | 32 |
| 9 | 8 | 81 | 4 | 5067 | 2078 | 1465 | 64 | 656 | 75 | 0 | 32 |
| 10 | 8 | 81 | 3 | 23484 | 5843 | 4790 | 197 | 656 | 75 | 0 | 32 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 6904 | 226 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 8738 | 1864 | 1481 | 422 | 234 | 73 | 0 | 21 |
| 3 | 4 | 53 | 5 | 2730 | 1172 | 865 | 263 | 277 | 76 | 0 | 27 |
| 4 | 4 | 53 | 5 | 4470 | 2633 | 1956 | 361 | 277 | 75 | 0 | 27 |
| 5 | 4 | 53 | 5 | 4757 | 2979 | 1835 | 302 | 297 | 72 | 0 | 27 |
| 6 | 5 | 56 | 3 | 2884 | 1761 | 1891 | 258 | 307 | 75 | 0 | 28 |
| 7 | 5 | 56 | 3 | 6563 | 2049 | 2014 | 76 | 307 | 71 | 0 | 28 |
| 8 | 5 | 56 | 3 | 5905 | 3749 | 2382 | 72 | 307 | 75 | 0 | 28 |
| 9 | 5 | 64 | 7 | 6806 | 2716 | 2460 | 92 | 445 | 71 | 0 | 30 |
| 10 | 6 | 66 | 0 | 1886 | 2912 | 2626 | 229 | 459 | 77 | 0 | 33 |

## The lodge, the chapel and the settlement

- seed 7, normal: crates 98, crate stone 12667, crate planks 4679, crate tools 1051, keystones 1, asks settlement 5, spearmen 8, guards sent 2, wolf hours 0, game % 92, forest % 100, lodge fish 5079.8, lodge coins 3628.5, settlement folk 90, settlement mood 65, settlement day 6.6, settlement held 1, settlement plundered 1, heirs 0, soldiers 3
- seed 42, normal: crates 99, crate planks 6479, crate stone 7252, crate tools 1742, spearmen 9, asks settlement 6, guards sent 2, keystones 1, wolf hours 0, game % 92, forest % 100, lodge fish 5571.6, lodge coins 3979.7, settlement folk 19, settlement mood 60, settlement day 5.9, settlement held 1, settlement plundered 1, heirs 0, soldiers 5
- seed 7, easy: asks settlement 6, wolf hours 0, game % 92, forest % 100, lodge fish 5022.8, lodge coins 3587.7, settlement folk 58, settlement mood 60, settlement day 6.3, settlement plundered 2, heirs 0, soldiers 0
- seed 7, hard: crates 80, crate planks 4314, crate stone 9968, crate tools 845, asks settlement 7, wolf hours 0, game % 92, forest % 100, lodge fish 4787.2, lodge coins 3419.4, settlement folk 41, settlement mood 55, settlement day 6.1, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: crates 55, crate planks 2763, crate stone 5272, crate tools 878, asks settlement 8, spearmen 12, guards sent 1, keystones 1, wolf hours 0, game % 88, forest % 100, lodge fish 5107.8, lodge coins 3648.4, settlement folk 10, settlement mood 64, settlement day 5.5, settlement held 1, heirs 0, soldiers 4
- seed 1234, normal: asks wedding 4, chapel coins 165, asks favour 11, asks baby 5, crates 71, crate stone 8178, crate tools 1342, crate planks 3309, asks trade 2, keystones 1, wolf hours 0, game % 90, forest % 100, lodge fish 5233.9, lodge coins 3738.5, heirs 2, soldiers 0
