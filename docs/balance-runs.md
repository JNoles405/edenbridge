# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 4.3, 6: 4.9, 7: 6.6, 8: 6.9, 9: 9.5 | 201 | 29355 | 1416 | 0 | 28 | 0 | tools 73, wood 59, ready 36, stone 25, planks 17, store too small 17, coins 13 | fire 8, raid 7, flood 1 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 4.3, 5: 4.5, 6: 8, 7: 8.8, 8: 9.6 | 286 | 4541 | 2532 | 0 | 28 | 0 | ready 110, wood 43, stone 32, coins 21, planks 15, store too small 13, tools 6 | raid 8, flood 1, fire 8 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 4.5, 5: 7.2, 6: 8.4, 7: 8.6, 8: 9, 9: 9.8 | 209 | 11118 | 1686 | 0 | 26 | 0 | ready 157, coins 29, wood 26, stone 20, planks 4, store too small 3, tools 1 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 5.2, 5: 7.5, 6: 7.8, 7: 9, 8: 10 | 182 | 3523 | 1213 | 0 | 26 | 0 | ready 128, stone 33, wood 32, tools 18, coins 16, store too small 8, planks 5 | raid 6, flood 2, fire 9 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 3.3, 5: 4.8, 6: 7.7, 7: 7.8, 8: 8.8, 9: 9.5 | 273 | 20671 | 2322 | 0 | 28 | 0 | ready 103, wood 82, planks 19, stone 14, tools 8, store too small 8, coins 6 | raid 9, fire 4, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2.7, 5: 4, 6: 6.4, 7: 6.8, 8: 7.8, 9: 8.6, 10: 9.9 | 278 | 15099 | 1836 | 0 | 28 | 0 | ready 98, wood 76, coins 29, store too small 22, stone 8, planks 6, tools 1 | flood 4, raid 8, fire 1 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 9112 | 1233 | 1357 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 32184 | 1763 | 1716 | 127 | 207 | 83 | 0 | 19 |
| 3 | 4 | 41 | 4 | 43391 | 1998 | 1637 | 17 | 219 | 88 | 0 | 20 |
| 4 | 4 | 41 | 0 | 18887 | 3464 | 2926 | 22 | 237 | 86 | 0 | 23 |
| 5 | 6 | 76 | 4 | 3276 | 1677 | 1334 | 127 | 444 | 92 | 0 | 29 |
| 6 | 6 | 124 | 7 | 1485 | 6444 | 5531 | 133 | 730 | 87 | 0 | 31 |
| 7 | 8 | 149 | 2 | 4507 | 1105 | 963 | 363 | 950 | 95 | 0 | 32 |
| 8 | 8 | 149 | 0 | 14313 | 11280 | 5239 | 305 | 948 | 90 | 0 | 36 |
| 9 | 8 | 170 | 2 | 23604 | 13570 | 13174 | 688 | 1190 | 94 | 0 | 38 |
| 10 | 9 | 201 | 0 | 29355 | 1935 | 5988 | 387 | 1416 | 90 | 0 | 39 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 18712 | 1641 | 1580 | 249 | 238 | 85 | 0 | 23 |
| 3 | 3 | 51 | 1 | 35606 | 1642 | 1957 | 69 | 359 | 100 | 0 | 30 |
| 4 | 3 | 63 | 10 | 48985 | 1618 | 3453 | 149 | 428 | 100 | 0 | 33 |
| 5 | 5 | 76 | 9 | 11205 | 5079 | 4037 | 212 | 534 | 100 | 0 | 37 |
| 6 | 5 | 119 | 7 | 13748 | 4365 | 5688 | 317 | 814 | 100 | 0 | 42 |
| 7 | 5 | 182 | 7 | 36312 | 4531 | 5375 | 14 | 1214 | 100 | 0 | 42 |
| 8 | 5 | 222 | 10 | 55453 | 1693 | 3122 | 173 | 1778 | 100 | 0 | 44 |
| 9 | 7 | 258 | 8 | 7729 | 2176 | 5026 | 154 | 2311 | 100 | 0 | 44 |
| 10 | 8 | 286 | 3 | 4541 | 1480 | 2052 | 188 | 2532 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 7808 | 1294 | 1182 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 24963 | 1929 | 2013 | 256 | 218 | 89 | 0 | 19 |
| 3 | 3 | 45 | 4 | 55683 | 2179 | 1900 | 98 | 276 | 90 | 0 | 24 |
| 4 | 3 | 45 | 0 | 57215 | 1762 | 1615 | 406 | 313 | 92 | 0 | 27 |
| 5 | 4 | 53 | 0 | 28979 | 3557 | 2425 | 86 | 374 | 97 | 0 | 33 |
| 6 | 4 | 61 | 6 | 78185 | 5137 | 5035 | 76 | 495 | 96 | 0 | 33 |
| 7 | 4 | 61 | 4 | 126412 | 6328 | 6513 | 65 | 509 | 97 | 0 | 35 |
| 8 | 5 | 103 | 2 | 85462 | 7613 | 8023 | 193 | 792 | 97 | 0 | 35 |
| 9 | 7 | 165 | 12 | 1959 | 7132 | 3590 | 56 | 1386 | 100 | 0 | 39 |
| 10 | 9 | 209 | 9 | 11118 | 11040 | 12203 | 269 | 1686 | 100 | 0 | 39 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 28 | 4 | 12266 | 1500 | 800 | 0 | 152 | 62 | 0 | 13 |
| 2 | 2 | 36 | 7 | 27162 | 2100 | 2100 | 383 | 197 | 71 | 0 | 17 |
| 3 | 3 | 45 | 7 | 47315 | 1405 | 1116 | 0 | 231 | 84 | 0 | 22 |
| 4 | 3 | 45 | 5 | 62163 | 1872 | 1741 | 87 | 231 | 83 | 0 | 23 |
| 5 | 3 | 51 | 1 | 60697 | 1737 | 1598 | 10 | 334 | 90 | 0 | 30 |
| 6 | 4 | 59 | 6 | 46164 | 3344 | 2636 | 38 | 395 | 87 | 0 | 32 |
| 7 | 4 | 59 | 6 | 55061 | 3257 | 3328 | 99 | 395 | 93 | 0 | 32 |
| 8 | 6 | 88 | 3 | 4424 | 3297 | 2813 | 0 | 543 | 86 | 0 | 35 |
| 9 | 7 | 154 | 7 | 15470 | 3509 | 4791 | 81 | 994 | 97 | 0 | 35 |
| 10 | 8 | 182 | 5 | 3523 | 3217 | 4414 | 98 | 1213 | 93 | 0 | 35 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 7190 | 907 | 1409 | 260 | 193 | 71 | 0 | 18 |
| 2 | 3 | 39 | 2 | 31766 | 2232 | 1710 | 179 | 200 | 82 | 0 | 20 |
| 3 | 3 | 51 | 6 | 54581 | 1728 | 1684 | 92 | 304 | 92 | 0 | 28 |
| 4 | 4 | 61 | 6 | 22319 | 3140 | 2974 | 83 | 488 | 95 | 0 | 33 |
| 5 | 5 | 80 | 4 | 6211 | 4080 | 3036 | 34 | 622 | 100 | 0 | 38 |
| 6 | 5 | 138 | 11 | 35984 | 4224 | 5551 | 102 | 1019 | 99 | 0 | 42 |
| 7 | 5 | 193 | 14 | 78113 | 5120 | 7652 | 208 | 1585 | 100 | 0 | 45 |
| 8 | 7 | 211 | 0 | 11801 | 8375 | 6858 | 136 | 1906 | 100 | 0 | 48 |
| 9 | 8 | 246 | 5 | 17532 | 2554 | 7684 | 57 | 2113 | 100 | 0 | 48 |
| 10 | 9 | 273 | 2 | 20671 | 8100 | 11294 | 681 | 2322 | 100 | 0 | 48 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9805 | 936 | 1182 | 67 | 192 | 69 | 0 | 18 |
| 2 | 3 | 45 | 2 | 24457 | 1798 | 2223 | 116 | 267 | 93 | 0 | 26 |
| 3 | 4 | 59 | 7 | 24255 | 3177 | 2656 | 34 | 377 | 95 | 0 | 32 |
| 4 | 4 | 59 | 7 | 51559 | 332 | 292 | 51 | 387 | 97 | 0 | 32 |
| 5 | 5 | 109 | 0 | 20087 | 4400 | 5005 | 48 | 701 | 95 | 0 | 41 |
| 6 | 5 | 171 | 1 | 55550 | 4052 | 6843 | 0 | 1070 | 99 | 0 | 41 |
| 7 | 7 | 202 | 10 | 4769 | 5914 | 6165 | 22 | 1359 | 100 | 0 | 41 |
| 8 | 8 | 233 | 6 | 20572 | 4668 | 7789 | 226 | 1539 | 100 | 0 | 41 |
| 9 | 9 | 252 | 3 | 10921 | 6665 | 13352 | 461 | 1665 | 100 | 0 | 43 |
| 10 | 10 | 278 | 7 | 15099 | 8919 | 13912 | 1480 | 1836 | 100 | 0 | 44 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 16, finds 580, find coins 30608, baskets 4, carts 50, cart worth 11660, letters 24, mine trips 10, mine coins 2661, favours 210, favour coins 51979, wagers 52, harvests by hand 155, harvest grain 5264, lantern evenings 28, lantern coins 40516, friends 10, bounty coins 26480, bounties lost 13, bounties won 17, wagers won 17, wagers lost 35, parties 35, letter endings 6, letter coins 2340, rescued 12, jobs 10, glasses 13, river journeys 5, animal homes 2, keystones 3, settlement buildings 14, asks settlement 5, horns 2, wolf hours 0, game % 80, forest % 80, lodge fish 5789.7, lodge coins 4135.5, settlement folk 101, settlement mood 63, settlement day 6.6, settlement plundered 2, heirs 0, soldiers 0
- seed 42, normal: bells 3, perks 17, finds 584, find coins 26064, baskets 4, carts 43, cart worth 9810, letters 24, mine trips 10, mine coins 2020, favours 276, favour coins 44054, wagers 53, harvests by hand 156, harvest grain 5369, lantern evenings 28, lantern coins 35588, friends 10, bounty coins 25640, bounties won 17, bounties lost 13, wagers won 24, wagers lost 29, letter endings 6, letter coins 1800, asks wedding 4, chapel coins -240, crates 118, crate planks 9134, crate stone 16085, asks baby 9, asks favour 14, parties 40, glasses 12, rescued 12, jobs 2, animal homes 2, crate tools 2387, river journeys 4, asks trade 2, keystones 3, settlement buildings 18, asks settlement 3, horns 2, wolf hours 0, game % 75, forest % 83, lodge fish 7110.2, lodge coins 5078.7, settlement folk 115, settlement mood 76, settlement day 8, settlement plundered 1, heirs 2, soldiers 0
- seed 7, easy: bells 3, perks 18, finds 589, find coins 24640, baskets 4, carts 34, cart worth 6900, letters 24, mine trips 10, mine coins 2045, favours 385, favour coins 84888, wagers 54, lantern evenings 29, lantern coins 36095, bounty coins 21750, bounties lost 12, wagers lost 29, harvests by hand 156, harvest grain 3866, bounties won 18, friends 7, wagers won 25, letter endings 6, letter coins 1680, asks wedding 4, chapel coins -430, crates 136, crate stone 21359, crate planks 9306, asks baby 5, parties 35, glasses 12, rescued 12, jobs 5, animal homes 2, river journeys 3, asks favour 6, asks trade 2, crate tools 1147, keystones 4, horns 1, settlement buildings 8, asks settlement 1, wolf hours 0, game % 86, forest % 78, lodge fish 5493.7, lodge coins 3924.1, settlement folk 34, settlement mood 70, settlement day 9.5, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 16, finds 525, find coins 22120, baskets 4, carts 33, cart worth 6300, letters 21, mine trips 9, mine coins 1463, lantern evenings 25, lantern coins 28460, favours 279, favour coins 58882, wagers 46, harvests by hand 135, harvest grain 2900, friends 7, bounty coins 14580, bounties lost 12, bounties won 15, wagers lost 26, wagers won 20, letter endings 5, letter coins 1380, crates 69, crate planks 4309, crate stone 10371, asks wedding 4, chapel coins -260, asks baby 4, parties 35, glasses 11, rescued 12, jobs 5, river journeys 2, asks favour 4, crate tools 555, keystones 3, asks trade 2, horns 1, settlement buildings 8, asks settlement 1, wolf hours 0, game % 85, forest % 83, lodge fish 4247.3, lodge coins 3033.8, settlement folk 39, settlement mood 68, settlement day 9.3, heirs 2, soldiers 0
- seed 99, normal: bells 3, perks 17, finds 580, find coins 28528, baskets 4, carts 51, cart worth 12370, letters 24, mine trips 10, mine coins 2254, favours 316, favour coins 67297, wagers 55, harvests by hand 160, harvest grain 5299, lantern evenings 29, lantern coins 39983, bounty coins 21960, bounties lost 12, wagers won 20, bounties won 18, wagers lost 34, friends 9, letter endings 6, letter coins 1980, crates 102, crate planks 6142, crate stone 15927, asks wedding 4, chapel coins -355, parties 34, glasses 13, jobs 4, rescued 12, asks baby 8, animal homes 2, asks favour 14, river journeys 3, crate tools 2321, asks trade 2, keystones 3, settlement buildings 22, horns 2, asks settlement 3, wolf hours 0, game % 67, forest % 91, lodge fish 6628.2, lodge coins 4734.4, settlement folk 112, settlement mood 76, settlement day 8.2, heirs 2, soldiers 0
- seed 1234, normal: bells 3, perks 18, finds 584, find coins 31312, baskets 4, carts 39, cart worth 9730, letters 24, mine trips 10, mine coins 3348, favours 299, favour coins 73078, wagers 55, harvests by hand 160, harvest grain 5650, bounty coins 24670, bounties won 20, wagers lost 26, lantern evenings 29, lantern coins 44784, bounties lost 10, friends 7, wagers won 29, asks wedding 5, chapel coins 925, asks favour 12, asks baby 5, letter endings 6, letter coins 2160, parties 26, glasses 16, jobs 8, rescued 12, animal homes 2, crates 111, crate planks 9068, crate stone 21562, river journeys 4, crate tools 2693, asks trade 4, keystones 5, horns 2, settlement buildings 22, asks settlement 5, wolf hours 0, game % 65, forest % 83, lodge fish 8262.2, lodge coins 5901.6, settlement folk 204, settlement mood 69, settlement day 7.5, settlement plundered 1, heirs 4, soldiers 0
