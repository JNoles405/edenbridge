# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 3.5, 5: 3.5, 6: 4.9, 7: 6, 8: 6.8, 9: 8.3 | 199 | 18234 | 1245 | 0 | 28 | 0 | store too small 83, wood 53, coins 44, ready 29, planks 16, tools 13, stone 2 | flood 3, fire 8, sickness 1, raid 7 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 2.4, 5: 4.1, 6: 4.4, 7: 7, 8: 7.8, 9: 9.4 | 269 | 10489 | 2375 | 0 | 28 | 0 | wood 105, ready 49, store too small 28, planks 23, stone 19, coins 14, tools 2 | raid 8, flood 1, fire 9 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 2.1, 4: 6.7, 5: 7.4, 6: 8.8, 7: 9.3 | 221 | 2757 | 1733 | 0 | 25 | 0 | ready 158, wood 37, stone 21, planks 16, coins 7, store too small 1 | flood 2, fire 4, raid 1 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 5.2, 5: 6.8, 6: 7.9, 7: 8.7, 8: 9.6 | 201 | 8866 | 1328 | 0 | 23 | 0 | ready 102, wood 46, coins 38, stone 21, planks 18, tools 11, store too small 4 | raid 9, flood 2, fire 7 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 4.6, 5: 7.2 | 240 | 56441 | 1731 | 0 | 19 | 0 | ready 147, wood 66, stone 24, coins 2, planks 1 | fire 9, raid 10, flood 1 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 2.1, 4: 3.7, 5: 3.8, 6: 7, 7: 7.6, 8: 8.4, 9: 9.2 | 271 | 531 | 1838 | 0 | 28 | 0 | wood 126, ready 71, planks 14, coins 10, tools 8, stone 7, store too small 4 | raid 13, flood 6 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10033 | 1173 | 1147 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 25181 | 1409 | 1173 | 110 | 210 | 79 | 0 | 19 |
| 3 | 3 | 45 | 5 | 33217 | 1834 | 2002 | 223 | 263 | 84 | 0 | 23 |
| 4 | 5 | 74 | 4 | 1415 | 1101 | 1267 | 148 | 411 | 83 | 0 | 25 |
| 5 | 6 | 124 | 6 | 1329 | 2055 | 1975 | 98 | 706 | 88 | 0 | 32 |
| 6 | 7 | 150 | 8 | 5043 | 1370 | 3188 | 38 | 920 | 86 | 0 | 32 |
| 7 | 8 | 177 | 2 | 2440 | 2091 | 6377 | 161 | 1073 | 91 | 0 | 32 |
| 8 | 8 | 192 | 0 | 10750 | 11412 | 14059 | 130 | 1166 | 87 | 0 | 32 |
| 9 | 9 | 206 | 2 | 17557 | 11525 | 14806 | 233 | 1282 | 91 | 0 | 32 |
| 10 | 9 | 199 | 0 | 18234 | 7740 | 10898 | 218 | 1245 | 87 | 0 | 35 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9353 | 969 | 1472 | 113 | 161 | 72 | 0 | 15 |
| 2 | 3 | 45 | 5 | 25506 | 1850 | 1738 | 478 | 246 | 81 | 0 | 23 |
| 3 | 4 | 55 | 9 | 26354 | 3208 | 2783 | 31 | 403 | 86 | 0 | 28 |
| 4 | 4 | 63 | 8 | 33534 | 3216 | 2672 | 108 | 622 | 100 | 0 | 33 |
| 5 | 6 | 84 | 7 | 5142 | 2641 | 1739 | 48 | 760 | 100 | 0 | 37 |
| 6 | 6 | 131 | 8 | 9259 | 6832 | 5470 | 83 | 1188 | 100 | 0 | 41 |
| 7 | 6 | 187 | 0 | 19000 | 1832 | 3321 | 11 | 1669 | 100 | 0 | 42 |
| 8 | 8 | 225 | 3 | 3085 | 4153 | 4597 | 0 | 1943 | 100 | 0 | 42 |
| 9 | 8 | 244 | 0 | 16890 | 9788 | 15437 | 22 | 2152 | 100 | 0 | 44 |
| 10 | 9 | 269 | 0 | 10489 | 4203 | 15496 | 0 | 2375 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13253 | 1087 | 716 | 0 | 164 | 59 | 0 | 13 |
| 2 | 2 | 36 | 3 | 27610 | 990 | 1730 | 517 | 193 | 71 | 0 | 19 |
| 3 | 3 | 45 | 0 | 38658 | 1652 | 1090 | 673 | 234 | 85 | 0 | 24 |
| 4 | 3 | 51 | 1 | 49503 | 2096 | 1787 | 461 | 290 | 81 | 0 | 26 |
| 5 | 3 | 57 | 3 | 73368 | 2385 | 2554 | 49 | 342 | 89 | 0 | 31 |
| 6 | 3 | 57 | 2 | 106280 | 4198 | 4323 | 36 | 341 | 85 | 0 | 32 |
| 7 | 4 | 59 | 0 | 117386 | 4486 | 3270 | 57 | 388 | 91 | 0 | 34 |
| 8 | 5 | 94 | 0 | 79756 | 4475 | 6713 | 103 | 651 | 88 | 0 | 37 |
| 9 | 6 | 170 | 7 | 19799 | 8443 | 6096 | 0 | 1180 | 96 | 0 | 41 |
| 10 | 7 | 221 | 6 | 2757 | 8511 | 10423 | 0 | 1733 | 99 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5319 | 1935 | 845 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25626 | 2099 | 1780 | 195 | 194 | 71 | 0 | 17 |
| 3 | 3 | 45 | 10 | 41024 | 1467 | 1503 | 233 | 237 | 78 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49419 | 1792 | 934 | 390 | 237 | 79 | 0 | 23 |
| 5 | 3 | 51 | 0 | 50153 | 2365 | 1267 | 141 | 331 | 87 | 0 | 32 |
| 6 | 4 | 59 | 5 | 27576 | 3089 | 3184 | 97 | 387 | 87 | 0 | 33 |
| 7 | 5 | 70 | 8 | 6722 | 1589 | 1141 | 36 | 456 | 92 | 0 | 34 |
| 8 | 6 | 114 | 6 | 6909 | 3820 | 2680 | 41 | 727 | 89 | 0 | 34 |
| 9 | 7 | 154 | 1 | 2824 | 8030 | 7849 | 4 | 1003 | 96 | 0 | 35 |
| 10 | 8 | 201 | 7 | 8866 | 2603 | 8393 | 175 | 1328 | 92 | 0 | 35 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 1709 | 264 | 1484 | 0 | 159 | 66 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8760 | 1040 | 2100 | 170 | 193 | 75 | 0 | 20 |
| 3 | 3 | 57 | 8 | 10524 | 1790 | 1629 | 324 | 288 | 82 | 0 | 28 |
| 4 | 3 | 57 | 2 | 26437 | 3137 | 3351 | 155 | 324 | 88 | 0 | 31 |
| 5 | 4 | 71 | 9 | 15566 | 3540 | 3431 | 119 | 455 | 94 | 0 | 37 |
| 6 | 4 | 71 | 7 | 56219 | 2849 | 4622 | 24 | 476 | 93 | 0 | 38 |
| 7 | 4 | 71 | 5 | 91683 | 3934 | 6391 | 15 | 498 | 98 | 0 | 40 |
| 8 | 5 | 123 | 0 | 15153 | 4050 | 5763 | 0 | 784 | 96 | 0 | 47 |
| 9 | 5 | 180 | 1 | 42033 | 3958 | 5344 | 0 | 1132 | 94 | 0 | 47 |
| 10 | 5 | 240 | 12 | 56441 | 5374 | 3688 | 110 | 1731 | 97 | 0 | 49 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9885 | 647 | 769 | 19 | 161 | 67 | 0 | 17 |
| 2 | 2 | 36 | 3 | 23098 | 900 | 2970 | 690 | 193 | 75 | 0 | 21 |
| 3 | 3 | 57 | 13 | 37606 | 1883 | 2030 | 165 | 294 | 84 | 0 | 28 |
| 4 | 5 | 62 | 5 | 2558 | 1037 | 2017 | 145 | 340 | 91 | 0 | 34 |
| 5 | 5 | 109 | 7 | 15871 | 5994 | 7507 | 0 | 644 | 86 | 0 | 37 |
| 6 | 5 | 174 | 6 | 15719 | 4036 | 10855 | 52 | 1044 | 94 | 0 | 42 |
| 7 | 6 | 184 | 7 | 25047 | 6038 | 7295 | 344 | 1143 | 90 | 0 | 42 |
| 8 | 7 | 222 | 3 | 13815 | 2101 | 12685 | 722 | 1503 | 100 | 0 | 42 |
| 9 | 8 | 251 | 6 | 17986 | 7870 | 15119 | 335 | 1682 | 97 | 0 | 44 |
| 10 | 9 | 271 | 0 | 531 | 825 | 13499 | 379 | 1838 | 100 | 0 | 45 |

## The lodge, the chapel and the settlement

- seed 7, normal: perks 15, finds 580, find coins 31416, baskets 4, mine trips 10, mine coins 2684, favours 211, favour coins 55769, wagers 52, bounty coins 27090, bounties lost 13, friends 5, bounties won 17, wagers won 16, wagers lost 36, crates 97, crate planks 5654, crate stone 14843, parties 35, rescued 12, jobs 10, animal homes 2, crate tools 2526, keystones 4, settlement buildings 22, asks settlement 8, wolf hours 0, game % 79, forest % 82, lodge fish 7151.4, lodge coins 5108.1, settlement folk 340, settlement mood 90, settlement day 5.5, settlement plundered 2, heirs 0, soldiers 0
- seed 42, normal: perks 16, finds 580, find coins 30336, baskets 4, mine trips 10, mine coins 2427, favours 186, favour coins 33688, wagers 53, bounty coins 31630, bounties won 17, wagers won 22, friends 7, bounties lost 13, wagers lost 30, parties 40, rescued 12, jobs 11, asks wedding 4, chapel coins -260, crates 117, crate planks 10425, crate stone 15547, asks baby 9, animal homes 2, asks favour 13, crate tools 2809, keystones 4, settlement buildings 8, asks settlement 8, asks trade 2, wolf hours 0, game % 61, forest % 83, lodge fish 10375.9, lodge coins 7411.4, settlement folk 24, settlement mood 53, settlement day 4.5, settlement plundered 3, heirs 2, soldiers 0
- seed 7, easy: perks 18, finds 554, find coins 21360, baskets 4, mine trips 9, mine coins 1357, favours 335, favour coins 67210, wagers 49, friends 8, bounty coins 13010, bounties lost 12, wagers lost 26, bounties won 15, wagers won 22, crates 93, crate planks 5757, asks wedding 4, chapel coins -175, crate stone 15536, asks baby 4, parties 31, rescued 9, asks favour 4, jobs 9, crate tools 809, animal homes 2, asks trade 2, keystones 2, wolf hours 0, game % 82, forest % 78, lodge fish 4717.1, lodge coins 3369.3, heirs 2, soldiers 0
- seed 7, hard: perks 15, finds 574, find coins 23280, baskets 4, mine trips 8, mine coins 1610, favours 217, favour coins 43551, wagers 44, bounty coins 15030, bounties lost 10, wagers lost 26, bounties won 14, friends 7, wagers won 17, crates 82, crate planks 5312, crate stone 12782, asks wedding 4, chapel coins 95, asks baby 4, parties 35, rescued 12, jobs 8, animal homes 2, crate tools 956, asks favour 4, keystones 3, asks trade 2, settlement buildings 5, asks settlement 1, wolf hours 0, game % 82, forest % 82, lodge fish 4447.9, lodge coins 3177.1, settlement folk 34, settlement mood 59, settlement day 9.4, heirs 2, soldiers 0
- seed 99, normal: perks 16, finds 584, find coins 21736, baskets 4, mine trips 8, mine coins 1496, favours 250, favour coins 44795, wagers 44, bounty coins 16260, bounties lost 9, bounties won 15, wagers lost 23, friends 11, crates 109, crate stone 15353, crate planks 8216, wagers won 21, asks wedding 4, chapel coins -135, asks baby 8, parties 34, rescued 12, asks favour 11, animal homes 2, jobs 1, crate tools 1030, asks trade 2, wolf hours 0, game % 77, forest % 92, lodge fish 5196.4, lodge coins 3711.7, heirs 2, soldiers 0
- seed 1234, normal: perks 17, finds 554, find coins 27480, baskets 4, mine trips 9, mine coins 3028, favours 275, favour coins 66436, wagers 49, bounty coins 25470, bounties won 19, wagers lost 29, bounties lost 8, friends 7, wagers won 19, crates 124, crate stone 20695, crate planks 8970, asks wedding 4, chapel coins -150, parties 26, asks favour 9, rescued 12, jobs 10, asks baby 5, crate tools 2730, animal homes 2, keystones 5, settlement buildings 22, asks settlement 5, asks trade 2, wolf hours 0, game % 88, forest % 83, lodge fish 4996.3, lodge coins 3568.8, settlement folk 171, settlement mood 76, settlement day 7, settlement plundered 1, heirs 2, soldiers 0
