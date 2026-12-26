# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 4.5, 5: 4.6, 6: 5.5, 7: 7.1, 8: 8.5 | 205 | 18090 | 1392 | 0 | 28 | 0 | store too small 73, wood 72, ready 50, planks 18, stone 16, tools 7, coins 4 | raid 8, flood 2, fire 3 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 2.4, 5: 5, 6: 5.5, 7: 7.4, 8: 7.8, 9: 8.9 | 239 | 27871 | 1942 | 0 | 28 | 0 | wood 81, ready 75, store too small 35, stone 26, planks 20, coins 2, tools 1 | raid 7, flood 1, fire 6 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 2.1, 4: 6.7, 5: 7.4, 6: 8.9 | 211 | 75165 | 1763 | 0 | 24 | 0 | ready 170, wood 32, stone 22, planks 16 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 5.2, 5: 6.4, 6: 8.2, 7: 8.6, 8: 9.1 | 197 | 7753 | 1268 | 0 | 25 | 0 | ready 100, wood 40, coins 38, stone 21, planks 19, tools 19, store too small 3 | raid 7, flood 2, fire 5 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 3.1, 5: 3.5, 6: 4.3, 7: 9.7, 8: 10 | 331 | 81813 | 3286 | 0 | 29 | 0 | wood 82, ready 78, stone 40, coins 29, planks 8, tools 2, store too small 1 | raid 9, fire 4, sickness 1, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 2.1, 4: 3.7, 5: 3.8, 6: 8.6, 7: 9.2 | 263 | 14124 | 2329 | 0 | 24 | 0 | ready 102, wood 100, coins 12, planks 11, tools 8, stone 7 | raid 13, flood 5, fire 1 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10033 | 1173 | 1147 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25298 | 1425 | 1207 | 117 | 218 | 82 | 0 | 19 |
| 3 | 3 | 45 | 5 | 33637 | 1760 | 1652 | 216 | 273 | 86 | 0 | 23 |
| 4 | 3 | 45 | 4 | 29798 | 1873 | 1749 | 190 | 282 | 87 | 0 | 25 |
| 5 | 5 | 72 | 7 | 6488 | 1473 | 1337 | 120 | 481 | 94 | 0 | 33 |
| 6 | 6 | 101 | 8 | 1389 | 3745 | 3727 | 217 | 710 | 93 | 0 | 33 |
| 7 | 6 | 150 | 9 | 6014 | 5690 | 4976 | 199 | 1044 | 97 | 0 | 33 |
| 8 | 7 | 170 | 5 | 17577 | 6419 | 6522 | 145 | 1193 | 95 | 0 | 33 |
| 9 | 8 | 193 | 9 | 2819 | 3066 | 11208 | 749 | 1317 | 97 | 0 | 35 |
| 10 | 8 | 205 | 4 | 18090 | 8284 | 14900 | 526 | 1392 | 94 | 0 | 36 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9371 | 970 | 1475 | 115 | 165 | 74 | 0 | 15 |
| 2 | 3 | 45 | 5 | 25453 | 1863 | 1682 | 487 | 254 | 83 | 0 | 23 |
| 3 | 4 | 55 | 8 | 23252 | 3066 | 2735 | 83 | 420 | 89 | 0 | 28 |
| 4 | 4 | 55 | 0 | 28422 | 3184 | 2636 | 111 | 489 | 100 | 0 | 33 |
| 5 | 4 | 55 | 0 | 31463 | 807 | 151 | 92 | 501 | 100 | 0 | 34 |
| 6 | 6 | 89 | 7 | 3360 | 4487 | 2304 | 790 | 775 | 100 | 0 | 42 |
| 7 | 6 | 146 | 3 | 21609 | 5672 | 7139 | 1363 | 1195 | 100 | 0 | 42 |
| 8 | 8 | 187 | 1 | 4933 | 1830 | 4347 | 919 | 1518 | 100 | 0 | 42 |
| 9 | 9 | 212 | 2 | 9472 | 4439 | 7650 | 1027 | 1674 | 100 | 0 | 44 |
| 10 | 9 | 239 | 0 | 27871 | 12892 | 21323 | 1807 | 1942 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13253 | 1087 | 716 | 0 | 164 | 59 | 0 | 13 |
| 2 | 2 | 36 | 3 | 27664 | 993 | 1730 | 522 | 195 | 72 | 0 | 19 |
| 3 | 3 | 45 | 0 | 39762 | 1664 | 1107 | 682 | 241 | 86 | 0 | 24 |
| 4 | 3 | 51 | 1 | 52641 | 1731 | 2002 | 551 | 297 | 82 | 0 | 26 |
| 5 | 3 | 57 | 3 | 77254 | 2502 | 2556 | 51 | 348 | 90 | 0 | 31 |
| 6 | 3 | 57 | 2 | 114936 | 4079 | 4103 | 38 | 348 | 86 | 0 | 32 |
| 7 | 4 | 59 | 0 | 121433 | 4488 | 3486 | 59 | 395 | 92 | 0 | 34 |
| 8 | 5 | 94 | 0 | 99442 | 4153 | 6505 | 45 | 662 | 89 | 0 | 37 |
| 9 | 6 | 170 | 11 | 75403 | 8561 | 5513 | 0 | 1199 | 97 | 0 | 41 |
| 10 | 6 | 211 | 9 | 75165 | 5962 | 8306 | 56 | 1763 | 100 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5319 | 1935 | 845 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25577 | 2099 | 1650 | 197 | 197 | 72 | 0 | 17 |
| 3 | 3 | 45 | 10 | 41132 | 1473 | 1510 | 238 | 242 | 79 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49983 | 1801 | 932 | 387 | 242 | 80 | 0 | 23 |
| 5 | 3 | 51 | 0 | 50835 | 2376 | 1274 | 144 | 336 | 88 | 0 | 32 |
| 6 | 4 | 59 | 5 | 28508 | 3248 | 3152 | 104 | 388 | 87 | 0 | 33 |
| 7 | 5 | 78 | 3 | 6700 | 3583 | 3619 | 87 | 484 | 92 | 0 | 33 |
| 8 | 5 | 134 | 9 | 11796 | 5152 | 5710 | 0 | 806 | 84 | 0 | 35 |
| 9 | 7 | 175 | 6 | 12155 | 9391 | 9110 | 164 | 1144 | 94 | 0 | 36 |
| 10 | 8 | 197 | 3 | 7753 | 13244 | 10656 | 98 | 1268 | 91 | 0 | 36 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 1709 | 264 | 1484 | 0 | 160 | 67 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8792 | 1042 | 2100 | 170 | 194 | 76 | 0 | 20 |
| 3 | 3 | 57 | 8 | 12632 | 1846 | 1529 | 310 | 289 | 83 | 0 | 28 |
| 4 | 5 | 70 | 5 | 7384 | 3320 | 1919 | 46 | 397 | 90 | 0 | 34 |
| 5 | 6 | 128 | 1 | 1788 | 4966 | 4769 | 0 | 709 | 86 | 0 | 41 |
| 6 | 6 | 188 | 1 | 16053 | 5403 | 7872 | 0 | 1149 | 89 | 0 | 41 |
| 7 | 6 | 252 | 8 | 2876 | 6157 | 1644 | 336 | 2063 | 94 | 0 | 44 |
| 8 | 6 | 280 | 7 | 35167 | 7049 | 7117 | 345 | 2595 | 95 | 0 | 47 |
| 9 | 6 | 296 | 7 | 94906 | 10403 | 8760 | 153 | 2896 | 98 | 0 | 52 |
| 10 | 8 | 331 | 7 | 81813 | 3272 | 8003 | 351 | 3286 | 100 | 0 | 53 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9885 | 647 | 769 | 19 | 161 | 67 | 0 | 17 |
| 2 | 2 | 36 | 3 | 23163 | 902 | 2983 | 695 | 196 | 76 | 0 | 21 |
| 3 | 3 | 57 | 13 | 38232 | 1933 | 1925 | 120 | 301 | 85 | 0 | 28 |
| 4 | 5 | 62 | 5 | 2531 | 1074 | 2117 | 94 | 347 | 92 | 0 | 33 |
| 5 | 5 | 103 | 1 | 7936 | 4013 | 4640 | 0 | 619 | 87 | 0 | 40 |
| 6 | 5 | 174 | 9 | 40038 | 3999 | 7692 | 143 | 1067 | 95 | 0 | 40 |
| 7 | 5 | 210 | 8 | 60382 | 4781 | 7940 | 135 | 1575 | 89 | 0 | 42 |
| 8 | 5 | 211 | 4 | 78363 | 5353 | 8242 | 0 | 1654 | 92 | 0 | 42 |
| 9 | 6 | 232 | 5 | 4480 | 5074 | 9941 | 255 | 2093 | 91 | 0 | 44 |
| 10 | 7 | 263 | 10 | 14124 | 5495 | 11284 | 326 | 2329 | 100 | 0 | 44 |

## The lodge, the chapel and the settlement

- seed 7, normal: perks 15, finds 580, find coins 27952, baskets 4, mine trips 10, mine coins 2373, favours 196, favour coins 41669, wagers 52, bounty coins 24300, bounties lost 13, friends 6, bounties won 17, wagers won 14, wagers lost 37, crates 104, crate planks 6364, crate stone 13648, asks wedding 4, chapel coins 50, asks baby 5, parties 35, rescued 12, jobs 5, animal homes 2, crate tools 2648, keystones 3, river journeys 3, asks favour 4, settlement buildings 22, asks settlement 5, asks trade 2, wolf hours 0, game % 85, forest % 82, lodge fish 5777.7, lodge coins 4127, settlement folk 295, settlement mood 69, settlement day 6.8, settlement plundered 1, heirs 2, soldiers 0
- seed 42, normal: perks 17, finds 580, find coins 29408, baskets 4, mine trips 10, mine coins 2352, favours 249, favour coins 46857, wagers 52, friends 6, bounty coins 29810, bounties won 17, wagers won 25, bounties lost 13, wagers lost 26, parties 40, rescued 12, jobs 2, animal homes 2, crates 123, crate planks 9411, crate stone 17560, asks wedding 4, chapel coins -320, asks baby 9, river journeys 5, asks favour 13, crate tools 2700, keystones 4, settlement buildings 22, asks settlement 6, asks trade 2, wolf hours 0, game % 70, forest % 86, lodge fish 7435, lodge coins 5310.7, settlement folk 152, settlement mood 76, settlement day 5.7, settlement plundered 2, heirs 2, soldiers 0
- seed 7, easy: perks 18, finds 554, find coins 20992, baskets 4, mine trips 9, mine coins 1343, favours 334, favour coins 65514, wagers 48, friends 8, bounty coins 12750, bounties lost 12, wagers lost 22, bounties won 15, wagers won 26, crates 94, crate planks 6108, asks wedding 4, chapel coins -155, crate stone 15650, asks baby 4, parties 29, rescued 8, jobs 10, asks favour 4, crate tools 850, animal homes 2, river journeys 1, asks trade 2, keystones 1, wolf hours 0, game % 83, forest % 78, lodge fish 4762.1, lodge coins 3401.5, heirs 2, soldiers 0
- seed 7, hard: perks 15, finds 574, find coins 23648, baskets 4, mine trips 8, mine coins 1675, favours 239, favour coins 53168, wagers 44, bounty coins 15770, bounties lost 10, wagers lost 29, bounties won 14, friends 7, wagers won 14, crates 71, crate planks 4751, crate stone 11771, asks wedding 4, chapel coins 415, asks baby 4, parties 35, rescued 12, jobs 5, river journeys 2, crate tools 1082, asks favour 4, keystones 3, asks trade 2, settlement buildings 11, asks settlement 3, wolf hours 0, game % 85, forest % 82, lodge fish 4507.4, lodge coins 3219.6, settlement folk 62, settlement mood 74, settlement day 8.8, heirs 2, soldiers 0
- seed 99, normal: perks 16, finds 584, find coins 27160, baskets 4, mine trips 8, mine coins 2015, favours 259, favour coins 61144, wagers 44, bounty coins 21970, bounties lost 9, bounties won 15, wagers lost 28, friends 13, parties 34, crates 90, crate planks 5780, crate stone 18090, rescued 12, wagers won 16, crate tools 2448, jobs 3, animal homes 2, keystones 3, river journeys 3, settlement buildings 14, asks settlement 5, spearmen 8, guards sent 1, asks wedding 2, chapel coins -360, asks baby 3, asks favour 1, wolf hours 0, game % 54, forest % 88, lodge fish 8565.8, lodge coins 6118.4, settlement folk 70, settlement mood 88, settlement day 6.8, heirs 0, soldiers 6
- seed 1234, normal: perks 15, finds 554, find coins 24704, baskets 4, mine trips 9, mine coins 2657, favours 225, favour coins 48167, wagers 50, bounty coins 22070, bounties won 19, wagers lost 32, bounties lost 8, friends 10, wagers won 17, crates 98, crate stone 15386, crate planks 6308, asks wedding 4, chapel coins 45, parties 26, asks favour 9, rescued 12, jobs 5, asks baby 5, crate tools 2154, animal homes 2, river journeys 4, asks trade 2, keystones 2, settlement buildings 14, asks settlement 2, wolf hours 0, game % 88, forest % 83, lodge fish 4949.4, lodge coins 3535.3, settlement folk 71, settlement mood 57, settlement day 8.6, settlement plundered 1, heirs 2, soldiers 0
