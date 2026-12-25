# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 1.4, 4: 3.4, 5: 4.6, 6: 7.5, 7: 9.8 | 182 | 7056 | 1114 | 0 | 26 | 0 | wood 117, store too small 47, ready 30, stone 18, planks 16, coins 7, tools 5 | fire 8, flood 5, raid 11 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 4.6, 5: 5, 6: 5.6, 7: 9.3 | 234 | 13558 | 1594 | 0 | 27 | 0 | wood 145, ready 48, stone 19, planks 10, store too small 8, coins 5, tools 5 | raid 9, flood 1, fire 6, sickness 1 |
| seed 7, easy | 1: 0, 2: 0.8, 3: 1.9, 4: 5, 5: 5.3, 6: 6, 7: 7.2, 8: 8.5, 9: 9.6 | 280 | 2241 | 2001 | 0 | 27 | 0 | ready 73, coins 55, wood 40, stone 27, tools 22, planks 17, store too small 6 | flood 5, raid 3, fire 2 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.8, 4: 4.4, 5: 4.8, 6: 6.2, 7: 7.4, 8: 8.9 | 214 | 9167 | 1509 | 0 | 25 | 0 | coins 66, wood 54, ready 42, stone 27, tools 26, planks 21, store too small 4 | raid 14, flood 5, fire 4 |
| seed 99, normal | 1: 0, 2: 0.3, 3: 2.8, 4: 4.6, 5: 4.9, 6: 5.3, 7: 5.9, 8: 8, 9: 9.7 | 324 | 7843 | 2049 | 0 | 25 | 0 | wood 71, coins 65, ready 58, stone 23, store too small 12, tools 8, planks 3 | raid 13, flood 2, fire 9 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.9, 4: 2.6, 5: 3.2, 6: 4.2, 7: 5.3, 8: 6.2, 9: 7.6 | 249 | 3218 | 1848 | 0 | 28 | 0 | wood 101, coins 67, stone 28, ready 19, store too small 14, tools 7, planks 4 | raid 22, flood 9, fire 7 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 10033 | 1155 | 1114 | 0 | 164 | 66 | 0 | 13 |
| 2 | 3 | 39 | 6 | 24970 | 1260 | 1760 | 110 | 203 | 79 | 0 | 19 |
| 3 | 3 | 45 | 5 | 34731 | 2084 | 1776 | 158 | 255 | 84 | 0 | 23 |
| 4 | 4 | 47 | 5 | 6125 | 1843 | 1608 | 138 | 276 | 81 | 0 | 24 |
| 5 | 5 | 64 | 10 | 2950 | 1068 | 859 | 60 | 366 | 85 | 0 | 28 |
| 6 | 5 | 93 | 9 | 4928 | 2624 | 3905 | 5 | 519 | 82 | 0 | 32 |
| 7 | 5 | 145 | 1 | 3443 | 1278 | 4774 | 17 | 832 | 88 | 0 | 32 |
| 8 | 6 | 164 | 4 | 2228 | 1090 | 4370 | 0 | 1009 | 85 | 0 | 32 |
| 9 | 6 | 172 | 1 | 6484 | 1422 | 5324 | 303 | 1051 | 90 | 0 | 32 |
| 10 | 7 | 182 | 0 | 7056 | 246 | 4176 | 173 | 1114 | 86 | 0 | 34 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 3 | 9353 | 944 | 1426 | 113 | 161 | 72 | 0 | 15 |
| 2 | 3 | 45 | 3 | 23521 | 1132 | 1626 | 623 | 246 | 80 | 0 | 23 |
| 3 | 3 | 51 | 2 | 29742 | 1638 | 912 | 146 | 300 | 86 | 0 | 27 |
| 4 | 3 | 57 | 0 | 29376 | 1954 | 1944 | 77 | 369 | 96 | 0 | 33 |
| 5 | 5 | 68 | 6 | 6670 | 418 | 720 | 142 | 456 | 98 | 0 | 36 |
| 6 | 6 | 86 | 10 | 3016 | 690 | 1616 | 142 | 566 | 98 | 0 | 38 |
| 7 | 6 | 149 | 3 | 3263 | 2650 | 4121 | 0 | 1045 | 100 | 0 | 42 |
| 8 | 6 | 200 | 6 | 8192 | 1719 | 6874 | 0 | 1394 | 97 | 0 | 42 |
| 9 | 6 | 232 | 3 | 10963 | 1868 | 6805 | 136 | 1570 | 98 | 0 | 44 |
| 10 | 7 | 234 | 0 | 13558 | 744 | 7541 | 354 | 1594 | 100 | 0 | 44 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 8 | 13318 | 999 | 669 | 0 | 164 | 59 | 0 | 13 |
| 2 | 3 | 39 | 6 | 28110 | 18 | 1451 | 317 | 199 | 72 | 0 | 19 |
| 3 | 3 | 45 | 2 | 42594 | 1870 | 1593 | 447 | 234 | 84 | 0 | 23 |
| 4 | 3 | 51 | 3 | 36586 | 1715 | 1522 | 302 | 290 | 80 | 0 | 26 |
| 5 | 4 | 59 | 2 | 31678 | 2677 | 396 | 42 | 362 | 90 | 0 | 33 |
| 6 | 5 | 70 | 6 | 1923 | 1337 | 1142 | 39 | 448 | 87 | 0 | 35 |
| 7 | 6 | 120 | 1 | 13722 | 6803 | 7952 | 31 | 773 | 95 | 0 | 36 |
| 8 | 7 | 190 | 4 | 5696 | 9120 | 9967 | 66 | 1201 | 94 | 0 | 38 |
| 9 | 8 | 238 | 5 | 5470 | 15762 | 14136 | 192 | 1596 | 99 | 0 | 41 |
| 10 | 9 | 280 | 3 | 2241 | 16603 | 16574 | 542 | 2001 | 99 | 0 | 41 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 11 | 5319 | 1935 | 845 | 0 | 164 | 62 | 0 | 13 |
| 2 | 2 | 36 | 5 | 25626 | 2099 | 1780 | 195 | 194 | 71 | 0 | 17 |
| 3 | 3 | 45 | 10 | 40091 | 1329 | 1158 | 259 | 237 | 78 | 0 | 22 |
| 4 | 3 | 45 | 6 | 49476 | 1633 | 1362 | 380 | 237 | 80 | 0 | 23 |
| 5 | 5 | 58 | 4 | 3203 | 866 | 1845 | 118 | 398 | 86 | 0 | 28 |
| 6 | 5 | 112 | 10 | 6082 | 4243 | 3484 | 0 | 695 | 80 | 0 | 30 |
| 7 | 6 | 149 | 3 | 4372 | 5913 | 5000 | 143 | 1033 | 90 | 0 | 32 |
| 8 | 7 | 175 | 8 | 2606 | 5374 | 6081 | 0 | 1178 | 86 | 0 | 32 |
| 9 | 8 | 199 | 8 | 2603 | 6670 | 5414 | 53 | 1368 | 90 | 0 | 32 |
| 10 | 8 | 214 | 1 | 9167 | 13104 | 9960 | 138 | 1509 | 90 | 0 | 32 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 1659 | 264 | 1482 | 0 | 156 | 65 | 0 | 18 |
| 2 | 2 | 36 | 0 | 8632 | 1036 | 2100 | 168 | 186 | 74 | 0 | 20 |
| 3 | 3 | 57 | 8 | 9295 | 1772 | 1624 | 319 | 278 | 81 | 0 | 28 |
| 4 | 3 | 57 | 2 | 21890 | 2616 | 3538 | 147 | 314 | 87 | 0 | 31 |
| 5 | 5 | 82 | 9 | 6062 | 508 | 966 | 67 | 493 | 94 | 0 | 41 |
| 6 | 7 | 102 | 7 | 8307 | 742 | 844 | 17 | 650 | 98 | 0 | 46 |
| 7 | 7 | 164 | 8 | 4845 | 8877 | 8531 | 44 | 1037 | 99 | 0 | 46 |
| 8 | 8 | 245 | 6 | 1836 | 5384 | 4202 | 0 | 1559 | 95 | 0 | 46 |
| 9 | 8 | 285 | 2 | 5035 | 12931 | 14292 | 86 | 1789 | 100 | 0 | 46 |
| 10 | 9 | 324 | 4 | 7843 | 3151 | 6453 | 424 | 2049 | 100 | 0 | 46 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 0 | 9885 | 647 | 769 | 19 | 161 | 67 | 0 | 17 |
| 2 | 3 | 39 | 3 | 18963 | 187 | 1829 | 559 | 204 | 76 | 0 | 21 |
| 3 | 4 | 55 | 2 | 3375 | 1857 | 2384 | 107 | 281 | 84 | 0 | 29 |
| 4 | 5 | 100 | 8 | 5320 | 3899 | 3545 | 34 | 530 | 86 | 0 | 31 |
| 5 | 6 | 143 | 6 | 2054 | 3935 | 3584 | 197 | 972 | 85 | 0 | 38 |
| 6 | 7 | 183 | 0 | 8360 | 6780 | 6893 | 207 | 1305 | 89 | 0 | 40 |
| 7 | 8 | 200 | 0 | 16952 | 6485 | 7664 | 86 | 1468 | 87 | 0 | 40 |
| 8 | 9 | 223 | 0 | 6445 | 6273 | 6830 | 51 | 1631 | 92 | 0 | 42 |
| 9 | 9 | 240 | 2 | 10033 | 13230 | 11816 | 0 | 1781 | 85 | 0 | 42 |
| 10 | 9 | 249 | 0 | 3218 | 4183 | 1621 | 0 | 1848 | 90 | 0 | 42 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 25520, baskets 4, favours 184, favour coins 30826, friends 6, crates 80, crate planks 4625, crate stone 8905, parties 35, jobs 10, rescued 12, animal homes 2, crate tools 1976, keystones 2, settlement buildings 9, asks settlement 3, wolf hours 0, game % 81, forest % 83, lodge fish 6033.2, lodge coins 4309.4, settlement folk 55, settlement mood 56, settlement day 7.9, settlement plundered 1, heirs 0, soldiers 0
- seed 42, normal: finds 580, find coins 25816, baskets 4, favours 206, favour coins 31662, friends 8, crates 105, crate planks 8402, crate stone 14024, asks wedding 4, chapel coins -60, asks baby 9, asks favour 13, parties 40, rescued 12, jobs 5, animal homes 2, crate tools 2105, keystones 2, asks trade 2, settlement buildings 13, asks settlement 2, wolf hours 0, game % 66, forest % 86, lodge fish 8752.9, lodge coins 6252, settlement folk 50, settlement mood 77, settlement day 9.1, heirs 2, soldiers 0
- seed 7, easy: finds 554, find coins 26592, baskets 4, favours 265, favour coins 48986, friends 8, crates 92, crate planks 5947, crate stone 18571, asks wedding 4, chapel coins 120, asks baby 5, parties 35, jobs 17, rescued 12, crate tools 1704, animal homes 2, keystones 4, asks favour 4, asks trade 2, settlement buildings 9, asks settlement 3, wolf hours 0, game % 77, forest % 78, lodge fish 6261.2, lodge coins 4472.3, settlement folk 63, settlement mood 53, settlement day 8.8, heirs 2, soldiers 0
- seed 7, hard: finds 574, find coins 26408, baskets 4, favours 135, favour coins 26025, friends 6, parties 34, jobs 13, crates 70, crate planks 3755, rescued 11, animal homes 2, crate stone 11900, crate tools 1500, keystones 3, settlement buildings 8, asks settlement 5, wolf hours 0, game % 76, forest % 83, lodge fish 6026.6, lodge coins 4304.7, settlement folk 27, settlement mood 55, settlement day 6.6, settlement plundered 2, heirs 0, soldiers 0
- seed 99, normal: finds 584, find coins 28224, baskets 4, favours 189, favour coins 37004, friends 10, crates 80, crate stone 12752, crate planks 4220, asks wedding 4, chapel coins 555, asks baby 8, parties 34, jobs 11, rescued 12, asks favour 11, animal homes 2, keystones 3, crate tools 1612, asks settlement 6, settlement buildings 14, asks trade 2, wolf hours 0, game % 56, forest % 91, lodge fish 7103.4, lodge coins 5073.9, settlement folk 50, settlement mood 64, settlement day 6.5, settlement plundered 1, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 32616, baskets 4, favours 87, favour coins 16878, friends 7, crates 108, crate planks 6142, crate stone 14832, parties 26, jobs 10, rescued 12, animal homes 2, crate tools 2775, keystones 5, settlement buildings 14, asks settlement 7, wolf hours 0, game % 68, forest % 84, lodge fish 8195.2, lodge coins 5853.7, settlement folk 109, settlement mood 83, settlement day 6, settlement plundered 2, heirs 0, soldiers 0
