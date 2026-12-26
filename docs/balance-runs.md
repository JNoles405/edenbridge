# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 4.5, 5: 4.6, 6: 5.5, 7: 6.9, 8: 9.5 | 217 | 2300 | 1477 | 0 | 28 | 0 | wood 76, store too small 65, ready 50, planks 18, stone 16, coins 8, tools 7 | raid 8, flood 2, fire 5, sickness 1 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 2.4, 5: 5, 6: 5.3, 7: 7.6, 8: 7.9, 9: 9.4 | 255 | 22906 | 2611 | 0 | 28 | 0 | ready 74, wood 63, store too small 48, stone 35, planks 17, coins 3 | raid 7, flood 1, fire 12 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 2.1, 4: 6.7, 5: 7.4, 6: 8.9 | 211 | 75167 | 1763 | 0 | 24 | 0 | ready 170, wood 32, stone 22, planks 16 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 5.2, 5: 6.4, 6: 8.2, 7: 8.6, 8: 9.1 | 197 | 7755 | 1268 | 0 | 25 | 0 | ready 99, wood 40, coins 38, stone 21, planks 20, tools 19, store too small 3 | raid 7, flood 2, fire 5 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 3.1, 5: 3.5, 6: 4.4, 7: 7.5, 8: 8.9, 9: 9.7 | 392 | 7439 | 3604 | 0 | 36 | 0 | wood 108, stone 46, ready 35, coins 28, planks 8, store too small 8, tools 7 | raid 9, fire 6, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 2.1, 4: 3.7, 5: 3.8, 6: 8.6, 7: 9.2 | 263 | 14126 | 2329 | 0 | 24 | 0 | ready 102, wood 100, coins 12, planks 11, tools 8, stone 7 | raid 13, flood 5, fire 1 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10034 | 1173 | 1148 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25309 | 1425 | 1208 | 117 | 218 | 82 | 0 | 19 |
| 3 | 3 | 45 | 5 | 33648 | 1760 | 1652 | 217 | 273 | 86 | 0 | 23 |
| 4 | 3 | 45 | 4 | 29809 | 1872 | 1749 | 190 | 282 | 87 | 0 | 25 |
| 5 | 5 | 72 | 7 | 6499 | 1472 | 1337 | 120 | 481 | 94 | 0 | 33 |
| 6 | 6 | 101 | 8 | 2149 | 3826 | 3768 | 287 | 710 | 93 | 0 | 33 |
| 7 | 7 | 152 | 10 | 4687 | 1805 | 3271 | 145 | 1056 | 97 | 0 | 33 |
| 8 | 7 | 170 | 5 | 5336 | 6495 | 6991 | 144 | 1193 | 95 | 0 | 35 |
| 9 | 7 | 194 | 2 | 9743 | 5080 | 10790 | 130 | 1344 | 98 | 0 | 36 |
| 10 | 8 | 217 | 1 | 2300 | 3128 | 10734 | 238 | 1477 | 94 | 0 | 38 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9372 | 970 | 1477 | 115 | 165 | 74 | 0 | 15 |
| 2 | 3 | 45 | 5 | 25739 | 1865 | 1900 | 488 | 254 | 84 | 0 | 23 |
| 3 | 4 | 47 | 0 | 19737 | 2950 | 2636 | 67 | 315 | 92 | 0 | 27 |
| 4 | 4 | 63 | 8 | 31323 | 3595 | 2517 | 87 | 602 | 100 | 0 | 33 |
| 5 | 5 | 66 | 6 | 5687 | 4363 | 2274 | 106 | 624 | 100 | 0 | 35 |
| 6 | 6 | 88 | 5 | 7010 | 4182 | 2660 | 88 | 804 | 100 | 0 | 41 |
| 7 | 6 | 156 | 6 | 22824 | 6089 | 7008 | 169 | 1393 | 100 | 0 | 42 |
| 8 | 8 | 196 | 4 | 2328 | 2140 | 1122 | 0 | 1681 | 100 | 0 | 42 |
| 9 | 8 | 234 | 2 | 23748 | 5526 | 12683 | 200 | 2008 | 100 | 0 | 42 |
| 10 | 9 | 255 | 3 | 22906 | 8023 | 14411 | 0 | 2611 | 100 | 0 | 44 |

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
| 8 | 5 | 94 | 0 | 99443 | 4153 | 6505 | 46 | 662 | 89 | 0 | 37 |
| 9 | 6 | 170 | 11 | 75405 | 8561 | 5513 | 0 | 1199 | 97 | 0 | 41 |
| 10 | 6 | 211 | 9 | 75167 | 5962 | 8306 | 56 | 1763 | 100 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5320 | 1935 | 846 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25579 | 2099 | 1798 | 198 | 197 | 72 | 0 | 17 |
| 3 | 3 | 45 | 10 | 41133 | 1473 | 1511 | 238 | 242 | 79 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49984 | 1801 | 931 | 387 | 242 | 80 | 0 | 23 |
| 5 | 3 | 51 | 0 | 50836 | 2376 | 1274 | 144 | 336 | 88 | 0 | 32 |
| 6 | 4 | 59 | 5 | 28510 | 3248 | 3151 | 104 | 388 | 87 | 0 | 33 |
| 7 | 5 | 78 | 3 | 6702 | 3583 | 3619 | 87 | 484 | 92 | 0 | 33 |
| 8 | 5 | 134 | 9 | 11797 | 5152 | 5710 | 0 | 806 | 84 | 0 | 35 |
| 9 | 7 | 175 | 6 | 12157 | 9391 | 9110 | 164 | 1144 | 94 | 0 | 36 |
| 10 | 8 | 197 | 3 | 7755 | 13244 | 10656 | 98 | 1268 | 91 | 0 | 36 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 709 | 266 | 1158 | 0 | 160 | 67 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8821 | 1044 | 2100 | 170 | 194 | 76 | 0 | 20 |
| 3 | 3 | 57 | 8 | 12662 | 1848 | 1529 | 309 | 289 | 83 | 0 | 28 |
| 4 | 5 | 70 | 2 | 5413 | 3347 | 2572 | 103 | 397 | 90 | 0 | 34 |
| 5 | 6 | 128 | 3 | 1411 | 4316 | 3841 | 0 | 762 | 91 | 0 | 40 |
| 6 | 6 | 184 | 2 | 13576 | 7012 | 6142 | 159 | 1162 | 90 | 0 | 41 |
| 7 | 6 | 244 | 2 | 11086 | 6823 | 5606 | 313 | 1847 | 94 | 0 | 43 |
| 8 | 7 | 282 | 0 | 5558 | 9162 | 4461 | 62 | 2483 | 94 | 0 | 47 |
| 9 | 8 | 343 | 5 | 8100 | 1613 | 5071 | 0 | 3137 | 94 | 0 | 50 |
| 10 | 9 | 392 | 14 | 7439 | 5451 | 13252 | 252 | 3604 | 94 | 0 | 51 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9886 | 646 | 770 | 19 | 161 | 67 | 0 | 17 |
| 2 | 2 | 36 | 3 | 23164 | 902 | 2984 | 695 | 196 | 76 | 0 | 21 |
| 3 | 3 | 57 | 13 | 38234 | 1933 | 1926 | 120 | 301 | 85 | 0 | 28 |
| 4 | 5 | 62 | 5 | 2533 | 1073 | 2118 | 93 | 347 | 92 | 0 | 33 |
| 5 | 5 | 103 | 1 | 7937 | 4014 | 4640 | 0 | 619 | 87 | 0 | 40 |
| 6 | 5 | 174 | 9 | 40039 | 3999 | 7692 | 143 | 1067 | 95 | 0 | 40 |
| 7 | 5 | 210 | 8 | 60383 | 4781 | 7940 | 135 | 1575 | 89 | 0 | 42 |
| 8 | 5 | 211 | 4 | 78364 | 5353 | 8242 | 0 | 1654 | 92 | 0 | 42 |
| 9 | 6 | 232 | 5 | 4481 | 5074 | 9941 | 255 | 2093 | 91 | 0 | 44 |
| 10 | 7 | 263 | 10 | 14126 | 5496 | 11284 | 326 | 2329 | 100 | 0 | 44 |

## The lodge, the chapel and the settlement

- seed 7, normal: perks 15, finds 580, find coins 27552, baskets 4, mine trips 10, mine coins 2360, favours 191, favour coins 39180, wagers 52, bounty coins 24040, bounties lost 13, friends 6, bounties won 17, wagers won 16, wagers lost 36, crates 106, crate planks 6866, crate stone 14220, asks wedding 4, chapel coins 50, asks baby 5, parties 35, rescued 12, jobs 5, animal homes 2, crate tools 2764, keystones 3, river journeys 3, asks favour 4, settlement buildings 22, asks settlement 5, asks trade 2, wolf hours 0, game % 78, forest % 80, lodge fish 6547.1, lodge coins 4676.5, settlement folk 189, settlement mood 80, settlement day 6.8, settlement plundered 1, heirs 2, soldiers 0
- seed 42, normal: perks 17, finds 580, find coins 29144, baskets 4, mine trips 10, mine coins 2352, favours 232, favour coins 41763, wagers 52, friends 7, bounty coins 29810, bounties won 17, wagers won 22, bounties lost 13, wagers lost 29, parties 40, rescued 12, jobs 2, crates 117, crate planks 10014, crate stone 16129, animal homes 2, asks wedding 4, chapel coins -70, asks baby 9, river journeys 3, asks favour 13, crate tools 2334, keystones 4, settlement buildings 14, asks settlement 6, asks trade 2, wolf hours 0, game % 64, forest % 86, lodge fish 8921.1, lodge coins 6372.2, settlement folk 31, settlement mood 67, settlement day 5.8, settlement plundered 2, heirs 2, soldiers 0
- seed 7, easy: perks 18, finds 554, find coins 20992, baskets 4, mine trips 9, mine coins 1343, favours 334, favour coins 65514, wagers 48, friends 8, bounty coins 12750, bounties lost 12, wagers lost 22, bounties won 15, wagers won 26, crates 94, crate planks 6108, asks wedding 4, chapel coins -155, crate stone 15650, asks baby 4, parties 29, rescued 8, jobs 10, asks favour 4, crate tools 850, animal homes 2, river journeys 1, asks trade 2, keystones 1, wolf hours 0, game % 83, forest % 78, lodge fish 4762.1, lodge coins 3401.5, heirs 2, soldiers 0
- seed 7, hard: perks 15, finds 574, find coins 23648, baskets 4, mine trips 8, mine coins 1675, favours 239, favour coins 53168, wagers 44, bounty coins 15770, bounties lost 10, wagers lost 29, bounties won 14, friends 7, wagers won 14, crates 71, crate planks 4751, crate stone 11771, asks wedding 4, chapel coins 415, asks baby 4, parties 35, rescued 12, jobs 5, river journeys 2, crate tools 1082, asks favour 4, keystones 3, asks trade 2, settlement buildings 11, asks settlement 3, wolf hours 0, game % 85, forest % 82, lodge fish 4507.4, lodge coins 3219.6, settlement folk 62, settlement mood 74, settlement day 8.8, heirs 2, soldiers 0
- seed 99, normal: perks 16, finds 585, find coins 28856, baskets 4, mine trips 8, mine coins 2219, favours 187, favour coins 46368, wagers 44, bounty coins 23500, bounties lost 9, bounties won 15, wagers lost 24, friends 12, parties 34, crates 98, crate planks 8108, crate stone 18246, rescued 12, wagers won 19, jobs 4, crate tools 2721, animal homes 2, keystones 4, river journeys 3, settlement buildings 22, asks settlement 8, spearmen 9, guards sent 1, wolf hours 0, game % 52, forest % 91, lodge fish 8306.4, lodge coins 5933.2, settlement folk 238, settlement mood 87, settlement day 5.9, settlement held 1, heirs 0, soldiers 5
- seed 1234, normal: perks 15, finds 554, find coins 24704, baskets 4, mine trips 9, mine coins 2657, favours 225, favour coins 48167, wagers 50, bounty coins 22070, bounties won 19, wagers lost 32, bounties lost 8, friends 10, wagers won 17, crates 98, crate stone 15386, crate planks 6308, asks wedding 4, chapel coins 45, parties 26, asks favour 9, rescued 12, jobs 5, asks baby 5, crate tools 2154, animal homes 2, river journeys 4, asks trade 2, keystones 2, settlement buildings 14, asks settlement 2, wolf hours 0, game % 88, forest % 83, lodge fish 4949.4, lodge coins 3535.3, settlement folk 71, settlement mood 57, settlement day 8.6, settlement plundered 1, heirs 2, soldiers 0
