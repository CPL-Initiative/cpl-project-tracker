import { Page, Section, useState, useRef, useEffect, useGrokTheme } from "grok/canvas";
import type { ReactNode, CSSProperties } from "grok/canvas";

type Cell = string | number | number[];
type Fmt = "t" | "n" | "r" | "dt" | "ch" | "s";
interface Col { h: string; i: number; f: Fmt; left?: boolean; g?: string; tone?: boolean }

const GOLD_BG = "#F5E6B5";
const GOLD_ON = "#E8C35A";
const GOLD_LINE = "#C9A43E";
const NAVY = "#002F6D";
const HEAD_BG = "#E6EEF7";
const HEAD_INK = "#1B2533";
const UP_INK = "#095A26";
const DOWN_INK = "#9C1219";
const COBALT = "#0047AB";
const CHIP = "No default credit set up";
const SERIF = "'Playfair Display', Georgia, serif";
const WASH = "radial-gradient(circle at 60% 55%, rgba(205, 226, 245, 0.45), rgba(205, 226, 245, 0) 32%), linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 55%, #F5FAFF 76%, #EAF4FB 100%)";
// Dark mode: the same left-to-right wash in dark inks, so light text keeps its contrast.
const WASH_DARK = "radial-gradient(circle at 60% 55%, rgba(40, 78, 120, 0.35), rgba(40, 78, 120, 0) 32%), linear-gradient(90deg, #14181F 0%, #14181F 55%, #16202C 76%, #18283A 100%)";
const GRIP = "#6F86A6";
const MIN_COL = 48;
const ASOF = new Date(2026, 11, 7);
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const TREND: Record<string, number[]> = {
  students: [49694, 49695, 49696, 49734, 49830, 49833, 49933, 49955, 49957, 49957, 50177, 50242, 50621, 50635, 50671, 50665, 50666, 50672, 50742, 50839, 50844, 50874, 50874, 50885, 50896, 50968, 50995, 51004, 51041, 51041, 51059, 51127, 51195, 51265, 51387, 51472, 51472, 51473, 51543, 51604, 51657, 51731, 51762, 51762, 51769, 51792, 51850, 51953, 52016, 52067, 52068, 52089, 52299, 52302, 52332, 52359, 52359, 52385, 52424, 52463, 52744, 54714, 54755, 54963, 54964, 55020, 55046, 55064, 55133, 57399, 57414, 57422, 57439, 57447, 57465, 57518, 57567, 57664, 57664, 57776, 58020, 58469, 58701, 59130, 59130, 59162, 59246, 59278, 59335, 59337, 59337, 59466, 59466, 59544, 60002, 60301, 60329, 60347, 60347, 60350, 60613, 60666, 60683, 60786, 60882, 60902, 61083, 61203, 61251, 61276, 61276, 61276, 61279, 61279, 61314, 61488, 61493, 61561, 61694, 61695, 61695, 61695],
  students_military: [26689, 26689, 26689, 26723, 26817, 26817, 26906, 26924, 26924, 26924, 26932, 26935, 27310, 27324, 27358, 27352, 27353, 27357, 27417, 27490, 27494, 27524, 27524, 27534, 27540, 27590, 27610, 27617, 27648, 27648, 27659, 27712, 27764, 27817, 27935, 28019, 28019, 28020, 28089, 28143, 28191, 28257, 28286, 28286, 28292, 28310, 28343, 28443, 28458, 28501, 28501, 28513, 28572, 28573, 28592, 28612, 28612, 28619, 28654, 28682, 28868, 28884, 28920, 28974, 28974, 29022, 29044, 29057, 29119, 29139, 29154, 29154, 29165, 29171, 29187, 29237, 29287, 29380, 29380, 29490, 29722, 30170, 30403, 30829, 30653, 30685, 30926, 30953, 31002, 31000, 31000, 31124, 31124, 31200, 31638, 31930, 31947, 31960, 31960, 31960, 32214, 32265, 32275, 32374, 32382, 32400, 32580, 32693, 32724, 32746, 32746, 32746, 32746, 32746, 32781, 32948, 32960, 33022, 33270, 33271, 33271, 33271],
  students_workforce: [23085, 23086, 23087, 23092, 23097, 23099, 23110, 23114, 23116, 23116, 23328, 23390, 23394, 23394, 23396, 23396, 23396, 23398, 23409, 23433, 23434, 23435, 23435, 23436, 23440, 23464, 23471, 23473, 23479, 23479, 23487, 23502, 23517, 23534, 23538, 23539, 23539, 23539, 23540, 23548, 23553, 23561, 23563, 23563, 23563, 23568, 23593, 23596, 23644, 23652, 23653, 23663, 23815, 23817, 23829, 23837, 23837, 23857, 23861, 23872, 23969, 25924, 25929, 26083, 26084, 26092, 26096, 26101, 26108, 28354, 28355, 28363, 28369, 28371, 28373, 28376, 28375, 28379, 28379, 28381, 28393, 28394, 28394, 28399, 28575, 28575, 28419, 28424, 28435, 28439, 28439, 28445, 28445, 28448, 28470, 28478, 28488, 28493, 28494, 28497, 28507, 28510, 28519, 28523, 28611, 28614, 28615, 28623, 28639, 28642, 28642, 28642, 28645, 28645, 28645, 28652, 28647, 28654, 28540, 28540, 28540, 28540],
  students_apprentice: [589, 589, 589, 589, 590, 590, 595, 595, 595, 595, 802, 849, 849, 849, 850, 850, 850, 850, 850, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 851, 850, 850, 851, 851, 851, 851, 851, 853, 853, 853, 853, 853, 853, 853, 853, 856, 948, 949, 949, 949, 949, 949, 949, 949, 949, 950, 951, 951, 952, 952, 952, 952, 953, 953, 953, 953, 953, 953, 952, 958, 958, 958, 958, 958, 958, 958, 958, 959, 959, 959, 959, 959, 960, 960, 960, 960, 960, 962, 962, 963, 965, 965, 965, 966, 965, 965, 965, 965, 965, 965, 965, 965, 966, 966, 967, 967, 967, 967],
  eligible_units: [216363, 216363, 216247, 216410, 216743, 216634, 217804, 217917, 217917, 217917, 221083, 221949, 223095, 223260, 223388, 223364, 223369, 223383, 223695, 224157, 216544, 216681, 216681, 216728, 216768, 216974, 217182, 217230, 217484, 217484, 217532, 217943, 218354, 218774, 219491, 220008, 220008, 220013, 220385, 220815, 221128, 221712, 222065, 222065, 222102, 222220, 222793, 223295, 223712, 223981, 223981, 224071, 225549, 225552, 225755, 225871, 225871, 226353, 226591, 226858, 228632, 237769, 237897, 238948, 238948, 239384, 239728, 239852, 239997, 276150, 276206, 276212, 276293, 276338, 276481, 276697, 276805, 276979, 276979, 277470, 278363, 279034, 279722, 282905, 282905, 283067, 283250, 283370, 283755, 283735, 283735, 284972, 284972, 285315, 286885, 288749, 289254, 289333, 289345, 289345, 289564, 289832, 289918, 290354, 292354, 292472, 292997, 293332, 293507, 293878, 293878, 293878, 293878, 293878, 294185, 294758, 294963, 295096, 295088, 295093, 295093, 295093],
  transcribed_units: [76262, 76262, 76202, 76215, 76427, 76702, 76815, 76815, 76815, 76815, 79417, 80280, 80308, 80324, 80334, 80334, 80334, 80337, 80362, 80443, 72558, 72562, 72562, 72562, 72581, 72638, 72750, 72770, 72824, 72824, 72824, 72899, 72974, 73055, 73055, 73009, 73009, 73009, 73024, 73429, 73429, 73473, 73561, 73561, 73561, 73561, 73584, 73616, 73948, 73997, 73997, 74000, 74525, 74525, 74572, 74764, 74764, 74764, 74841, 74894, 74973, 82655, 82760, 83450, 83450, 83690, 83735, 83771, 83921, 83842, 83842, 83842, 83862, 83908, 84038, 84057, 84341, 84341, 84341, 84400, 84405, 84477, 84630, 84684, 84684, 84684, 84684, 84687, 84747, 84758, 84758, 84872, 84872, 84953, 85004, 85069, 85299, 85299, 85299, 85299, 85352, 85384, 85407, 85413, 86885, 86885, 86885, 86887, 87091, 87191, 87191, 87191, 87191, 87191, 87199, 89279, 89451, 89498, 88941, 88941, 88941, 88942],
};

const T1: Cell[][] = [
["CPL headcount in MAP", "61,695", "+2,229 · +3.7%", "+12,001 · +24.1%", TREND.students],
["Military students", "33,271", "+2,147 · +6.9%", "+6,582 · +24.7%", TREND.students_military],
["Workforce and other students", "28,540", "+95 · +0.3%", "+5,455 · +23.6%", TREND.students_workforce],
["Apprentice students", "967", "+8 · +0.8%", "+378 · +64.2%", TREND.students_apprentice],
["Applied units", "295,093", "+10,121 · +3.6%", "+78,730 · +36.4%", TREND.eligible_units],
["Transcribed units", "88,942", "+4,070 · +4.8%", "+12,680 · +16.6%", TREND.transcribed_units],
];

const T2: Cell[][] = [
["San Diego City College", 6787, 15634, 9245, "—", "2026-12-01", [167, 656]],
["San Diego Mesa College", 5934, 16290, 9548, "—", "2026-12-01", [150, 598]],
["Chaffey College", 3766, 21094, 2399, "—", "2026-12-02", [243, 2926]],
["San Diego Miramar College", 3654, 13293, 6295, "—", "2026-12-01", [151, 603]],
["Merced College", 3352, 10061, 9856, "—", "2026-10-16", "<10"],
["City College of San Francisco", 2912, 14168, 249, "—", "2026-12-04", [722, 4524]],
["Los Angeles Pierce College", 2685, 37691, 1190, "No default credit set up", "2026-12-04", [2356, 36449]],
["Moreno Valley College", 2645, 13920, 13178, "—", "2026-12-06", [217, 1768]],
["Cabrillo College", 2079, 9871, 7120, "—", "2026-12-03", [1866, 8594]],
["Coastline Community College", 1088, 3708, 0, "No default credit set up", "2026-10-26", [191, 428]],
["Southwestern College", 1018, 3420, 0, "—", "2026-11-10", [251, 646]],
["De Anza College", 1010, 5080, 58, "—", "2026-11-04", [29, 144]],
["Santiago Canyon College", 949, 17818, 3395, "—", "2026-10-29", [535, 5230]],
["Riverside City College", 946, 4582, 4582, "—", "2026-12-02", [117, 611]],
["Norco College", 930, 8192, 3992, "—", "2026-12-01", [177, 1923]],
["Grossmont College", 895, 0, 0, "No default credit set up", "2026-11-16", [894, 0]],
["Long Beach City College", 895, 6180, 0, "—", "2026-11-20", [293, 2076]],
["West Los Angeles College", 813, 9185, 7810, "—", "2026-12-01", [43, 605]],
["Fresno City College", 808, 3022, 0, "—", "2026-11-13", [244, 1452]],
["Mt. San Antonio College", 734, 2932, 0, "—", "2025-10-20", 0],
["Bakersfield College", 670, 9141, 1358, "—", "2026-12-03", [81, 822]],
["Santa Ana College", 648, 2522, 370, "—", "2026-12-03", [124, 412]],
["Cypress College", 642, 2324, 131, "—", "2026-11-03", "<10"],
["Fullerton College", 568, 1111, 7, "—", "2026-04-20", 0],
["Mt. San Jacinto College", 546, 2103, 0, "—", "2026-09-28", "<10"],
["East Los Angeles College", 542, 1593, 84, "—", "2026-12-04", [355, 1044]],
["College of the Canyons", 541, 1634, 0, "—", "2026-12-04", [31, 93]],
["College of the Desert", 492, 2870, 906, "—", "2026-12-01", [85, 591]],
["San Joaquin Delta College", 486, 1452, 0, "—", "2026-12-03", [18, 54]],
["Los Angeles Trade Technical College", 481, 1404, 0, "—", "2026-11-10", [422, 1236]],
["El Camino College", 462, 4149, 9, "—", "2026-03-30", 0],
["Modesto Junior College", 452, 2735, 1724, "—", "2026-12-04", [70, 478]],
["Santa Rosa Junior College", 450, 1800, 0, "—", "2026-12-03", [11, 44]],
["Saddleback College", 434, 2532, 0, "—", "2026-11-12", [375, 2190]],
["San Bernardino Valley College", 383, 2727, 748, "—", "2026-12-04", [20, 104]],
["Los Angeles Valley College", 366, 1820, 945, "—", "2026-08-25", "<10"],
["Victor Valley College", 350, 1044, 0, "—", "2026-11-23", [14, 39]],
["Lemoore College", 330, 1101, 192, "—", "2026-12-02", [23, 66]],
["Sierra College", 330, 1650, 0, "—", "2026-10-27", "<10"],
["Napa Valley College", 304, 1230, 1170, "—", "2026-12-03", [256, 1188]],
["Irvine Valley College", 298, 2026, 1390, "—", "2026-11-20", [188, 1704]],
["Cuesta College", 290, 128, 58, "No default credit set up", "2026-11-30", [29, 58]],
["Antelope Valley College", 285, 1151, 0, "—", "2026-11-12", "<10"],
["Los Medanos College", 285, 99, 9, "No default credit set up", "2026-12-04", [48, 8]],
["Los Angeles City College", 260, 0, 0, "No default credit set up", "2026-11-23", [111, 0]],
["Moorpark College", 242, 14, 4, "No default credit set up", "2026-10-26", [15, 0]],
["Glendale Community College", 233, 1456, 0, "—", "2026-12-01", [11, 66]],
["Citrus College", 220, 856, 0, "—", "2026-09-08", "<10"],
["Los Angeles Harbor College", 209, 615, 0, "—", "2026-10-28", [96, 285]],
["Ventura College", 207, 1056, 0, "—", "2026-12-03", [34, 176]],
["Clovis Community College", 201, 1201, 0, "—", "2026-11-20", [12, 72]],
["Cerro Coso Community College", 196, 1120, 106, "—", "2026-12-01", [30, 226]],
["Shasta College", 196, 1179, 0, "—", "2026-12-04", [14, 84]],
["Diablo Valley College", 186, 567, 0, "—", "2026-09-17", [15, 45]],
["College of San Mateo", 182, 546, 0, "—", "2025-08-18", 0],
["Los Angeles Mission College", 182, 955, 0, "—", "2026-10-22", [28, 15]],
["Golden West College", 177, 980, 0, "—", "2026-12-02", [81, 404]],
["Mission College", 177, 1581, 12, "—", "2026-12-03", [33, 298]],
["Cerritos College", 176, 637, 0, "—", "2026-11-25", "<10"],
["College of the Sequoias", 174, 870, 0, "—", "2026-03-25", 0],
["Oxnard College", 169, 672, 0, "—", "2026-12-03", [13, 52]],
["Barstow Community College", 155, 2093, 0, "—", "2026-10-26", [16, 199]],
["Chabot College", 155, 15, 0, "No default credit set up", "2026-12-04", [138, 15]],
["Cuyamaca College", 153, 0, 0, "No default credit set up", "2026-12-01", [60, 0]],
["Pasadena City College", 147, 298, 0, "—", "2026-10-30", [14, 28]],
["Allan Hancock College", 145, 580, 0, "—", "2026-10-28", "<10"],
["Evergreen Valley College", 145, 964, 0, "—", "2026-10-30", [31, 306]],
["Lassen College", 140, 420, 0, "—", "2025-10-20", 0],
["Reedley College", 140, 568, 0, "No default credit set up", "2026-11-18", [13, 38]],
["Ohlone College", 138, 0, 0, "No default credit set up", "2026-12-01", "<10"],
["Las Positas College", 137, 807, 0, "—", "2026-12-01", [113, 671]],
["Monterey Peninsula College", 136, 4, 0, "No default credit set up", "2026-03-09", 0],
["Solano Community College", 136, 948, 12, "—", "2026-10-30", [14, 106]],
["Rio Hondo College", 134, 786, 0, "—", "2026-11-19", [134, 786]],
["San Jose City College", 131, 660, 0, "—", "2026-11-16", [15, 66]],
["Sacramento City College", 128, 0, 0, "No default credit set up", "2026-12-03", [32, 0]],
["Butte College", 123, 0, 0, "No default credit set up", "2026-10-21", [113, 0]],
["Hartnell College", 111, 332, 0, "—", "2026-11-18", [75, 227]],
["Skyline College", 105, 315, 0, "—", "2025-08-18", 0],
["College of the Redwoods", 93, 267, 0, "—", "2026-11-20", [58, 168]],
["Santa Barbara City College", 89, 0, 0, "No default credit set up", "2025-05-16", 0],
["Porterville College", 87, 435, 0, "—", "2026-11-12", [64, 320]],
["Copper Mountain College", 85, 303, 0, "—", "2026-11-25", "<10"],
["Laney College", 84, 492, 0, "—", "2026-11-04", [33, 198]],
["Coalinga College", 79, 438, 320, "—", "2026-12-03", [77, 432]],
["Foothill College", 76, 304, 0, "—", "2026-10-27", "<10"],
["West Valley College", 75, 444, 0, "—", "2026-11-16", [20, 114]],
["Merritt College", 67, 586, 6, "—", "2026-10-14", [52, 490]],
["Gavilan College", 61, 0, 0, "No default credit set up", "2026-12-03", [32, 0]],
["American River College", 57, 171, 0, "—", "2026-12-04", [51, 153]],
["Yuba College", 55, 0, 0, "No default credit set up", "2026-12-04", [55, 0]],
["Madera College", 53, 216, 4, "—", "2026-12-01", [11, 65]],
["Berkeley City College", 52, 312, 0, "—", "2026-10-07", [35, 210]],
["Columbia College", 41, 312, 0, "No default credit set up", "2026-12-04", [23, 162]],
["Compton College", 35, 173, 0, "—", "2026-12-04", [14, 42]],
["Cañada College", 30, 90, 0, "—", "2025-08-18", 0],
["College of Alameda", 30, 180, 0, "—", "2026-10-15", [16, 96]],
["Palo Verde College", 29, 449, 422, "—", "2026-11-06", [12, 270]],
["Crafton Hills College", 26, 182, 0, "—", "2026-11-11", "<10"],
["College of the Siskiyous", 19, 0, 0, "No default credit set up", "2026-10-22", [19, 0]],
["Contra Costa College", 18, 5, 0, "No default credit set up", "2026-12-04", [16, 0]],
["Orange Coast College", 14, 0, 0, "No default credit set up", "2026-11-17", [13, 0]],
["Feather River College", 12, 0, 0, "No default credit set up", "2026-11-20", "<10"],
["Taft College", 12, 0, 0, "No default credit set up", "2026-08-13", "<10"],
["Woodland Community College", 10, 22, 0, "—", "2026-11-05", "<10"],
["Mendocino College", "<10", "—", "—", "—", "2025-11-04", "—"],
["Santa Monica College", "<10", "—", "—", "—", "2026-09-09", "—"],
["MiraCosta College", "<10", "—", "—", "—", "2025-01-31", "—"],
["Imperial Valley College", "<10", "—", "—", "—", "2025-01-31", "—"],
["College of Marin", "<10", "—", "—", "No default credit set up", "2026-08-31", "—"],
["Los Angeles Southwest College", "<10", "—", "—", "—", "2026-12-02", "—"],
["California State University Los Angeles", 0, 0, 0, "—", "—", 0],
["Cosumnes River College", 0, 0, 0, "—", "—", 0],
["Folsom Lake College", 0, 0, 0, "—", "—", 0],
["Lake Tahoe Community College", 0, 0, 0, "—", "—", 0],
["Palomar College", 0, 0, 0, "—", "—", 0],
];
const T2T: Cell[] = ["All colleges, students counted once", 61695, 295093, 88942, "—", "—", [12716, 86469]];

const T4: Cell[][] = [
["Military", 32979, 150514, 4.56, 16218, 0.49],
["Credit by Exam", 17253, 38930, 2.26, 36972, 2.14],
["Standardized Assessment", 7972, 66362, 8.32, 13793, 1.73],
["Industry Certification", 1665, 19005, 11.41, 15863, 9.53],
["Portfolio Review", 603, 14479, 24.01, 1548, 2.57],
["Other", 104, 45, 0.43, 10, 0.10],
["More than one type", 429, 5703, 13.29, 4533, 10.57],
["Not recorded", 690, 54, 0.08, 3, 0.00],
];
const T4T: Cell[] = ["All students, counted once", 61695, 295093, 4.78, 88942, 1.44];
const T5: Cell[][] = [
["Military training", 32953, 150411, 4.56, 16191, 0.49],
["High school coursework", 14071, 31484, 2.24, 30020, 2.13],
["Self-study, exam preparation, other", 9301, 54825, 5.89, 16573, 1.78],
["Noncredit, community education and contract education", 1221, 4131, 3.38, 4054, 3.32],
["Industry certification, apprenticeship, and other learning", 4149, 54242, 13.07, 22103, 5.33],
];
const COMBINED_MODE = "Industry certification, apprenticeship, and other learning";

const C1: Col[] = [
  { h: "Measure", i: 0, f: "t" }, { h: "Today", i: 1, f: "t" },
  { h: "30-day increase", i: 2, f: "t", tone: true }, { h: "Quarterly increase", i: 3, f: "t", tone: true },
  { h: "Trend", i: 4, f: "s" },
];
const C2: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n" }, { h: "Applied units", i: 2, f: "n" }, { h: "Transcribed units", i: 3, f: "n" },
  { h: "Default credit", i: 4, f: "t" }, { h: "Last activity", i: 5, f: "dt" }, { h: "Change since Aug 8", i: 6, f: "ch", tone: true },
];
const typeCols = (first: string): Col[] => [
  { h: first, i: 0, f: "t" }, { h: "Students", i: 1, f: "n" }, { h: "Applied units", i: 2, f: "n" },
  { h: "Applied per student", i: 3, f: "r" }, { h: "Transcribed units", i: 4, f: "n" },
  { h: "Transcribed per student", i: 5, f: "r" },
];
const C4: Col[] = typeCols("CPL type");
const C5: Col[] = typeCols("Mode of learning");

const PRIV = "<10 means fewer than 10 students, hidden for privacy; a dash beside it hides the units, which could let a reader work the small number out. Zero is shown as 0.";

function fmtDate(iso: string): string {
  if (!iso || iso === "—") return "—";
  const parts = iso.split("-").map((p: string) => Number(p));
  const y = parts[0];
  const m = parts[1];
  const d = parts[2];
  const dt = new Date(y, m - 1, d);
  const days = Math.round((ASOF.getTime() - dt.getTime()) / 86400000);
  return MONTHS[m - 1] + " " + d + ", " + y + " · " + days + "d";
}

function fmt(v: Cell | undefined, f: Fmt): string {
  if (v === undefined) return "—";
  if (f === "dt") return typeof v === "string" ? fmtDate(v) : "—";
  if (f === "ch") {
    if (v === "<10") return "<10";
    if (v === "—") return "—";
    if (v === 0) return "0";
    if (Array.isArray(v) && v.length >= 2) return "+" + v[0].toLocaleString("en-US") + " students · +" + v[1].toLocaleString("en-US") + " applied units";
    return "—";
  }
  if (Array.isArray(v)) return "";
  if (typeof v === "string") return v;
  if (f === "r") return v.toFixed(2);
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function rank(v: Cell | undefined): [number, number | string] {
  if (Array.isArray(v)) return typeof v[0] === "number" ? [0, v[0]] : [2, 0];
  if (typeof v === "number") return [0, v];
  if (v === "<10") return [1, 0];
  if (typeof v === "string" && v !== "—") return [0, v];
  return [2, 0];
}

function Spark({ values }: { values: number[] }) {
  const w = 110;
  const h = 28;
  const pad = 2;
  if (values.length < 2) return null;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const span = hi - lo || 1;
  const pts = values.map((v: number, i: number) => {
    const x = pad + (i / (values.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - lo) / span) * (h - pad * 2);
    return x.toFixed(2) + "," + y.toFixed(2);
  });
  const last = pts[pts.length - 1].split(",");
  return (
    <svg width={w} height={h} viewBox={"0 0 " + w + " " + h} aria-hidden="true" style={{ display: "block", color: NAVY, margin: "0 auto" }}>
      <polyline points={pts.join(" ")} fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={Number(last[0])} cy={Number(last[1])} r={2} fill="currentColor" />
    </svg>
  );
}

function SortArrow({ dir }: { dir: number }) {
  return (
    <svg width="10" height="10" viewBox="0 0 10 10" style={{ marginLeft: 4, verticalAlign: "middle" }} aria-hidden="true">
      <polyline points={dir > 0 ? "2,6.5 5,3.5 8,6.5" : "2,3.5 5,6.5 8,3.5"} fill="none" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

interface DragState { k: number; x: number; w: number }
interface PtrLike { clientX: number; pointerId: number; currentTarget: Element; stopPropagation: () => void; preventDefault: () => void }

function DashTable({ cols, rows, total, sortable = true, maxHeight, limit, pinLast }: { cols: Col[]; rows: Cell[][]; total?: Cell[]; sortable?: boolean; maxHeight?: number; limit?: number; pinLast?: string[] }) {
  const theme = useGrokTheme();
  const [sort, setSort] = useState<{ i: number; dir: number } | null>(null);
  const colKey = cols.map((c: Col) => (c.g ?? "") + "/" + c.h + "/" + c.i).join("|");
  const [sized, setSized] = useState<{ key: string; w: number[] } | null>(null);
  const headRef = useRef<HTMLTableRowElement>(null);
  const drag = useRef<DragState | null>(null);
  const widths: number[] | null = sized !== null && sized.key === colKey && sized.w.length === cols.length ? sized.w : null;
  useEffect(() => {
    if (widths !== null) return;
    const el = headRef.current;
    if (!el) return;
    const w = Array.from(el.children).map((n: Element) => Math.max(MIN_COL, Math.ceil(n.getBoundingClientRect().width)));
    setSized({ key: colKey, w });
  }, [widths, colKey]);
  const body = theme.font.body1;
  const pins = pinLast ?? [];
  const bodyRows = pins.length === 0 ? rows : rows.filter((r: Cell[]) => pins.indexOf(String(r[0])) < 0);
  const pinned = pins.length === 0 ? [] : rows.filter((r: Cell[]) => pins.indexOf(String(r[0])) >= 0);
  const orderedBody = sort === null ? bodyRows : [...bodyRows].sort((a: Cell[], b: Cell[]) => {
    const ra = rank(a[sort.i]);
    const rb = rank(b[sort.i]);
    if (ra[0] !== rb[0]) return ra[0] - rb[0];
    const va = ra[1];
    const vb = rb[1];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
    return String(va).localeCompare(String(vb)) * sort.dir;
  });
  const ordered = [...orderedBody, ...pinned];
  const sorted = limit === undefined ? ordered : ordered.slice(0, limit);
  const cellPad = "8px 10px";
  const fixed = widths !== null;
  const sum = widths === null ? 0 : widths.reduce((a: number, b: number) => a + b, 0);
  const edge = (bg: string, z: number): CSSProperties => ({ position: "sticky", left: 0, zIndex: z, background: bg, boxShadow: `4px 0 0 0 ${bg}, 6px 0 8px -6px rgba(28,28,26,0.12)` });
  const firstCell = (bg: string, z: number): CSSProperties => ({ ...edge(bg, z), textAlign: "left", minWidth: fixed ? undefined : 150, maxWidth: fixed ? undefined : 240, whiteSpace: "normal", borderRight: `1px solid ${theme.border.subtle}` });
  const onSort = (i: number) => {
    if (!sortable || i < 0) return;
    setSort((s: { i: number; dir: number } | null) => (s && s.i === i ? { i, dir: -s.dir } : { i, dir: i === 0 ? 1 : -1 }));
  };
  const down = (e: PtrLike, k: number) => {
    if (widths === null) return;
    e.stopPropagation();
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { k, x: e.clientX, w: widths[k] };
  };
  const move = (e: PtrLike) => {
    const d = drag.current;
    if (d === null || widths === null) return;
    const next = Math.max(MIN_COL, Math.round(d.w + e.clientX - d.x));
    if (next === widths[d.k]) return;
    setSized({ key: colKey, w: widths.map((v: number, n: number) => (n === d.k ? next : v)) });
  };
  const up = (e: PtrLike) => {
    if (drag.current === null) return;
    drag.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };
  const fillBg = (bg: string): CSSProperties => ({ background: bg, padding: 0, borderBottom: `1px solid ${theme.border.subtle}` });
  const changeInk = (text: string) => {
    const t = text.trim();
    if (t.startsWith("+")) return theme.kind === "light" ? UP_INK : theme.text.success;
    if (t.startsWith("−") || t.startsWith("-")) return theme.kind === "light" ? DOWN_INK : theme.text.danger;
    return undefined;
  };
  const renderCell = (r: Cell[], c: Col, k: number, isTotal: boolean) => {
    const v = c.i >= 0 ? r[c.i] : undefined;
    const shown = fmt(v, c.f);
    const ink = c.tone ? changeInk(shown) : undefined;
    const quiet = shown === "—" && (c.f === "dt" || c.f === "ch");
    const base: CSSProperties = { padding: cellPad, borderBottom: `1px solid ${theme.border.subtle}`, textAlign: c.left ? "left" : "center", whiteSpace: c.left ? "normal" : "nowrap", minWidth: c.left && !fixed ? 150 : undefined, color: ink ?? (quiet ? theme.text.secondary : theme.text.primary), fontWeight: isTotal ? theme.weight.semibold : theme.weight.regular, overflow: fixed ? "hidden" : undefined, textOverflow: fixed && !c.left && c.f !== "s" ? "ellipsis" : undefined };
    const bg = isTotal ? theme.bg.subtle : theme.bg.base;
    const style = k === 0 ? { ...base, ...firstCell(bg, 3) } : { ...base, background: bg };
    const inner = c.f === "s" && Array.isArray(v) ? <Spark values={v} /> : shown === CHIP ? <span style={{ display: "inline-block", border: `1px solid ${theme.border.default}`, borderRadius: 999, padding: "1px 8px", fontSize: 12, lineHeight: 1.4, color: theme.text.primary }}>{shown}</span> : shown;
    return (
      <td key={k} style={style}>
        {inner}
      </td>
    );
  };
  return (
    <div style={{ overflow: "auto", maxHeight, border: `1px solid ${theme.border.default}`, borderRadius: 8, width: "100%", overscrollBehavior: "contain" }}>
      <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", minWidth: fixed ? sum : undefined, tableLayout: fixed ? "fixed" : "auto", fontFamily: theme.font.family, fontSize: body.fontSize, lineHeight: body.lineHeight }}>
        {widths !== null ? (
          <colgroup>
            {widths.map((w: number, k: number) => <col key={k} style={{ width: w }} />)}
            <col />
          </colgroup>
        ) : null}
        <thead style={{ position: "sticky", top: 0, zIndex: 3 }}>
          <tr ref={headRef}>
            {cols.map((c: Col, k: number) => {
              const canSort = sortable && c.i >= 0 && c.f !== "s";
              const style: CSSProperties = { background: HEAD_BG, color: HEAD_INK, fontWeight: theme.weight.semibold, padding: cellPad, paddingRight: fixed ? 16 : undefined, textAlign: k === 0 ? "left" : "center", verticalAlign: "bottom", borderBottom: `1px solid ${theme.border.default}`, minWidth: k === 0 && !fixed ? 150 : undefined, whiteSpace: k === 0 ? "normal" : "nowrap", position: "relative", ...(k === 0 ? edge(HEAD_BG, 5) : {}) };
              return (
                <th key={k} style={style} aria-sort={sort && sort.i === c.i ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                  <div style={{ overflow: fixed ? "hidden" : undefined, textOverflow: fixed ? "ellipsis" : undefined }}>
                    {canSort ? (
                      <button type="button" aria-label={"Sort by " + c.h} onClick={() => onSort(c.i)} style={{ background: "none", border: "none", padding: 0, margin: 0, font: "inherit", fontWeight: theme.weight.semibold, color: COBALT, cursor: "pointer", textAlign: "inherit", textDecoration: "none", whiteSpace: "inherit" }}>
                        {c.h}
                        {sort && sort.i === c.i ? <SortArrow dir={sort.dir} /> : null}
                      </button>
                    ) : c.h}
                  </div>
                  {fixed ? (
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={"Resize the " + c.h + " column. Drag, or double-click to reset."}
                      title="Drag to resize. Double-click to reset."
                      data-grip="1"
                      onPointerDown={(e: PtrLike) => down(e, k)}
                      onPointerMove={(e: PtrLike) => move(e)}
                      onPointerUp={(e: PtrLike) => up(e)}
                      onPointerCancel={(e: PtrLike) => up(e)}
                      onDoubleClick={() => setSized(null)}
                      style={{ position: "absolute", top: 0, right: 0, bottom: 0, width: 14, cursor: "col-resize", touchAction: "none", zIndex: 6, display: "flex", alignItems: "center", justifyContent: "flex-end", userSelect: "none" }}
                    >
                      <span style={{ display: "block", width: 2, height: "58%", marginRight: 2, borderRadius: 1, background: GRIP }} />
                    </span>
                  ) : null}
                </th>
              );
            })}
            {fixed ? <th style={{ background: HEAD_BG, padding: 0, borderBottom: `1px solid ${theme.border.default}` }} /> : null}
          </tr>
        </thead>
        <tbody>
          {sorted.map((r: Cell[], ri: number) => (
            <tr key={String(r[0]) + ri}>{cols.map((c: Col, k: number) => renderCell(r, c, k, false))}{fixed ? <td style={fillBg(theme.bg.base)} /> : null}</tr>
          ))}
          {total ? <tr>{cols.map((c: Col, k: number) => renderCell(total, c, k, true))}{fixed ? <td style={fillBg(theme.bg.subtle)} /> : null}</tr> : null}
        </tbody>
      </table>
    </div>
  );
}

function Tabs({ options, value, onChange }: { options: string[]; value: string; onChange: (v: string) => void }) {
  const theme = useGrokTheme();
  return (
    <div role="tablist" style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
      {options.map((o: string) => {
        const on = o === value;
        return (
          <button key={o} type="button" role="tab" aria-selected={on} onClick={() => onChange(o)} style={{ background: on ? GOLD_ON : GOLD_BG, color: NAVY, border: `1px solid ${GOLD_LINE}`, borderRadius: "6px 6px 0 0", padding: "6px 14px", font: "inherit", fontSize: theme.font.body1.fontSize, fontWeight: on ? theme.weight.semibold : theme.weight.regular, cursor: "pointer", textDecoration: "none" }}>
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Icon({ kind }: { kind: "caveat" | "note" | "privacy" }) {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" style={{ flex: "0 0 auto", marginTop: 3 }} aria-hidden="true">
      {kind === "caveat" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.1"><path d="M8 2 L14.5 13.5 H1.5 Z" strokeLinejoin="round" /><line x1="8" y1="6.5" x2="8" y2="9.5" /><circle cx="8" cy="11.5" r="0.4" /></g>
      ) : kind === "privacy" ? (
        <g fill="none" stroke="currentColor" strokeWidth="1.1"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5.5 7 V5 a2.5 2.5 0 0 1 5 0 V7" /></g>
      ) : (
        <g fill="none" stroke="currentColor" strokeWidth="1.1"><circle cx="8" cy="8" r="6.2" /><line x1="8" y1="7" x2="8" y2="11.2" /><circle cx="8" cy="4.9" r="0.4" /></g>
      )}
    </svg>
  );
}

function Notes({ items }: { items: { k: "caveat" | "note" | "privacy"; t: string }[] }) {
  const theme = useGrokTheme();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 12 }}>
      {items.map((n: { k: "caveat" | "note" | "privacy"; t: string }, idx: number) => (
        <div key={idx} style={{ display: "flex", gap: 8, alignItems: "flex-start", color: n.k === "caveat" ? theme.text.primary : theme.text.secondary, fontSize: 12, lineHeight: 1.45 }}>
          <Icon kind={n.k} />
          <span>{n.k === "caveat" ? <span style={{ fontWeight: theme.weight.semibold }}>Caveat. </span> : null}{n.t}</span>
        </div>
      ))}
    </div>
  );
}

function Card({ title, source, children, calc, action }: { title: string; source: string; children: ReactNode; calc: string; action?: ReactNode }) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(false);
  const link = theme.kind === "light" ? COBALT : theme.text.accent;
  const fs = { fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight };
  return (
    <div style={{ border: `1px solid ${theme.border.default}`, borderRadius: 12, padding: 16, background: theme.bg.base, ...fs }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, lineHeight: 1.25, color: theme.kind === "light" ? NAVY : theme.text.primary }}>{title}</div>
        <button type="button" onClick={() => setOpen((o: boolean) => !o)} aria-expanded={open} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: link, textDecoration: "underline", cursor: "pointer" }}>
          {open ? "Calculation and source (close)" : "Calculation and source"}
        </button>
      </div>
      <div style={{ color: theme.text.secondary, marginBottom: 10, fontSize: 12, lineHeight: 1.45 }}>{source}</div>
      {open ? (
        <div style={{ background: theme.bg.subtle, borderRadius: 8, padding: 12, marginBottom: 12, color: theme.text.primary, fontSize: 12, lineHeight: 1.45 }}>{calc}</div>
      ) : null}
      {children}
      {action}
    </div>
  );
}

interface TileRow { l: string; v: string; d: string; dir: number; d30?: string; dir30?: number; pre?: string }
interface Inc { n: string; dir: number }
interface TileBlock { title?: string; sub: string; delta: string; dir: number; incs?: { l: string; n: string; dir: number }[]; rows: TileRow[] }
interface TileData { key: string; label: string; head: string; delta: string; dir: number; d30?: string; dir30?: number; sub: string; span?: string; target?: string; extra?: string; star?: boolean; blocks: TileBlock[]; notes: string[]; calc: string[]; src: string }

const TILES: TileData[] = [
  { key: "cplHeadcount", label: "CPL headcount in MAP", head: "61,695", sub: "", span: "49,694 to 61,695", target: "Target: 250,000 by 2030", d30: "+2,229 · +3.7%", dir30: 1, delta: "+12,001 · +24.1%", dir: 1,
    blocks: [{ sub: "", delta: "", dir: 0, rows: [
      { l: "Military", v: "33,271", d30: "+2,147 · +6.9%", dir30: 1, d: "+6,582 · +24.7%", dir: 1 },
      { l: "Workforce and other", v: "28,540", d30: "+95 · +0.3%", dir30: 1, d: "+5,455 · +23.6%", dir: 1 },
      { l: "Apprentice", v: "967", d30: "+8 · +0.8%", dir30: 1, d: "+378 · +64.2%", dir: 1 },
    ] }],
    notes: ["Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, and the quarterly increase is measured from that date.", "The Military, Workforce and other, and Apprentice populations overlap, so their figures add to more than the total."],
    calc: ["CPL headcount in MAP, 61,695: MAP's own cumulative unduplicated student count from its dashboard feed (Students). The change compares today with Aug 8, 2026 in kpi_history.json (49,694), exact counts.", "Military, Workforce and other, and Apprentice are the feed's population counts, also exact on Aug 8. A student can sit in more than one group, so the groups add to more than the total."],
    src: "Source: MAP CPL Dashboard feed (live_metrics.json) and kpi_history.json." },
  { key: "appliedUnits", label: "Applied units", head: "295,093", sub: "", span: "216,363 to 295,093", d30: "+10,121 · +3.6%", dir30: 1, delta: "+78,730 · +36.4%", dir: 1,
    blocks: [{ sub: "Source: MAP CPL Dashboard", delta: "", dir: 0, rows: [
      { l: "Military", v: "151,950", d: "+24%", dir: 1 },
      { l: "Workforce and other", v: "153,002", d: "+56%", dir: 1 },
      { l: "Apprentice", v: "11,869", d: "+70%", dir: 1 },
      { l: "Per student", v: "4.78", d30: "\u22120.2%", dir30: -1, d: "+9.9%", dir: 1 },
    ] }],
    notes: ["Population figures for Aug 8 are MAP's own card figures, rounded to the nearest 1,000 units, so their percents are whole numbers and approximate."],
    calc: ["Applied units, 295,093: MAP's own units figure (the Units field of the dashboard feed): credit units applied to students' CPL plans. The change compares today with Aug 8 in kpi_history.json (216,363), an exact count.", "No exact Aug 8 count by population is stored. The population baselines come from MAP's own dashboard card on Aug 8 (git history of live_metrics.json, scraped 2026-08-08), which MAP rounded to the nearest 1,000 units.", "Per student is applied units divided by headcount, today (295,093 / 61,695 = 4.78) and on Aug 8 (216,363 / 49,694 = 4.35)."],
    src: "Source: MAP CPL Dashboard feed, kpi_history.json and kb/reference/dash_aug8_baseline.json." },
  { key: "transcribedUnits", label: "Transcribed units", head: "88,942", sub: "", span: "76,262 to 88,942", target: "Target: 85,000 (exceeded)", d30: "+4,070 · +4.8%", dir30: 1, delta: "+12,680 · +16.6%", dir: 1,
    blocks: [{ sub: "", delta: "", dir: 0, rows: [
      { l: "Military", v: "17,090", d: "+22%", dir: 1 },
      { l: "Workforce and other", v: "71,849", d: "+16%", dir: 1 },
      { l: "Apprentice", v: "6,110", d: "+205%", dir: 1 },
      { l: "Per student", v: "1.44", d30: "+1.0%", dir30: 1, d: "\u22126.1%", dir: -1 },
    ] }],
    notes: ["Population figures for Aug 8 are MAP's own card figures, rounded to the nearest 1,000 units, so their percents are whole numbers and approximate."],
    calc: ["Transcribed units, 88,942: units posted to a student's transcript, from MAP's dashboard feed. The change compares today with Aug 8 in kpi_history.json (76,262), an exact count.", "Population baselines are MAP's own Aug 8 card figures, rounded to the nearest 1,000. Per student is transcribed units divided by headcount (88,942 / 61,695 = 1.44; 76,262 / 49,694 = 1.53)."],
    src: "Source: MAP CPL Dashboard feed, kpi_history.json and kb/reference/dash_aug8_baseline.json." },
  { key: "estimatedSavings", label: "Estimated savings", head: "$422M", extra: "20-year impact $1.7B", sub: "", span: "$313M to $422M", d30: "+$16M · +4.0%", dir30: 1, delta: "+$109M · +34.7%", dir: 1,
    blocks: [
      { title: "Estimated savings", sub: "Applied units, Beacon Economics", delta: "", dir: 0, rows: [
        { l: "Military", v: "$217M", d: "+22%", dir: 1 },
        { l: "Workforce and other", v: "$219M", d: "+54%", dir: 1 },
        { l: "Apprentice", v: "$17M", d: "+70%", dir: 1 },
      ] },
      { title: "20-year impact, $1.7B", sub: "", delta: "", dir: 1, incs: [{ l: "30-day increase", n: "+$0.06B · +3.7%", dir: 1 }, { l: "Quarterly increase", n: "+$0.46B · +37.1%", dir: 1 }], rows: [
        { l: "Military", v: "$877M", d: "+24%", dir: 1 },
        { l: "Workforce and other", v: "$883M", d: "+58%", dir: 1 },
        { l: "Apprentice", v: "$68M", d: "+79%", dir: 1 },
      ] },
    ],
    notes: ["Population figures for Aug 8 are MAP's own card figures, rounded to the nearest $1 million, so their percents are whole numbers and approximate."],
    calc: ["Estimated savings, $422M: MAP's own figure ($421,973,967) for the cost to students of the 295,093 applied units, worked out at the Chancellor's Office with the Beacon Economics per-unit factor. Today's feed implies $1,430 per unit.", "20-year impact, $1.7B: MAP's own long-run earnings figure ($1,702,379,727). Today it is 4.03 times the savings figure; on Aug 8 it was 3.96 times.", "Savings change uses kpi_history.json (whole dollar millions: $313M on Aug 8); the 20-year impact uses its two-decimal dollar billions ($1.24B)."],
    src: "Source: MAP CPL Dashboard feed (Savings and YearImpact), the same figures as MAP's own dashboard." },
  { key: "veteranSprint", label: "Veteran Sprint", head: "78", star: true, sub: "Star colleges", span: "55 to 78", d30: "+11 · +16.4%", dir30: 1, delta: "+23 · +41.8%", dir: 1,
    blocks: [{ sub: "", delta: "", dir: 0, rows: [
      { l: "JSTs uploaded", v: "33,271", pre: "of the 30,000 goal", d: "+24.7%", dir: 1 },
      { l: "Veterans reported", v: "34,565", pre: "to MIS by colleges", d: "+1.3%", dir: 1 },
      { l: "Basic training credit", v: "93 Colleges", d: "no Aug 8 value is stored", dir: 0 },
      { l: "Military applied units", v: "151,950", d: "+24%", dir: 1 },
    ] }],
    notes: ["A star marks a college whose JSTs uploaded are at least 75% of the veterans it reported to MIS."],
    calc: ["Star colleges, 78: MAP's own count of colleges whose JSTs uploaded to MAP are at least 75% of the veterans they reported to MIS. 55 on Aug 8, from kpi_history.json.", "JSTs uploaded, 33,271, against the 30,000 goal (111%). Statewide, JSTs per veteran reported is 96% (33,271 / 34,565), up from 78% on Aug 8 (26,689 / 34,135).", "Veterans reported, JSTs uploaded and the star count on Aug 8 are exact counts from veteran_jst.json and kpi_history.json. Military applied units compare with MAP's Aug 8 card, rounded to the nearest 1,000.", "Basic training credit, 93 Colleges: colleges with at least one student whose JST carries military credit (View_StudentAggregatedValues)."],
    src: "Source: MAP CPL Dashboard feed (StarCollegeCount), veteran_jst.json, kpi_history.json and View_StudentAggregatedValues." },
  { key: "pathwaysWithCpl", label: "College Pathways with CPL", head: "2,663", sub: "", delta: "", dir: 0,
    blocks: [{ sub: "", delta: "", dir: 0, rows: [
      { l: "Colleges with at least one such program", v: "77", d: "", dir: 0 },
      { l: "Certificates", v: "1,210", d: "", dir: 0 },
      { l: "Degrees", v: "956", d: "", dir: 0 },
      { l: "Associate degrees for transfer", v: "484", d: "", dir: 0 },
      { l: "Share of current programs", v: "13.1%", d: "of 20,352", dir: 0 },
    ] }],
    notes: ["The program-course file does not list every program's courses, so this is a lower bound."],
    calc: ["College Pathways with CPL, 2,663: COCI programs (degrees and certificates in the Chancellor's Office Curriculum Inventory) with at least one course that carries CPL at the same college. A program counts once.", "A course carries CPL when the Common Exhibit Reference lists it as the college's own course on an articulation. 2,265 such courses sit inside these programs, at 77 of the 86 colleges that articulate any course.", "The base is the 20,352 COCI programs with Active or Approved status that the program-course file lists. 2,487 of the 2,663 are Active programs. Leaving out the exhibit titles flagged as courses mistaken for exhibits gives 2,599.", "Course matching is by college and course ID (subject plus number, spaces removed)."],
    src: "Source: credential_reference_data.js, kb/reference/coci_program_course_file.csv.gz, tmc/source_data/coci_program_export_2026-06-17.csv and kb/reference/cb_course_basic_fall2025.csv, built by pathways_with_cpl.py." },
];

function useInk() {
  const theme = useGrokTheme();
  return theme.kind === "light" ? NAVY : theme.text.primary;
}

function Band({ title, lede }: { title: string; lede: string }) {
  const theme = useGrokTheme();
  return (
    <div style={{ padding: "6px 4px 2px" }}>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 28, lineHeight: 1.2, color: theme.kind === "light" ? NAVY : theme.text.primary }}>{title}</div>
      <div style={{ marginTop: 6, color: theme.kind === "light" ? "#3A3A36" : theme.text.secondary, fontSize: 12, lineHeight: 1.45 }}>{lede}</div>
    </div>
  );
}

function Tile({ t }: { t: TileData }) {
  const theme = useGrokTheme();
  const ink = useInk();
  const [open, setOpen] = useState(false);
  const tone = (d: number) => (d > 0 ? (theme.kind === "light" ? UP_INK : theme.text.success) : d < 0 ? (theme.kind === "light" ? DOWN_INK : theme.text.danger) : theme.text.tertiary);
  const line = { fontSize: 12, lineHeight: 1.45, color: theme.text.secondary } as CSSProperties;
  const inc = (label: string, n: string, dir: number) => (
    <div style={{ marginTop: 3, display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1.35 }}>
      <span style={{ whiteSpace: "nowrap", color: theme.text.secondary }}>{label}</span>
      <span style={{ whiteSpace: "nowrap", color: tone(dir), fontWeight: theme.weight.semibold }}>{n}</span>
    </div>
  );
  const rowInc = (label: string, n: string, dir: number, key?: string) => (
    <div key={key} style={{ whiteSpace: "nowrap", fontSize: 12 }}>
      <span style={{ color: theme.text.secondary }}>{label}</span> <span style={{ color: tone(dir), fontWeight: theme.weight.semibold }}>{n}</span>
    </div>
  );
  return (
    <div data-tile={t.key} style={{ border: `1px solid ${theme.border.default}`, borderRadius: 10, padding: "10px 16px 12px", background: theme.bg.base, fontFamily: theme.font.family, fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight, textAlign: "center", boxSizing: "border-box", minHeight: open ? undefined : "var(--tile-closed-h, auto)" }}>
      <button type="button" onClick={() => setOpen((o: boolean) => !o)} aria-expanded={open} style={{ display: "inline-flex", alignItems: "center", gap: 5, background: "none", border: "none", padding: "2px 6px", minHeight: 24, font: "inherit", fontSize: 12, color: theme.text.secondary, cursor: "pointer" }}>
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : "none" }}><path d="M4 2l4 4-4 4" /></svg>
        <span>{open ? "close" : "open"}</span>
      </button>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 30, lineHeight: 1.15, color: ink, marginTop: 4, display: "flex", alignItems: "baseline", justifyContent: "center", gap: 8 }}>
        <span>{t.head}</span>
        {t.star ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={GOLD_LINE} strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round" role="img" aria-label="Star colleges"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-3-5.4 3 1.1-6L3.2 9.6l6.1-.8z" /></svg> : null}
      </div>
      <div style={{ color: theme.text.secondary, textTransform: "uppercase", letterSpacing: 0.6, marginTop: 4 }}>{t.label}</div>
      {t.extra ? <div style={{ marginTop: 6, color: theme.text.secondary }}>{t.extra.split(" $")[0]}<br /><span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, color: ink }}>{"$" + t.extra.split(" $")[1]}</span></div> : null}
      {t.target ? <div style={{ ...line, marginTop: 6 }}>{t.target}</div> : null}
      {t.sub ? <div style={{ ...line, marginTop: 6 }}>{t.sub}</div> : null}
      {t.d30 || t.delta ? (
        <div style={{ marginTop: 6 }}>
          {t.d30 ? inc("30-day increase", t.d30, t.dir30 ?? 0) : null}
          {t.delta ? inc("Quarterly increase", t.delta, t.dir) : null}
        </div>
      ) : null}
      {open ? (
        <div style={{ marginTop: 10, textAlign: "left" }}>
          {t.blocks.map((b: TileBlock, bi: number) => (
            <div key={bi} style={{ borderTop: `1px solid ${theme.border.subtle}`, paddingTop: 6, marginTop: bi ? 8 : 0 }}>
              {b.title ? <div style={{ fontWeight: theme.weight.semibold, color: theme.text.primary }}>{b.title}</div> : null}
              {b.sub ? <div style={line}>{b.sub}</div> : null}
              {b.incs ? <div style={{ marginTop: 2 }}>{b.incs.map((x: { l: string; n: string; dir: number }, xi: number) => rowInc(x.l, x.n, x.dir, String(xi)))}</div> : null}
              {b.rows.map((r: TileRow) => (
                <div key={r.l} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0 12px", padding: "4px 0", borderBottom: `1px solid ${theme.border.subtle}` }}>
                  <span style={{ color: theme.text.primary }}>{r.l}</span>
                  <span style={{ textAlign: "right" }}>
                    <span style={{ fontWeight: theme.weight.semibold, color: theme.text.primary }}>{r.v}</span>
                    {r.pre ? <div style={line}>{r.pre}</div> : null}
                    {r.d30 ? rowInc("30-day increase", r.d30, r.dir30 ?? 0) : null}
                    {r.d ? (/^[+\u2212]/.test(r.d) ? rowInc("Quarterly increase", r.d, r.dir) : <div style={line}>{r.d}</div>) : null}
                  </span>
                </div>
              ))}
            </div>
          ))}
          {t.notes.map((n: string, ni: number) => <div key={ni} style={{ ...line, marginTop: 8 }}>{n}</div>)}
          <div style={{ marginTop: 10, fontWeight: theme.weight.semibold, color: theme.text.primary }}>How each number is calculated</div>
          {t.calc.map((c: string, ci: number) => <div key={ci} style={{ ...line, marginTop: 4 }}>{c}</div>)}
          <div style={{ ...line, marginTop: 8 }}>{t.src}</div>
        </div>
      ) : null}
    </div>
  );
}

function TileGrid({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const g = ref.current;
    if (!g) return;
    const measure = () => {
      g.style.removeProperty("--tile-closed-h");
      let max = 0;
      g.querySelectorAll<HTMLElement>("[data-tile]").forEach((el) => {
        if (el.querySelector('button[aria-expanded="true"]')) return;
        const prev = el.style.minHeight;
        el.style.minHeight = "0px";
        max = Math.max(max, el.getBoundingClientRect().height);
        el.style.minHeight = prev;
      });
      if (max > 0) g.style.setProperty("--tile-closed-h", Math.ceil(max) + "px");
    };
    measure();
    window.addEventListener("resize", measure);
    const mo = new MutationObserver(measure);
    mo.observe(g, { attributes: true, subtree: true, attributeFilter: ["aria-expanded"] });
    return () => { window.removeEventListener("resize", measure); mo.disconnect(); };
  }, []);
  return (
    <div ref={ref} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: 12, marginTop: 12, alignItems: "start" }}>
      {children}
    </div>
  );
}

export default function App() {
  const theme = useGrokTheme();
  const [dim, setDim] = useState("CPL type");
  const [all, setAll] = useState(false);
  const link = theme.kind === "light" ? COBALT : theme.text.accent;
  return (
    <Page title="COBI dashboard tables: students and units" summary="Review copy. Every figure is MAP's own dashboard feed or the two MAP credit reports, as of Dec 7, 2026." width="full">
      {/* The white-to-blue wash runs down the whole page, behind every section (Sam, 2026-12-07 1:25). */}
      <div style={{ background: theme.kind === "light" ? WASH : WASH_DARK, margin: "-16px -20px -40px", padding: "16px 20px 40px", minHeight: "100vh", boxSizing: "border-box" }}>
      <Section id="top">
        <Band title="CPL headcount in MAP and units" lede="Window: August 8, 2026 (after a duplicate cleanup of batch-uploaded students) to today, December 7, 2026. Not a year-over-year comparison." />
        <TileGrid>
          {TILES.map((t: TileData) => <Tile key={t.label} t={t} />)}
        </TileGrid>
        <Notes items={[
          { k: "note", t: "Source: MAP's own dashboard feed, the same figures as the dashboard's headline cards. Applied units are credit units applied to a student's CPL plan (credit for prior learning); transcribed units are units posted to the student's transcript." },
          { k: "note", t: "Aug 8, 2026 is the date from which unduplicated headcount in MAP is measured, and the quarterly increase is measured from that date." },
          { k: "note", t: "Population groups overlap, so their units add to more than the total. Population baselines for units and dollars are MAP's own Aug 8 card figures, rounded to the nearest 1,000 units or $1 million, so those percents are whole and approximate. Basic training credit and College Pathways with CPL have no stored Aug 8 value, so they show no change." },
          { k: "note", t: "Each card opens for details with a plain-language calculation and its sources. Open or closed is remembered per card in the browser (fold key cplCommons.cardFold.v2.dash.<card>)." },
        ]} />
        <div style={{ marginTop: 16 }}>
          <Card title="30-day and Quarterly increase" source="Source: the dashboard's daily snapshots of MAP's feed, Aug 8 to Dec 7, 2026." calc="The 30-day increase compares today with the value 30 days ago. The quarterly increase compares today with Aug 8, 2026, the first snapshot after the duplicate-record cleanup. Each change shows the number and the percent; green is an increase and red a decrease. The Trend column is the daily value from Aug 8 to today, from the dashboard's kpi_history snapshots, drawn in Chancellor's Office blue. The last point uses today's live headline where it differs.">
            <DashTable cols={C1} rows={T1} sortable={false} />
            <Notes items={[
              { k: "note", t: "Each change shows the number first and the percent after it. The dashboard's headline cards show the same two changes. The line is the daily history from Aug 8 to today." },
            ]} />
          </Card>
        </div>
      </Section>

      <Section id="colleges">
        <Card title="CPL headcount in MAP by college" source="Source: MAP dashboard feed (students) and View_CreditDistributionByCollege_APIDataset (units), Dec 7, 2026. Last activity and Change since Aug 8 use Uploaded Date from View_StudentAggregatedValues_APIDataset. 116 colleges, in order of students." calc="One row per college. Students are MAP's own count for the college. Applied and transcribed units are the college's totals from the credit distribution report, rounded to whole units. The chip No default credit set up marks a college whose default military credit has not been set up in MAP. Last activity is the most recent Uploaded Date in View_StudentAggregatedValues_APIDataset for that college, excluding test and potential-student records, the same field as the dashboard's College Activity column, shown as a date and the age in days as of December 7, 2026. Colleges with no students and no upload date show a dash. Change since Aug 8 counts students whose Uploaded Date is on or after August 8, 2026, and those students' current applied units (inflow). last_updated is a last-touch field (essentially every student has been refreshed since Aug 8) and is not used. This is not the same as the cards' net change (today minus the Aug 8 snapshot). Statewide the column adds to 12,716 students and 86,469 applied units; the cards' net change is +12,001 students and +78,730 applied units, so the inflow is 715 students and 7,739 units above the net, because the cards also reflect students who have left and unit changes among students already on file. The Student Aggregated Values report's student total for these colleges is 321 below the feed headline of 61,695. The top 10 colleges by students show first; Show all lists the other 106, and any blue header sorts the whole list." action={
          <div style={{ marginTop: 10 }}>
            <button type="button" onClick={() => setAll((a: boolean) => !a)} aria-expanded={all} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: link, cursor: "pointer", textDecoration: "none" }}>
              {all ? "Show only the top 10" : "Show all 116 colleges"}
            </button>
          </div>
        }>
          <DashTable cols={C2} rows={T2} total={T2T} maxHeight={all ? 560 : undefined} limit={all ? undefined : 10} />
          <Notes items={[
            { k: "privacy", t: PRIV },
            { k: "note", t: "The college rows add to 61,670 students, 25 below the 61,695 total, which are the students of the six colleges that show <10. Rounding to whole units can move a column total by 1." },
            { k: "note", t: "Change since Aug 8 is first-add inflow from Uploaded Date, not a per-college net from an Aug 8 snapshot (none is on file at college level). See Calculation and source for the statewide reconciliation." },
          ]} />
        </Card>
      </Section>

      <Section id="dims">
        <Card title="Students and units by type and mode" source="Source: View_StudentAggregatedValues_APIDataset, one row per student, Dec 7, 2026, for the 116 colleges above; units are View_CreditDistributionByCollege_APIDataset totals." calc="Each student is counted once, in one row. A student whose record lists more than one type is counted in More than one type, and a student with none is counted in Not recorded, so the type rows add up to the total. Applied per student divides applied units by the row's students. Transcribed per student divides transcribed units by the row's students, to two decimal places, and the total row is filled the same way. On Mode of learning, seven source categories are combined into one last row, Industry certification, apprenticeship, and other learning: Industry training; Apprenticeships and work-based learning; State and federal government training; Other; Proprietary or non-accredited learning; More than one mode; and Not recorded. Those categories do not overlap, so students and units are added and both per-student figures are recomputed from the combined totals, not averaged. The other four mode rows stay as they are, with the combined row last before the total.">
          <Tabs options={["CPL type", "Mode of learning"]} value={dim} onChange={setDim} />
          <DashTable cols={dim === "CPL type" ? C4 : C5} rows={dim === "CPL type" ? T4 : T5} total={T4T} pinLast={dim === "CPL type" ? ["More than one type", "Not recorded"] : [COMBINED_MODE]} />
          <Notes items={[
            { k: "note", t: "Rows add to the 61,695 students, 295,093 applied units and 88,942 transcribed units; units are rounded to whole units, so the unit columns can differ from the total by 1 or 2." },
            { k: "privacy", t: "Every row has at least 10 students, so nothing is hidden. No table lists a student, a name or any staff detail." },
          ]} />
        </Card>
      </Section>

      <Section id="about">
        <Notes items={[
          { k: "note", t: "Removed from this review copy because they depended on student-level credit sums, which the reported figures no longer use: the exhibit-category, discipline, exhibit and course tables, the Custom Report comparison, and the duplicate check. They return only if they can be rebuilt from the two MAP reports." },
          { k: "note", t: "Column headers in blue sort the table. Drag the thin grip on the right edge of any header to resize that column, and double-click the grip to reset the widths. Calculation and source opens a short note on each table." },
        ]} />
      </Section>
      </div>
    </Page>
  );
}
