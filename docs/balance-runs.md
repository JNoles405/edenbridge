# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 2.5, 5: 3.9, 6: 5.2, 7: 6.3, 8: 7, 9: 8.2, 10: 10 | 235 | 6580 | 1991 | 0 | 26 | 0 | wood 61, store too small 47, coins 40, ready 34, stone 29, tools 15, planks 14 | raid 7, flood 2, sickness 1, fire 3 |
| seed 42, normal | 1: 0, 2: 0.3, 3: 1.3, 4: 4.4, 5: 4.7, 6: 5, 7: 5.8, 8: 7.6 | 300 | 3818 | 2143 | 0 | 27 | 0 | coins 78, ready 71, stone 41, wood 27, planks 11, tools 8, store too small 4 | raid 9, flood 1, fire 7, sickness 1 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 1.3, 4: 2.3, 5: 7.3, 6: 8.8, 7: 9.1 | 220 | 8756 | 2368 | 0 | 20 | 0 | ready 142, wood 68, stone 23, planks 7 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 1.3, 3: 2.5, 4: 3.5, 5: 5.4, 6: 5.5, 7: 7.6, 8: 8.4 | 199 | 12515 | 1392 | 0 | 25 | 0 | ready 71, stone 58, store too small 42, wood 37, coins 15, tools 10, planks 7 | raid 9, flood 2, fire 12 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1.1, 4: 3.3, 5: 3.4, 6: 6.6, 7: 6.7, 8: 8.5, 9: 9.2 | 358 | 24442 | 3426 | 0 | 37 | 0 | ready 82, wood 62, stone 45, coins 25, tools 11, planks 10, store too small 5 | raid 9, fire 5, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.3, 3: 1.1, 4: 2.8, 5: 3, 6: 5.2, 7: 7.1, 8: 8, 9: 9.2 | 279 | 5565 | 1906 | 0 | 29 | 0 | wood 105, ready 59, coins 44, store too small 16, stone 7, planks 5, tools 4 | raid 12, fire 4, flood 5 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 9112 | 1233 | 1357 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 24558 | 1997 | 1146 | 235 | 218 | 82 | 0 | 19 |
| 3 | 4 | 41 | 2 | 9806 | 3368 | 3021 | 320 | 230 | 88 | 0 | 23 |
| 4 | 5 | 60 | 8 | 3065 | 987 | 1020 | 176 | 442 | 84 | 0 | 25 |
| 5 | 5 | 107 | 3 | 3957 | 4955 | 3039 | 116 | 720 | 91 | 0 | 32 |
| 6 | 6 | 129 | 0 | 5931 | 6014 | 6254 | 94 | 1005 | 90 | 0 | 32 |
| 7 | 8 | 158 | 4 | 569 | 2503 | 3036 | 234 | 1168 | 94 | 0 | 32 |
| 8 | 8 | 179 | 2 | 15349 | 12477 | 12744 | 148 | 1333 | 90 | 0 | 33 |
| 9 | 9 | 223 | 1 | 24549 | 8579 | 13265 | 149 | 1915 | 92 | 0 | 35 |
| 10 | 10 | 235 | 5 | 6580 | 7826 | 9672 | 203 | 1991 | 88 | 0 | 35 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 1 | 10860 | 949 | 1611 | 279 | 165 | 74 | 0 | 16 |
| 2 | 3 | 45 | 5 | 9592 | 1724 | 1908 | 841 | 253 | 85 | 0 | 23 |
| 3 | 3 | 63 | 13 | 17009 | 1616 | 1652 | 97 | 428 | 96 | 0 | 32 |
| 4 | 3 | 63 | 10 | 35230 | 1651 | 4106 | 131 | 428 | 98 | 0 | 33 |
| 5 | 5 | 68 | 5 | 945 | 1426 | 72 | 356 | 479 | 100 | 0 | 38 |
| 6 | 7 | 96 | 8 | 5773 | 3471 | 1976 | 336 | 696 | 100 | 0 | 42 |
| 7 | 7 | 183 | 2 | 10006 | 8997 | 10790 | 53 | 1329 | 100 | 0 | 42 |
| 8 | 8 | 245 | 12 | 3366 | 7901 | 9360 | 47 | 1749 | 100 | 0 | 44 |
| 9 | 8 | 288 | 5 | 9375 | 15432 | 15721 | 0 | 2028 | 100 | 0 | 44 |
| 10 | 8 | 300 | 0 | 3818 | 14941 | 14092 | 393 | 2143 | 100 | 0 | 47 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 7808 | 1294 | 1182 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 20154 | 2391 | 2311 | 551 | 218 | 86 | 0 | 19 |
| 3 | 4 | 49 | 9 | 35531 | 3957 | 2942 | 384 | 335 | 84 | 0 | 23 |
| 4 | 4 | 49 | 6 | 50138 | 4761 | 3076 | 197 | 356 | 85 | 0 | 25 |
| 5 | 4 | 57 | 8 | 44017 | 2895 | 2370 | 32 | 543 | 91 | 0 | 30 |
| 6 | 4 | 57 | 0 | 59082 | 2893 | 5133 | 187 | 542 | 89 | 0 | 32 |
| 7 | 4 | 65 | 7 | 108054 | 2904 | 7839 | 52 | 661 | 91 | 0 | 34 |
| 8 | 5 | 103 | 12 | 57768 | 4045 | 7910 | 117 | 999 | 87 | 0 | 34 |
| 9 | 6 | 167 | 8 | 6730 | 6083 | 3256 | 25 | 1800 | 98 | 0 | 40 |
| 10 | 7 | 220 | 6 | 8756 | 1129 | 8555 | 280 | 2368 | 99 | 0 | 40 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 1 | 28 | 4 | 12266 | 1500 | 800 | 0 | 152 | 62 | 0 | 13 |
| 2 | 2 | 36 | 7 | 27162 | 2100 | 2100 | 383 | 197 | 71 | 0 | 17 |
| 3 | 3 | 45 | 7 | 41495 | 1892 | 1347 | 291 | 231 | 83 | 0 | 22 |
| 4 | 4 | 47 | 5 | 47634 | 2556 | 1404 | 179 | 243 | 80 | 0 | 23 |
| 5 | 4 | 55 | 9 | 54155 | 4124 | 3082 | 167 | 362 | 81 | 0 | 26 |
| 6 | 6 | 76 | 0 | 3127 | 3393 | 1955 | 73 | 520 | 85 | 0 | 30 |
| 7 | 6 | 123 | 9 | 8349 | 6657 | 5809 | 36 | 895 | 90 | 0 | 32 |
| 8 | 7 | 159 | 0 | 10765 | 9430 | 6884 | 145 | 1121 | 87 | 0 | 32 |
| 9 | 8 | 182 | 5 | 2664 | 10881 | 11897 | 444 | 1252 | 91 | 0 | 32 |
| 10 | 8 | 199 | 3 | 12515 | 12606 | 12610 | 149 | 1392 | 87 | 0 | 32 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 7190 | 907 | 1409 | 260 | 193 | 71 | 0 | 18 |
| 2 | 3 | 39 | 2 | 21737 | 2918 | 1641 | 528 | 210 | 84 | 0 | 20 |
| 3 | 3 | 57 | 12 | 37099 | 1826 | 1347 | 84 | 353 | 87 | 0 | 29 |
| 4 | 5 | 103 | 4 | 18445 | 4308 | 4277 | 0 | 672 | 94 | 0 | 33 |
| 5 | 5 | 159 | 7 | 29258 | 4495 | 4287 | 0 | 1021 | 95 | 0 | 39 |
| 6 | 5 | 205 | 13 | 53599 | 5226 | 5021 | 0 | 1654 | 92 | 0 | 43 |
| 7 | 7 | 217 | 3 | 11857 | 8185 | 6382 | 87 | 1858 | 100 | 0 | 46 |
| 8 | 7 | 284 | 5 | 7922 | 8584 | 9687 | 132 | 2592 | 100 | 0 | 50 |
| 9 | 8 | 323 | 0 | 17193 | 8829 | 11050 | 182 | 3112 | 100 | 0 | 50 |
| 10 | 9 | 358 | 6 | 24442 | 12121 | 14518 | 545 | 3426 | 100 | 0 | 50 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 7 | 9805 | 936 | 1182 | 67 | 192 | 69 | 0 | 18 |
| 2 | 3 | 45 | 2 | 19360 | 2132 | 2411 | 383 | 266 | 90 | 0 | 26 |
| 3 | 5 | 62 | 10 | 517 | 422 | 448 | 109 | 393 | 92 | 0 | 32 |
| 4 | 5 | 94 | 6 | 8905 | 4852 | 3824 | 65 | 579 | 96 | 0 | 38 |
| 5 | 5 | 153 | 7 | 11182 | 4035 | 5135 | 0 | 929 | 87 | 0 | 39 |
| 6 | 6 | 167 | 7 | 2381 | 6832 | 5957 | 0 | 1133 | 96 | 0 | 42 |
| 7 | 6 | 200 | 0 | 8377 | 4565 | 9099 | 0 | 1370 | 92 | 0 | 44 |
| 8 | 7 | 238 | 4 | 1450 | 1263 | 6079 | 84 | 1616 | 99 | 0 | 44 |
| 9 | 8 | 260 | 5 | 15661 | 11642 | 12908 | 113 | 1766 | 97 | 0 | 44 |
| 10 | 9 | 279 | 2 | 5565 | 6891 | 12151 | 486 | 1906 | 100 | 0 | 45 |

## The lodge, the chapel and the settlement

- seed 7, normal: bells 3, perks 16, finds 580, find coins 31512, baskets 4, carts 43, cart worth 11870, letters 24, mine trips 10, mine coins 2674, favours 245, favour coins 71082, wagers 52, friends 7, bounty coins 26740, bounties lost 13, bounties won 17, wagers won 16, wagers lost 36, parties 35, letter endings 6, letter coins 2400, rescued 12, jobs 6, glasses 13, animal homes 2, river journeys 4, crates 86, crate planks 5724, crate stone 12574, crate tools 2414, keystones 5, settlement buildings 22, asks settlement 7, horns 2, wolf hours 0, game % 78, forest % 82, lodge fish 6930.8, lodge coins 4950.5, settlement folk 274, settlement mood 72, settlement day 5.9, settlement plundered 2, heirs 0, soldiers 0
- seed 42, normal: bells 3, perks 18, finds 584, find coins 29712, baskets 4, carts 33, cart worth 8780, letters 24, mine trips 10, mine coins 2406, favours 265, favour coins 48597, wagers 55, friends 8, bounty coins 29460, bounties won 17, bounties lost 13, wagers won 30, wagers lost 24, letter endings 6, letter coins 2100, crates 125, crate planks 9537, crate stone 21667, asks wedding 4, chapel coins 135, asks baby 9, asks favour 14, parties 40, glasses 12, jobs 2, rescued 12, crate tools 2713, animal homes 2, keystones 3, settlement buildings 22, spearmen 6, asks settlement 7, river journeys 3, horns 2, guards sent 3, asks trade 2, wolf hours 0, game % 74, forest % 81, lodge fish 8000.6, lodge coins 5714.7, settlement folk 340, settlement mood 97, settlement day 5.2, settlement plundered 1, settlement held 1, heirs 2, soldiers 6
- seed 7, easy: bells 3, perks 18, finds 589, find coins 24568, baskets 4, carts 38, cart worth 8610, letters 24, mine trips 10, mine coins 2064, favours 356, favour coins 76725, wagers 54, bounty coins 20580, bounties lost 12, wagers lost 28, bounties won 18, friends 7, wagers won 25, parties 35, letter endings 6, letter coins 1680, rescued 12, glasses 6, jobs 13, animal homes 2, river journeys 5, crates 81, crate planks 6267, crate stone 12896, asks wedding 4, chapel coins -410, asks baby 4, crate tools 981, asks favour 4, asks trade 2, keystones 2, horns 1, settlement buildings 10, asks settlement 2, wolf hours 0, game % 84, forest % 78, lodge fish 4450.4, lodge coins 3178.9, settlement folk 44, settlement mood 80, settlement day 9.2, heirs 2, soldiers 0
- seed 7, hard: bells 3, perks 14, finds 525, find coins 26408, baskets 4, carts 36, cart worth 8580, letters 21, mine trips 9, mine coins 1927, favours 164, favour coins 39412, wagers 46, friends 6, bounty coins 19030, bounties lost 12, bounties won 15, wagers lost 33, wagers won 13, parties 35, rescued 12, letter endings 5, letter coins 1740, jobs 6, glasses 11, animal homes 2, river journeys 3, crates 58, crate planks 2849, crate stone 10126, crate tools 1059, keystones 3, settlement buildings 13, asks settlement 3, horns 2, wolf hours 0, game % 85, forest % 83, lodge fish 4101.6, lodge coins 2929.7, settlement folk 62, settlement mood 57, settlement day 7.8, settlement plundered 1, heirs 0, soldiers 0
- seed 99, normal: bells 3, perks 18, finds 580, find coins 30560, baskets 4, carts 48, cart worth 12435, letters 24, mine trips 10, mine coins 2581, favours 303, favour coins 67921, wagers 56, bounty coins 25610, bounties lost 12, wagers won 25, bounties won 18, friends 11, wagers lost 31, letter endings 6, letter coins 2160, crates 102, crate planks 9490, crate stone 18597, asks wedding 4, chapel coins 115, parties 34, glasses 15, asks baby 8, rescued 12, jobs 4, animal homes 2, asks favour 14, crate tools 2787, river journeys 4, keystones 3, asks trade 2, settlement buildings 22, spearmen 8, asks settlement 6, horns 10, guards sent 1, wolf hours 0, game % 52, forest % 91, lodge fish 8333.9, lodge coins 5952.8, settlement folk 310, settlement mood 92, settlement day 6.8, settlement held 1, heirs 2, soldiers 6
- seed 1234, normal: bells 3, perks 17, finds 584, find coins 31736, baskets 4, carts 41, cart worth 10975, letters 24, mine trips 10, mine coins 3442, favours 264, favour coins 67960, wagers 56, bounty coins 25580, bounties won 20, wagers lost 36, bounties lost 10, friends 7, wagers won 19, asks wedding 5, chapel coins 1205, asks favour 12, asks baby 5, letter endings 6, letter coins 2220, parties 26, glasses 16, jobs 10, rescued 12, crates 114, crate stone 21750, crate tools 3183, crate planks 8709, animal homes 2, river journeys 2, keystones 4, asks trade 4, settlement buildings 14, asks settlement 7, horns 6, wolf hours 0, game % 66, forest % 83, lodge fish 8124, lodge coins 5802.9, settlement folk 132, settlement mood 74, settlement day 5.5, settlement plundered 2, heirs 4, soldiers 0
