# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 4.5, 5: 4.6, 6: 5.4, 7: 7.3, 8: 9.2 | 217 | 18158 | 1941 | 0 | 28 | 0 | wood 75, store too small 64, ready 50, planks 17, stone 16, coins 11, tools 7 | raid 7, flood 2, fire 5, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 2.4, 5: 5, 6: 5.3, 7: 7.5, 8: 8.3, 9: 9.6 | 267 | 27621 | 2869 | 0 | 28 | 0 | ready 73, wood 59, stone 43, store too small 38, planks 18, coins 9 | fire 13, raid 7, flood 1 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 2.1, 4: 6.7, 5: 7.4, 6: 8.9 | 211 | 52444 | 1763 | 0 | 25 | 0 | ready 168, wood 34, stone 22, planks 16 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 5.2, 5: 6.4, 6: 8.2, 7: 8.5, 8: 9.8 | 202 | 19993 | 1304 | 0 | 27 | 0 | ready 100, wood 44, coins 38, stone 20, planks 20, tools 13, store too small 5 | raid 7, flood 2, fire 6 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 3.1, 5: 3.5, 6: 4.5, 7: 7.8, 8: 8.7, 9: 9.9 | 360 | 4507 | 3132 | 0 | 25 | 0 | wood 93, ready 43, stone 42, coins 42, tools 7, store too small 7, planks 6 | raid 10, fire 6, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 2.1, 4: 3.7, 5: 3.8, 6: 6.9, 7: 7, 8: 8.3, 9: 9.5 | 260 | 26935 | 1820 | 0 | 25 | 0 | wood 136, ready 65, planks 12, tools 8, stone 7, store too small 7, coins 5 | raid 12, flood 5, fire 2 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10034 | 1173 | 1148 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25309 | 1425 | 1208 | 117 | 218 | 82 | 0 | 19 |
| 3 | 3 | 45 | 5 | 33648 | 1760 | 1652 | 217 | 273 | 86 | 0 | 23 |
| 4 | 3 | 45 | 4 | 29809 | 1872 | 1749 | 190 | 282 | 87 | 0 | 25 |
| 5 | 5 | 72 | 7 | 6499 | 1472 | 1337 | 144 | 481 | 94 | 0 | 33 |
| 6 | 6 | 101 | 8 | 2254 | 3821 | 3816 | 201 | 710 | 93 | 0 | 33 |
| 7 | 6 | 150 | 9 | 2748 | 5766 | 4710 | 154 | 1044 | 97 | 0 | 33 |
| 8 | 7 | 170 | 1 | 6444 | 2912 | 7907 | 247 | 1193 | 95 | 0 | 35 |
| 9 | 7 | 190 | 4 | 2122 | 7285 | 10179 | 982 | 1305 | 98 | 0 | 37 |
| 10 | 8 | 217 | 6 | 18158 | 9813 | 14894 | 170 | 1941 | 93 | 0 | 38 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9372 | 970 | 1477 | 115 | 165 | 74 | 0 | 15 |
| 2 | 3 | 45 | 5 | 25739 | 1865 | 1900 | 488 | 254 | 84 | 0 | 23 |
| 3 | 4 | 47 | 0 | 19737 | 2950 | 2636 | 67 | 315 | 92 | 0 | 27 |
| 4 | 4 | 63 | 8 | 31323 | 3595 | 2517 | 87 | 602 | 100 | 0 | 33 |
| 5 | 5 | 66 | 6 | 5687 | 4363 | 2274 | 112 | 624 | 100 | 0 | 35 |
| 6 | 6 | 88 | 4 | 6267 | 5420 | 2576 | 168 | 804 | 100 | 0 | 41 |
| 7 | 6 | 146 | 4 | 17057 | 6177 | 6825 | 119 | 1394 | 100 | 0 | 42 |
| 8 | 7 | 198 | 8 | 12999 | 6421 | 6793 | 0 | 1766 | 100 | 0 | 42 |
| 9 | 8 | 237 | 0 | 5664 | 10506 | 10702 | 21 | 2015 | 100 | 0 | 42 |
| 10 | 9 | 267 | 3 | 27621 | 4919 | 9648 | 0 | 2869 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13254 | 1088 | 717 | 0 | 164 | 59 | 0 | 13 |
| 2 | 2 | 36 | 3 | 27665 | 992 | 1730 | 522 | 195 | 72 | 0 | 19 |
| 3 | 3 | 45 | 0 | 39763 | 1664 | 1107 | 683 | 241 | 86 | 0 | 24 |
| 4 | 3 | 51 | 1 | 52642 | 1731 | 2002 | 551 | 297 | 82 | 0 | 26 |
| 5 | 3 | 57 | 3 | 77255 | 2502 | 2556 | 51 | 348 | 90 | 0 | 31 |
| 6 | 3 | 57 | 2 | 114937 | 4079 | 4103 | 39 | 348 | 86 | 0 | 32 |
| 7 | 4 | 59 | 0 | 121434 | 4488 | 3486 | 59 | 395 | 92 | 0 | 34 |
| 8 | 5 | 94 | 0 | 101014 | 4548 | 5846 | 29 | 662 | 89 | 0 | 37 |
| 9 | 6 | 162 | 1 | 78674 | 6977 | 5528 | 0 | 1155 | 97 | 0 | 41 |
| 10 | 6 | 211 | 10 | 52444 | 6055 | 8906 | 70 | 1763 | 100 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5320 | 1935 | 846 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25579 | 2099 | 1798 | 198 | 197 | 72 | 0 | 17 |
| 3 | 3 | 45 | 10 | 41133 | 1473 | 1511 | 238 | 242 | 79 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49984 | 1801 | 931 | 387 | 242 | 80 | 0 | 23 |
| 5 | 3 | 51 | 0 | 50836 | 2376 | 1274 | 144 | 336 | 88 | 0 | 32 |
| 6 | 4 | 59 | 5 | 28510 | 3248 | 3151 | 104 | 388 | 87 | 0 | 33 |
| 7 | 5 | 78 | 3 | 7452 | 3583 | 3619 | 131 | 484 | 92 | 0 | 33 |
| 8 | 5 | 134 | 9 | 10906 | 5091 | 5714 | 0 | 807 | 87 | 0 | 35 |
| 9 | 7 | 172 | 6 | 4105 | 9818 | 8109 | 99 | 1120 | 94 | 0 | 36 |
| 10 | 8 | 202 | 8 | 19993 | 2799 | 6426 | 233 | 1304 | 90 | 0 | 36 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 709 | 266 | 1158 | 0 | 160 | 67 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8821 | 1044 | 2100 | 170 | 194 | 76 | 0 | 20 |
| 3 | 3 | 57 | 8 | 12662 | 1848 | 1529 | 309 | 289 | 83 | 0 | 28 |
| 4 | 5 | 70 | 2 | 6448 | 3347 | 2572 | 136 | 397 | 90 | 0 | 34 |
| 5 | 6 | 120 | 3 | 5229 | 4345 | 4680 | 0 | 726 | 89 | 0 | 42 |
| 6 | 6 | 176 | 2 | 22564 | 6038 | 7092 | 0 | 1068 | 85 | 0 | 42 |
| 7 | 6 | 247 | 1 | 14379 | 8008 | 5741 | 131 | 1918 | 94 | 0 | 45 |
| 8 | 7 | 284 | 6 | 2987 | 6122 | 8324 | 221 | 2320 | 94 | 0 | 45 |
| 9 | 8 | 322 | 3 | 8940 | 2291 | 6752 | 215 | 2718 | 99 | 0 | 45 |
| 10 | 9 | 360 | 0 | 4507 | 3340 | 3649 | 279 | 3132 | 100 | 0 | 48 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9886 | 646 | 770 | 19 | 161 | 67 | 0 | 17 |
| 2 | 2 | 36 | 3 | 23164 | 902 | 2984 | 695 | 196 | 76 | 0 | 21 |
| 3 | 3 | 57 | 13 | 38234 | 1933 | 1926 | 120 | 301 | 85 | 0 | 28 |
| 4 | 5 | 62 | 5 | 2533 | 1073 | 2118 | 105 | 347 | 92 | 0 | 33 |
| 5 | 5 | 103 | 2 | 10855 | 4640 | 4624 | 0 | 619 | 87 | 0 | 40 |
| 6 | 5 | 171 | 6 | 35622 | 4103 | 9478 | 180 | 1057 | 95 | 0 | 41 |
| 7 | 7 | 200 | 5 | 6947 | 1832 | 4274 | 58 | 1379 | 90 | 0 | 42 |
| 8 | 7 | 232 | 3 | 10926 | 3197 | 16379 | 0 | 1702 | 96 | 0 | 42 |
| 9 | 8 | 258 | 6 | 18702 | 4486 | 17014 | 164 | 1806 | 96 | 0 | 42 |
| 10 | 9 | 260 | 0 | 26935 | 7035 | 20065 | 725 | 1820 | 100 | 0 | 42 |

## The lodge, the chapel and the settlement

- seed 7, normal: perks 15, finds 580, find coins 27568, baskets 4, mine trips 10, mine coins 2360, favours 205, favour coins 45422, wagers 51, bounty coins 24040, bounties lost 13, friends 7, bounties won 17, wagers won 15, wagers lost 36, crates 108, crate planks 6735, crate stone 14610, asks wedding 4, chapel coins 185, asks baby 5, parties 35, rescued 12, jobs 5, animal homes 2, crate tools 2769, keystones 3, river journeys 3, asks favour 4, settlement buildings 22, asks trade 2, asks settlement 5, wolf hours 0, game % 80, forest % 82, lodge fish 6104.2, lodge coins 4360.2, settlement folk 212, settlement mood 76, settlement day 7.1, settlement plundered 1, heirs 2, soldiers 0
- seed 42, normal: perks 17, finds 580, find coins 28936, baskets 4, mine trips 10, mine coins 2352, favours 243, favour coins 44433, wagers 52, friends 8, bounty coins 29810, bounties won 17, wagers won 21, bounties lost 13, wagers lost 30, parties 40, rescued 12, jobs 2, crates 124, crate planks 9981, crate stone 16355, animal homes 2, asks wedding 4, chapel coins -80, asks baby 9, river journeys 4, asks favour 13, crate tools 2204, keystones 4, settlement buildings 11, asks settlement 6, asks trade 2, wolf hours 0, game % 66, forest % 86, lodge fish 9076.9, lodge coins 6483.5, settlement folk 10, settlement mood 76, settlement day 5.9, settlement plundered 2, heirs 2, soldiers 0
- seed 7, easy: perks 18, finds 554, find coins 20992, baskets 4, mine trips 9, mine coins 1343, favours 330, favour coins 64870, wagers 48, friends 8, bounty coins 12750, bounties lost 12, wagers lost 25, bounties won 15, wagers won 23, crates 95, crate planks 6108, asks wedding 4, chapel coins -155, crate stone 15567, asks baby 4, parties 30, rescued 8, jobs 10, asks favour 4, crate tools 967, animal homes 2, river journeys 1, asks trade 2, keystones 1, wolf hours 0, game % 82, forest % 78, lodge fish 4763.5, lodge coins 3402.5, heirs 2, soldiers 0
- seed 7, hard: perks 15, finds 574, find coins 23352, baskets 4, mine trips 8, mine coins 1653, favours 244, favour coins 54010, wagers 44, bounty coins 15120, bounties lost 10, wagers lost 27, bounties won 14, friends 7, wagers won 16, crates 73, crate planks 4755, crate stone 12145, asks wedding 4, chapel coins 135, asks baby 4, parties 35, rescued 12, jobs 5, river journeys 2, crate tools 1114, asks favour 4, keystones 3, asks trade 2, settlement buildings 8, asks settlement 1, wolf hours 0, game % 81, forest % 82, lodge fish 4616.8, lodge coins 3297.7, settlement folk 39, settlement mood 68, settlement day 9.3, heirs 2, soldiers 0
- seed 99, normal: perks 15, finds 585, find coins 28688, baskets 4, mine trips 8, mine coins 2140, favours 187, favour coins 44977, wagers 44, bounty coins 23760, bounties lost 9, bounties won 15, wagers lost 25, friends 10, parties 34, crates 89, crate planks 7044, crate stone 14996, rescued 12, wagers won 18, jobs 4, crate tools 2578, animal homes 2, keystones 4, river journeys 3, settlement buildings 22, asks settlement 7, spearmen 6, wolf hours 0, game % 54, forest % 91, lodge fish 7781.7, lodge coins 5558.3, settlement folk 267, settlement mood 77, settlement day 6.3, settlement plundered 1, heirs 0, soldiers 5
- seed 1234, normal: perks 16, finds 554, find coins 27648, baskets 4, mine trips 9, mine coins 3028, favours 264, favour coins 65735, wagers 49, bounty coins 25470, bounties won 19, wagers lost 31, bounties lost 8, friends 8, wagers won 18, crates 111, crate stone 18828, crate planks 7429, asks wedding 4, chapel coins 95, parties 26, asks favour 9, rescued 12, jobs 6, asks baby 5, crate tools 2525, animal homes 2, river journeys 4, keystones 3, settlement buildings 22, asks settlement 5, asks trade 2, wolf hours 0, game % 88, forest % 84, lodge fish 4903.3, lodge coins 3502.3, settlement folk 295, settlement mood 76, settlement day 7, settlement plundered 1, heirs 2, soldiers 0
