# Balance runs

Written by `npm run balance` (src/sim/bot.ts plays; 10 days each). The bot is steady, not clever: bread first, then homes, raw materials, the Town Hall. Chronicle counts only cover the last 80 entries.

| Run | TH reached (day) | Pop at end | Coins at end | Net coins/h at end | Hours with no food | Studies | Hours with a strike | What the next Town Hall waited for (hours) | Events (chronicle) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| seed 7, normal | 1: 0, 2: 0.4, 3: 2.7, 4: 3, 5: 4.3, 6: 5.3, 7: 6.6, 8: 7.3, 9: 9.3 | 206 | 10724 | 1222 | 0 | 27 | 0 | coins 64, store too small 62, wood 51, stone 28, ready 25, tools 7, planks 3 | flood 5, raid 9, fire 5 |
| seed 42, normal | 1: 0, 2: 0.4, 3: 1.5, 4: 1.7, 5: 2.4, 6: 3.4, 7: 5.5, 8: 8.5 | 271 | 13491 | 2192 | 0 | 35 | 0 | wood 119, coins 55, tools 31, stone 18, ready 8, planks 6, store too small 3 | raid 13, flood 4, fire 12, sickness 1 |
| seed 7, easy | 1: 0, 2: 0.3, 3: 2.6, 4: 2.7, 5: 4.1, 6: 4.8, 7: 6.4, 8: 7.2, 9: 8.6, 10: 10 | 236 | 7781 | 1809 | 0 | 28 | 0 | coins 110, ready 53, stone 47, planks 17, wood 7, store too small 6 | raid 6, fire 6, sickness 2, flood 5 |
| seed 7, hard | 1: 0, 2: 0.5, 3: 2.5, 4: 4.3, 5: 5.3, 6: 7.5, 7: 8.9 | 227 | 3731 | 1445 | 0 | 24 | 0 | stone 63, coins 55, ready 54, wood 45, tools 16, planks 4, store too small 3 | fire 6, flood 5, raid 13 |
| seed 99, normal | 1: 0, 2: 0.4, 3: 1, 4: 3.2, 5: 3.5, 6: 6.1, 7: 7.1, 8: 8.8 | 258 | 1452 | 2032 | 0 | 35 | 0 | wood 87, stone 47, ready 41, coins 33, tools 18, planks 7, store too small 7 | raid 17, flood 4, fire 9 |
| seed 1234, normal | 1: 0, 2: 0.8, 3: 1.5, 4: 1.8, 5: 2, 6: 3.3, 7: 6.7, 8: 8.6 | 298 | 20077 | 2584 | 0 | 28 | 0 | stone 110, wood 43, coins 33, store too small 27, ready 10, planks 9, tools 8 | flood 7, raid 16, fire 6 |

## seed 7, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 2482 | 271 | 1276 | 0 | 121 | 62 | 0 | 12 |
| 2 | 2 | 42 | 11 | 9669 | 1231 | 2100 | 439 | 211 | 64 | 0 | 16 |
| 3 | 4 | 51 | 12 | 4767 | 2232 | 1142 | 187 | 281 | 78 | 0 | 21 |
| 4 | 4 | 51 | 8 | 4099 | 3207 | 2220 | 135 | 296 | 78 | 0 | 23 |
| 5 | 5 | 77 | 4 | 2040 | 3209 | 3348 | 123 | 417 | 84 | 0 | 28 |
| 6 | 6 | 94 | 4 | 1650 | 5845 | 4650 | 55 | 524 | 80 | 0 | 30 |
| 7 | 7 | 146 | 0 | 4181 | 6893 | 8091 | 238 | 857 | 87 | 0 | 30 |
| 8 | 8 | 173 | 0 | 10452 | 8678 | 10167 | 91 | 1018 | 83 | 0 | 30 |
| 9 | 8 | 189 | 0 | 8473 | 13619 | 13439 | 346 | 1110 | 87 | 0 | 30 |
| 10 | 9 | 206 | 2 | 10724 | 4316 | 10495 | 313 | 1222 | 87 | 0 | 32 |

## seed 42, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 13 | 6209 | 916 | 1775 | 453 | 181 | 63 | 0 | 13 |
| 2 | 4 | 47 | 6 | 4997 | 1922 | 1629 | 932 | 230 | 74 | 0 | 22 |
| 3 | 5 | 74 | 3 | 6880 | 2430 | 2239 | 195 | 393 | 81 | 0 | 23 |
| 4 | 6 | 110 | 10 | 592 | 2856 | 3326 | 140 | 628 | 82 | 0 | 28 |
| 5 | 6 | 127 | 3 | 1722 | 5470 | 5920 | 0 | 880 | 84 | 0 | 33 |
| 6 | 7 | 160 | 1 | 2794 | 2175 | 4958 | 0 | 1123 | 90 | 0 | 34 |
| 7 | 7 | 204 | 0 | 233 | 2990 | 7476 | 76 | 1364 | 90 | 0 | 34 |
| 8 | 7 | 234 | 10 | 2832 | 4379 | 7630 | 0 | 1733 | 82 | 0 | 39 |
| 9 | 8 | 246 | 8 | 5222 | 6219 | 6313 | 0 | 1887 | 86 | 0 | 39 |
| 10 | 8 | 271 | 7 | 13491 | 6762 | 10174 | 0 | 2192 | 85 | 0 | 39 |

## seed 7, easy

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 0 | 16329 | 1018 | 923 | 0 | 122 | 65 | 0 | 12 |
| 2 | 2 | 42 | 11 | 36196 | 1920 | 2100 | 251 | 211 | 64 | 0 | 16 |
| 3 | 4 | 51 | 13 | 51075 | 2287 | 1370 | 140 | 248 | 76 | 0 | 20 |
| 4 | 4 | 51 | 11 | 67767 | 3831 | 2509 | 193 | 248 | 74 | 0 | 21 |
| 5 | 6 | 91 | 8 | 1135 | 4098 | 2263 | 10 | 493 | 82 | 0 | 28 |
| 6 | 6 | 118 | 1 | 7170 | 5857 | 6129 | 188 | 663 | 86 | 0 | 30 |
| 7 | 7 | 166 | 0 | 8066 | 9276 | 10125 | 60 | 945 | 86 | 0 | 30 |
| 8 | 8 | 204 | 4 | 7760 | 15368 | 14363 | 136 | 1160 | 86 | 0 | 30 |
| 9 | 9 | 227 | 12 | 2829 | 10227 | 8597 | 329 | 1576 | 85 | 0 | 32 |
| 10 | 10 | 236 | 0 | 7781 | 10361 | 7916 | 147 | 1809 | 86 | 0 | 33 |

## seed 7, hard

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 24 | 2 | 5415 | 2084 | 720 | 406 | 121 | 67 | 0 | 11 |
| 2 | 2 | 36 | 5 | 16077 | 2230 | 1251 | 1042 | 181 | 67 | 0 | 16 |
| 3 | 3 | 45 | 8 | 25536 | 771 | 555 | 413 | 218 | 76 | 0 | 20 |
| 4 | 3 | 45 | 1 | 4787 | 1609 | 1613 | 96 | 251 | 79 | 0 | 23 |
| 5 | 4 | 53 | 3 | 4673 | 3142 | 1231 | 59 | 308 | 84 | 0 | 26 |
| 6 | 5 | 72 | 8 | 796 | 2028 | 1377 | 153 | 391 | 79 | 0 | 30 |
| 7 | 5 | 117 | 6 | 1116 | 3996 | 3450 | 0 | 629 | 84 | 0 | 30 |
| 8 | 6 | 160 | 3 | 2850 | 3912 | 5739 | 62 | 955 | 83 | 0 | 30 |
| 9 | 7 | 190 | 6 | 3268 | 3668 | 5226 | 60 | 1107 | 87 | 0 | 30 |
| 10 | 7 | 227 | 6 | 3731 | 5700 | 7284 | 135 | 1445 | 83 | 0 | 32 |

## seed 99, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 36 | 3 | 4081 | 60 | 559 | 246 | 191 | 72 | 0 | 17 |
| 2 | 3 | 45 | 10 | 21276 | 2061 | 1647 | 435 | 224 | 74 | 0 | 19 |
| 3 | 3 | 51 | 6 | 23490 | 1674 | 1740 | 73 | 319 | 87 | 0 | 26 |
| 4 | 5 | 80 | 10 | 1658 | 3846 | 2211 | 82 | 487 | 93 | 0 | 31 |
| 5 | 5 | 136 | 7 | 13094 | 4074 | 4629 | 0 | 794 | 89 | 0 | 36 |
| 6 | 5 | 193 | 8 | 4005 | 4437 | 4951 | 50 | 1430 | 89 | 0 | 39 |
| 7 | 6 | 199 | 2 | 9928 | 6982 | 7276 | 190 | 1679 | 96 | 0 | 42 |
| 8 | 7 | 223 | 6 | 8670 | 9316 | 7308 | 372 | 1826 | 96 | 0 | 43 |
| 9 | 8 | 238 | 3 | 3858 | 1488 | 2608 | 152 | 1952 | 96 | 0 | 43 |
| 10 | 8 | 258 | 0 | 1452 | 1814 | 9 | 253 | 2032 | 96 | 0 | 43 |

## seed 1234, normal

| Day | TH | Pop | Idle | Coins | Wood | Stone | Bread | Net coins/h | Mood | Strikes | Buildings |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 2 | 30 | 6 | 8039 | 242 | 772 | 0 | 152 | 57 | 0 | 13 |
| 2 | 5 | 50 | 4 | 2766 | 171 | 284 | 384 | 272 | 81 | 0 | 23 |
| 3 | 5 | 104 | 4 | 6002 | 4278 | 3598 | 54 | 546 | 83 | 0 | 28 |
| 4 | 6 | 130 | 7 | 1074 | 5308 | 2219 | 27 | 746 | 85 | 0 | 29 |
| 5 | 6 | 164 | 12 | 6794 | 5284 | 2548 | 0 | 1140 | 81 | 0 | 38 |
| 6 | 6 | 191 | 5 | 7175 | 5642 | 4719 | 66 | 1394 | 87 | 0 | 38 |
| 7 | 7 | 226 | 1 | 3788 | 1979 | 3691 | 296 | 1618 | 84 | 0 | 38 |
| 8 | 7 | 258 | 2 | 11230 | 8604 | 5575 | 174 | 1873 | 90 | 0 | 38 |
| 9 | 8 | 283 | 2 | 5184 | 2853 | 3463 | 194 | 2475 | 86 | 0 | 40 |
| 10 | 8 | 298 | 0 | 20077 | 13048 | 7306 | 325 | 2584 | 90 | 0 | 41 |

## The lodge, the chapel and the settlement

- seed 7, normal: finds 580, find coins 29424, baskets 4, jobs 15, favours 141, favour coins 31958, friends 5, parties 35, rescued 12, crates 86, crate planks 4559, crate stone 10553, animal homes 2, crate tools 1637, keystones 4, settlement buildings 8, asks settlement 3, wolf hours 0, game % 79, forest % 83, lodge fish 6408.5, lodge coins 4577.5, settlement folk 55, settlement mood 60, settlement day 8.8, heirs 0, soldiers 0
- seed 42, normal: finds 580, find coins 32160, baskets 4, jobs 13, favours 78, favour coins 15501, friends 7, parties 40, rescued 12, crates 98, crate planks 7339, crate tools 2116, crate stone 16147, animal homes 2, keystones 3, settlement buildings 14, asks settlement 4, wolf hours 0, game % 71, forest % 86, lodge fish 10595.2, lodge coins 7568, settlement folk 120, settlement mood 68, settlement day 7.3, settlement plundered 1, heirs 0, soldiers 0
- seed 7, easy: finds 585, find coins 30544, baskets 4, jobs 19, favours 236, favour coins 57933, friends 6, parties 35, rescued 12, crates 87, crate stone 13371, crate planks 6087, crate tools 2516, animal homes 2, keystones 5, settlement buildings 22, asks settlement 7, wolf hours 0, game % 75, forest % 82, lodge fish 6209.7, lodge coins 4435.5, settlement folk 192, settlement mood 76, settlement day 5.9, settlement plundered 2, heirs 0, soldiers 0
- seed 7, hard: finds 574, find coins 24512, baskets 4, favours 150, favour coins 25900, friends 7, jobs 8, crates 80, crate planks 4504, crate stone 12585, parties 35, rescued 12, animal homes 2, crate tools 1360, keystones 2, settlement buildings 8, asks settlement 3, wolf hours 0, game % 77, forest % 83, lodge fish 6285.5, lodge coins 4489.7, settlement folk 27, settlement mood 57, settlement day 7.8, settlement plundered 1, heirs 0, soldiers 0
- seed 99, normal: finds 580, find coins 30416, baskets 4, favours 147, favour coins 22919, friends 9, jobs 15, crates 89, crate planks 6989, crate stone 14366, asks wedding 4, chapel coins -350, parties 34, asks baby 8, rescued 12, animal homes 2, asks favour 14, crate tools 2031, keystones 4, settlement buildings 22, asks trade 2, asks settlement 6, wolf hours 0, game % 60, forest % 92, lodge fish 8537.5, lodge coins 6098.2, settlement folk 189, settlement mood 86, settlement day 6.6, settlement plundered 1, heirs 2, soldiers 0
- seed 1234, normal: finds 554, find coins 32872, baskets 4, jobs 10, favours 149, favour coins 32163, friends 9, parties 26, rescued 12, animal homes 2, keystones 3, crates 98, crate planks 7755, crate stone 17180, settlement buildings 22, crate tools 3178, asks settlement 10, wolf hours 0, game % 56, forest % 83, lodge fish 9375.6, lodge coins 6696.9, settlement folk 267, settlement mood 89, settlement day 4.3, settlement plundered 3, heirs 0, soldiers 0
