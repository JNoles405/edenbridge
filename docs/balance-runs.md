# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.8, 4: 2.5, 5: 4.7, 6: 6.6, 7: 8.5 | 70 | 12129 | 523 | 0 | 22 | 0 | wood 94, tools 59, stone 39, store too small 38, coins 9, planks 1 | flood 7, raid 18, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 1.8, 5: 3.1, 6: 4.5, 7: 9.2 | 68 | 6440 | 460 | 0 | 18 | 0 | wood 131, stone 72, coins 17, tools 9, ready 6, planks 5 | raid 21, flood 7, fire 1, sickness 1 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.2, 4: 3.3, 5: 3.6, 6: 5.3, 7: 7 | 62 | 21795 | 431 | 0 | 23 | 0 | store too small 74, tools 60, ready 50, stone 25, planks 20, wood 8, coins 3 | raid 15, flood 8, sickness 2 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2, 4: 3.3, 5: 4.3, 6: 6.7 | 66 | 10124 | 417 | 0 | 20 | 0 | tools 97, stone 59, wood 36, ready 27, coins 14, planks 7 | raid 19, flood 6, sickness 1 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 2.4, 5: 3.5, 6: 4.7, 7: 7, 8: 9.4 | 81 | 15090 | 659 | 0 | 23 | 0 | stone 124, wood 52, tools 16, store too small 16, ready 15, planks 11, coins 6 | raid 23, flood 4, sickness 1, fire 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.7, 4: 2.3, 5: 3.9, 6: 6, 7: 8.3 | 78 | 16710 | 665 | 0 | 23 | 0 | wood 86, stone 58, store too small 42, tools 23, ready 16, coins 8, planks 7 | raid 24, flood 10 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 818 | 224 | 1467 | 0 | 121 | 57 | 0 | 12 |
| 2 | 3 | 45 | 13 | 410 | 611 | 2180 | 288 | 214 | 64 | 0 | 17 |
| 3 | 4 | 47 | 6 | 4407 | 1193 | 982 | 163 | 246 | 67 | 0 | 20 |
| 4 | 4 | 47 | 6 | 4321 | 2245 | 1793 | 200 | 244 | 63 | 0 | 20 |
| 5 | 5 | 50 | 0 | 2239 | 1256 | 1405 | 376 | 258 | 69 | 0 | 22 |
| 6 | 5 | 66 | 10 | 6947 | 3825 | 5042 | 421 | 455 | 61 | 0 | 25 |
| 7 | 6 | 68 | 12 | 6871 | 1558 | 3811 | 195 | 468 | 65 | 0 | 25 |
| 8 | 6 | 68 | 0 | 10361 | 4972 | 5683 | 287 | 511 | 66 | 0 | 27 |
| 9 | 7 | 70 | 2 | 2941 | 5307 | 4738 | 519 | 524 | 70 | 0 | 27 |
| 10 | 7 | 70 | 2 | 12129 | 6497 | 6366 | 336 | 523 | 66 | 0 | 27 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 7 | 3756 | 870 | 1756 | 378 | 151 | 60 | 0 | 13 |
| 2 | 4 | 47 | 8 | 1657 | 581 | 902 | 927 | 230 | 66 | 0 | 21 |
| 3 | 4 | 47 | 4 | 4059 | 2534 | 2308 | 621 | 259 | 72 | 0 | 22 |
| 4 | 5 | 58 | 7 | 5861 | 3347 | 1855 | 610 | 376 | 71 | 0 | 25 |
| 5 | 6 | 60 | 4 | 1858 | 2234 | 1289 | 471 | 388 | 68 | 0 | 26 |
| 6 | 6 | 60 | 4 | 4650 | 3365 | 2855 | 495 | 416 | 74 | 0 | 26 |
| 7 | 6 | 60 | 0 | 4750 | 4028 | 3130 | 405 | 417 | 79 | 0 | 27 |
| 8 | 6 | 60 | 0 | 10412 | 4233 | 3707 | 253 | 416 | 75 | 0 | 27 |
| 9 | 6 | 66 | 4 | 8901 | 6225 | 4076 | 268 | 448 | 74 | 0 | 30 |
| 10 | 7 | 68 | 1 | 6440 | 3617 | 4286 | 356 | 460 | 75 | 0 | 31 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 12115 | 1042 | 883 | 0 | 122 | 60 | 0 | 13 |
| 2 | 2 | 42 | 9 | 25922 | 2213 | 2786 | 341 | 212 | 62 | 0 | 18 |
| 3 | 3 | 45 | 5 | 39578 | 2319 | 2156 | 403 | 251 | 73 | 0 | 22 |
| 4 | 5 | 50 | 2 | 7210 | 2365 | 1065 | 639 | 274 | 74 | 0 | 24 |
| 5 | 5 | 58 | 5 | 6845 | 3939 | 1927 | 476 | 378 | 73 | 0 | 26 |
| 6 | 6 | 60 | 7 | 6114 | 2913 | 1508 | 413 | 391 | 72 | 0 | 26 |
| 7 | 7 | 62 | 1 | 2132 | 2159 | 696 | 1014 | 431 | 76 | 0 | 28 |
| 8 | 7 | 62 | 1 | 9110 | 4295 | 3065 | 686 | 431 | 76 | 0 | 28 |
| 9 | 7 | 62 | 1 | 13324 | 6065 | 8226 | 651 | 431 | 76 | 0 | 28 |
| 10 | 7 | 62 | 1 | 21795 | 8873 | 8455 | 710 | 431 | 76 | 0 | 28 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 2723 | 1970 | 693 | 318 | 121 | 62 | 0 | 11 |
| 2 | 3 | 45 | 11 | 13257 | 1323 | 865 | 624 | 218 | 63 | 0 | 19 |
| 3 | 3 | 51 | 4 | 8469 | 1716 | 1823 | 267 | 277 | 72 | 0 | 24 |
| 4 | 4 | 53 | 2 | 3655 | 2243 | 1811 | 282 | 288 | 69 | 0 | 25 |
| 5 | 5 | 64 | 9 | 2486 | 3771 | 1438 | 299 | 404 | 70 | 0 | 27 |
| 6 | 5 | 64 | 4 | 6773 | 4046 | 2227 | 183 | 405 | 68 | 0 | 28 |
| 7 | 6 | 66 | 6 | 4189 | 2739 | 1402 | 290 | 417 | 71 | 0 | 28 |
| 8 | 6 | 66 | 6 | 9588 | 4665 | 2109 | 241 | 417 | 67 | 0 | 28 |
| 9 | 6 | 66 | 6 | 7093 | 6872 | 4899 | 415 | 418 | 71 | 0 | 28 |
| 10 | 6 | 66 | 6 | 10124 | 5875 | 3201 | 217 | 417 | 67 | 0 | 28 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 5 | 2471 | 923 | 1435 | 190 | 181 | 62 | 0 | 15 |
| 2 | 3 | 45 | 9 | 7119 | 2035 | 1620 | 363 | 233 | 61 | 0 | 18 |
| 3 | 4 | 47 | 6 | 4604 | 3197 | 1427 | 360 | 247 | 63 | 0 | 20 |
| 4 | 5 | 50 | 0 | 3991 | 3695 | 1147 | 450 | 259 | 73 | 0 | 23 |
| 5 | 6 | 60 | 0 | 5134 | 4256 | 1678 | 365 | 376 | 73 | 0 | 28 |
| 6 | 6 | 68 | 7 | 8714 | 7108 | 4041 | 156 | 519 | 70 | 0 | 29 |
| 7 | 6 | 76 | 7 | 858 | 1440 | 471 | 122 | 635 | 75 | 0 | 31 |
| 8 | 7 | 78 | 4 | 13403 | 6631 | 4258 | 71 | 647 | 75 | 0 | 32 |
| 9 | 7 | 78 | 4 | 13688 | 9507 | 7864 | 97 | 647 | 75 | 0 | 32 |
| 10 | 8 | 81 | 7 | 15090 | 4603 | 4369 | 180 | 659 | 75 | 0 | 32 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 6904 | 226 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 3 | 45 | 7 | 8738 | 1864 | 1481 | 422 | 234 | 73 | 0 | 21 |
| 3 | 4 | 47 | 0 | 3956 | 1718 | 1404 | 347 | 246 | 75 | 0 | 25 |
| 4 | 5 | 58 | 5 | 1187 | 974 | 455 | 305 | 362 | 73 | 0 | 28 |
| 5 | 5 | 66 | 0 | 4441 | 3256 | 1104 | 134 | 487 | 70 | 0 | 30 |
| 6 | 5 | 74 | 8 | 912 | 33 | 92 | 241 | 592 | 72 | 0 | 31 |
| 7 | 6 | 76 | 0 | 4127 | 3288 | 4147 | 235 | 653 | 72 | 0 | 33 |
| 8 | 6 | 76 | 0 | 8804 | 4889 | 5404 | 195 | 653 | 76 | 0 | 33 |
| 9 | 7 | 78 | 2 | 14298 | 2924 | 4423 | 198 | 665 | 72 | 0 | 33 |
| 10 | 7 | 78 | 2 | 16710 | 3519 | 4311 | 127 | 665 | 76 | 0 | 33 |

## The lodge, the chapel and the settlement

- seed 7, normal: asks settlement 5, spearmen 9, guards sent 2, wolf hours 0, game % 92, forest % 100, lodge fish 5079.8, lodge coins 3628.5, settlement folk 40, settlement mood 64, settlement day 6.9, settlement held 1, heirs 0, soldiers 0
- seed 42, normal: asks settlement 5, wolf hours 0, game % 92, forest % 100, lodge fish 5571.6, lodge coins 3979.7, settlement folk 40, settlement mood 54, settlement day 6.1, settlement plundered 2, heirs 0, soldiers 0
- seed 7, easy: asks settlement 7, wolf hours 0, game % 92, forest % 100, lodge fish 5022.8, lodge coins 3587.7, settlement folk 90, settlement mood 66, settlement day 5.8, settlement plundered 2, heirs 0, soldiers 0
- seed 7, hard: asks settlement 5, wolf hours 0, game % 92, forest % 100, lodge fish 4787.2, lodge coins 3419.4, settlement folk 40, settlement mood 68, settlement day 7.1, settlement plundered 1, heirs 0, soldiers 0
- seed 99, normal: asks wedding 4, chapel coins -120, asks baby 8, asks favour 14, asks settlement 7, asks trade 2, spearmen 11, guards sent 1, wolf hours 0, game % 88, forest % 100, lodge fish 5107.8, lodge coins 3648.4, settlement folk 14, settlement mood 75, settlement day 6, heirs 2, soldiers 4
- seed 1234, normal: asks settlement 5, wolf hours 0, game % 90, forest % 100, lodge fish 5233.9, lodge coins 3738.5, settlement folk 40, settlement mood 79, settlement day 7.3, settlement plundered 1, heirs 0, soldiers 0
