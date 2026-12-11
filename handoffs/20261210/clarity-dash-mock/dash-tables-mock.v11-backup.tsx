import { Page, Section, useState, useRef, useEffect, useGrokTheme } from "grok/canvas";
import type { ReactNode, CSSProperties } from "grok/canvas";

type Cell = string | number | number[];
type Fmt = "t" | "n" | "r" | "p" | "m" | "d" | "s" | "x" | "nf";
interface Col { h: string; i: number; f: Fmt; left?: boolean; g?: string; tone?: boolean }

const GOLD_BG = "#F5E6B5";
const GOLD_ON = "#E8C35A";
const GOLD_LINE = "#C9A43E";
const NAVY = "#002F6D";
const HEAD_BG = "#E6EEF7";
const HEAD_INK = "#1B2533";
const HEAD_QUIET = "#4A5A70";
const UP_INK = "#095A26";
const DOWN_INK = "#9C1219";
const COBALT = "#0047AB";
const NF = "Not on file yet";

const DIST: string[] = ["Antelope Valley Community College District", "Barstow Community College District", "Butte-Glenn Community College District", "Cabrillo College District", "Cerritos Community College District", "Chabot-Las Positas Community College District", "Chaffey Community College District", "Citrus Community College District", "Coast Community College District", "College of the Desert District", "College of the Redwoods District", "Contra Costa Community College District", "Copper Mountain College District", "Cuesta College District", "El Camino Community College District", "Feather River Community College District", "Foothill-De Anza Community College District", "Gavilan Joint Community College District", "Glendale Community College District", "Grossmont-Cuyamaca Community College District", "Hartnell Community College District", "Imperial Community College District", "Kern Community College District", "Lake Tahoe Community College District", "Lassen Community College District", "Long Beach Community College District", "Los Angeles Community College District", "Los Rios Community College District", "Marin Community College District", "Mendocino-Lake Community College District", "Merced Community College District", "MiraCosta Community College District", "Modesto Junior College District", "Monterey Peninsula College District", "Mt. San Antonio Community College District", "Mt. San Jacinto Community College District", "Napa Valley Community College District", "North Orange County Community College District", "Ohlone Community College District", "Palo Verde Community College District", "Palomar Community College District", "Pasadena Area Community College District", "Peralta Community College District", "Rancho Santiago Community College District", "Rio Hondo Community College District", "Riverside Community College District", "Saddleback Valley Unified School District", "San Bernardino Community College District", "San Diego Community College District", "San Francisco Community College District", "San Joaquin Delta Community College District", "San Jose-Evergreen Community College District", "San Mateo County Community College District", "Santa Ana Community College District", "Santa Barbara Community College District", "Santa Barbara County Community College District", "Santa Clara County Community College District", "Santa Clarita Community College District", "Santa Monica Community College District", "Sequoias Community College District", "Shasta-Tehama-Trinity Joint Community College District", "Sierra Joint Community College District", "Siskiyous Joint Community College District", "Solano Community College District", "Sonoma County Junior College District", "Southwestern Community College District", "State Center Community College District", "Taft Community College District", "Tuolumne County Community College District", "Ventura County Community College District", "Victor Valley Community College District", "West Hills Community College District", "West Valley-Mission Community College District", "Yuba Community College District", "—"];

const T1A: Cell[][] = [
["CPL students","61,694","+0.2% (+133)","+0.7% (+418)","+4.0% (+2,359)","+17.9% (+9,362)","+24.1% (+12,000)",[59337,59337,59466,59466,59544,60002,60301,60329,60347,60347,60350,60613,60666,60683,60786,60882,60902,61083,61203,61251,61276,61276,61276,61279,61279,61314,61488,61493,61561,61694]],
["Military students","33,270","+0.8% (+248)","+1.6% (+524)","+7.3% (+2,268)","+16.4% (+4,678)","+24.7% (+6,581)",[31000,31000,31124,31124,31200,31638,31930,31947,31960,31960,31960,32214,32265,32275,32374,32382,32400,32580,32693,32724,32746,32746,32746,32746,32746,32781,32948,32960,33022,33270]],
["Workforce and other students","28,540","−0.4% (−114)","−0.4% (−102)","+0.4% (+105)","+19.8% (+4,711)","+23.6% (+5,455)",[28439,28439,28445,28445,28448,28470,28478,28488,28493,28494,28497,28507,28510,28519,28523,28611,28614,28615,28623,28639,28642,28642,28642,28645,28645,28645,28652,28647,28654,28540]],
["Apprentice students","967","+0.1% (+1)","+0.2% (+2)","+0.9% (+9)","+13.4% (+114)","+64.2% (+378)",[958,958,959,959,959,959,959,960,960,960,960,960,962,962,963,965,965,965,966,965,965,965,965,965,965,965,965,966,966,967]],
["Applied units","295,088","0.0% (−8)","+0.4% (+1,210)","+4.0% (+11,333)","+30.7% (+69,333)","+36.4% (+78,725)",[283735,283735,284972,284972,285315,286885,288749,289254,289333,289345,289345,289564,289832,289918,290354,292354,292472,292997,293332,293507,293878,293878,293878,293878,293878,294185,294758,294963,295096,295088]],
["Applied units per student","4.78","−0.2% (−0.01)","−0.3% (−0.01)","0.0% (0.00)","+10.9% (+0.47)","+9.9% (+0.43)",[4.7818,4.7818,4.7922,4.7922,4.7917,4.7813,4.7885,4.7946,4.7945,4.7947,4.7944,4.7773,4.7775,4.7776,4.7767,4.802,4.8023,4.7967,4.7928,4.7919,4.796,4.796,4.796,4.7957,4.7957,4.798,4.7937,4.7967,4.7936,4.7831]],
["Transcribed units","88,941","−0.6% (−557)","+2.0% (+1,750)","+4.9% (+4,194)","+19.3% (+14,369)","+16.6% (+12,679)",[84758,84758,84872,84872,84953,85004,85069,85299,85299,85299,85299,85352,85384,85407,85413,86885,86885,86885,86887,87091,87191,87191,87191,87191,87191,87199,89279,89451,89498,88941]],
["Transcribed units per student","1.44","−0.8% (−0.01)","+1.3% (+0.02)","+0.9% (+0.01)","+1.2% (+0.02)","−6.1% (−0.09)",[1.4284,1.4284,1.4272,1.4272,1.4267,1.4167,1.4107,1.4139,1.4135,1.4135,1.4134,1.4081,1.4074,1.4074,1.4051,1.4271,1.4266,1.4224,1.4197,1.4219,1.4229,1.4229,1.4229,1.4229,1.4229,1.4222,1.452,1.4547,1.4538,1.4416]],
["Active colleges","109","0","+3","+4","+6","+6",[105,105,105,105,105,105,105,105,105,105,105,105,106,106,106,106,106,106,106,106,106,106,106,106,106,107,107,109,109,109]],
["Veteran Star colleges","78","+4","+6","+11","+19","+23",[67,67,67,67,67,68,68,68,68,68,68,68,69,69,70,70,70,70,71,71,72,72,72,72,72,72,73,73,74,78]],
["Estimated savings","$422M","+0.1% (+$0.5M)","+0.5% (+$2.3M)","+4.5% (+$18.3M)","+24.6% (+$83.3M)","+34.7% (+$108.6M)",[403.7,403.7,405.8,405.8,406.3,409.0,412.1,413.0,413.1,413.1,413.1,413.5,413.9,414.0,414.8,417.2,417.4,418.3,418.8,419.2,419.7,419.7,419.7,419.7,419.7,420.3,421.0,421.3,421.5,422.0]],
];
const T1B: Cell[][] = [
["Credit recommendations","17,796","+0.9% (+166)","+1.2% (+217)","+18.0% (+2,710)","+27.6% (+3,850)","+42.2% (+5,280)",[15093,15087,15108,15108,15124,16588,16590,16604,16958,16958,16958,17376,17421,17466,17503,17552,17552,17552,17569,17578,17579,17579,17579,17579,17551,17577,17570,17572,17630,17796]],
["Common exhibit titles","2,692","−31","−9","+211","−187","+582",[2484,2468,2468,2468,2486,2690,2619,2643,2732,2599,2599,2649,2681,2689,2692,2727,2721,2697,2699,2701,2701,2701,2701,2700,2700,2711,2711,2710,2723,2692]],
["CCC common titles","159","−3","−3","−4","+22","+21",[163,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,162,159]],
["Articulating colleges","103","0","−1","0","+3","+3",[103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,103,104,104,104,104,103,103,103,103,103,103]],
];

const TREND_START = "2026-08-08";
const TREND: Record<string, number[]> = {
  students: [49694,49695,49696,49734,49830,49833,49933,49955,49957,49957,50177,50242,50621,50635,50671,50665,50666,50672,50742,50839,50844,50874,50874,50885,50896,50968,50995,51004,51041,51041,51059,51127,51195,51265,51387,51472,51472,51473,51543,51604,51657,51731,51762,51762,51769,51792,51850,51953,52016,52067,52068,52089,52299,52302,52332,52359,52359,52385,52424,52463,52744,54714,54755,54963,54964,55020,55046,55064,55133,57399,57414,57422,57439,57447,57465,57518,57567,57664,57664,57776,58020,58469,58701,59130,59130,59162,59246,59278,59335,59337,59337,59466,59466,59544,60002,60301,60329,60347,60347,60350,60613,60666,60683,60786,60882,60902,61083,61203,61251,61276,61276,61276,61279,61279,61314,61488,61493,61561,61694],
  applied: [216363,216363,216247,216410,216743,216634,217804,217917,217917,217917,221083,221949,223095,223260,223388,223364,223369,223383,223695,224157,216544,216681,216681,216728,216768,216974,217182,217230,217484,217484,217532,217943,218354,218774,219491,220008,220008,220013,220385,220815,221128,221712,222065,222065,222102,222220,222793,223295,223712,223981,223981,224071,225549,225552,225755,225871,225871,226353,226591,226858,228632,237769,237897,238948,238948,239384,239728,239852,239997,276150,276206,276212,276293,276338,276481,276697,276805,276979,276979,277470,278363,279034,279722,282905,282905,283067,283250,283370,283755,283735,283735,284972,284972,285315,286885,288749,289254,289333,289345,289345,289564,289832,289918,290354,292354,292472,292997,293332,293507,293878,293878,293878,293878,293878,294185,294758,294963,295096,295088],
  transcribed: [76262,76262,76202,76215,76427,76702,76815,76815,76815,76815,79417,80280,80308,80324,80334,80334,80334,80337,80362,80443,72558,72562,72562,72562,72581,72638,72750,72770,72824,72824,72824,72899,72974,73055,73055,73009,73009,73009,73024,73429,73429,73473,73561,73561,73561,73561,73584,73616,73948,73997,73997,74000,74525,74525,74572,74764,74764,74764,74841,74894,74973,82655,82760,83450,83450,83690,83735,83771,83921,83842,83842,83842,83862,83908,84038,84057,84341,84341,84341,84400,84405,84477,84630,84684,84684,84684,84684,84687,84747,84758,84758,84872,84872,84953,85004,85069,85299,85299,85299,85299,85352,85384,85407,85413,86885,86885,86885,86887,87091,87191,87191,87191,87191,87191,87199,89279,89451,89498,88941],
};

const T2: Cell[][] = [
["San Diego City College",6787,15634,2.3,9245,1.36,59.1,"Leading",48,1596,5201,0,103,148,11,810,1596,"Yes",19.93,82.42,3],
["San Diego Mesa College",5934,16289.5,2.75,9547.5,1.61,58.6,"Leading",48,1692,4249,0,98,161,12,1151,1692,"Yes",20.87,86.09,3],
["Chaffey College",3766,21094.5,5.6,2399,0.64,11.4,"Leading",6,424,3348,13,470,564,18,207,424,"Yes",23.2,105.36,2],
["San Diego Miramar College",3654,13292.7,3.64,6294.7,1.72,47.4,"Leading",48,1737,1922,14,139,352,15,1172,1737,"Yes",18.63,74.66,3],
["Merced College",3352,10061,3.0,9856,2.94,98.0,"Leading",30,277,3077,20,226,265,18,231,277,"Yes",10.88,50.06,49],
["City College of San Francisco",2912,14168.5,4.87,249,0.09,1.8,"Advancing",49,1856,1062,"<10",244,317,15,1326,1856,"Yes",24.6,86.45,0],
["Los Angeles Pierce College",2685,37691,14.04,1190,0.44,3.2,"Leading",26,179,2506,0,446,530,15,286,179,"No",36.68,178.55,0],
["Moreno Valley College",2644,13914.5,5.26,13178,4.98,94.7,"Leading",45,1090,1573,0,195,279,16,938,1090,"Yes",18.61,75.22,-1],
["Cabrillo College",2079,9871.25,4.75,7119.5,3.42,72.1,"Leading",3,189,1895,"<10",374,530,15,93,189,"Yes",11.24,51.41,1],
["Coastline Community College",1088,3708,3.41,0,0.0,0.0,"Advancing",8,"—","<10",0,139,147,12,188,1087,"Yes",6.43,22.53,39],
["Southwestern College",1018,3420,3.36,0,0.0,0.0,"Advancing",65,973,45,0,7,7,4,675,973,"Yes",5.91,20.72,24],
["De Anza College",1010,5079.5,5.03,58.5,0.06,1.2,"Leading",16,"—","<10",0,137,151,7,273,1004,"Yes",8.74,30.74,30],
["Santiago Canyon College",949,17818.5,18.78,3395,3.58,19.1,"Leading",43,374,576,576,38,580,4,232,374,"Yes",34.74,164.2,36],
["Riverside City College",946,4582,4.84,4582,4.84,100.0,"Leading",45,925,23,0,117,168,18,1508,925,"No",8.36,29.47,2],
["Norco College",930,8192.5,8.81,3992,4.29,48.7,"Leading",45,588,350,186,317,386,17,686,588,"Yes",13.32,56.52,3],
["Long Beach City College",895,6180.5,6.91,0,0.0,0.0,"Leading",25,"—","<10",0,171,196,14,880,887,"Yes",10.69,37.5,14],
["Grossmont College",895,0,0.0,0,0.0,"—","Advancing",19,895,0,0,3,10,2,428,895,"Yes",0.0,0.0,18],
["West Los Angeles College",813,9185,11.3,7810,9.61,85.0,"Leading",26,159,658,0,78,198,7,147,159,"Yes",9.55,44.8,3],
["Fresno City College",808,3022,3.74,0,0.0,0.0,"Advancing",66,"—","<10",0,125,141,12,709,807,"Yes",5.23,18.33,21],
["Mt. San Antonio College",734,2932,3.99,0,0.0,0.0,"Advancing",34,"—","<10",0,75,83,4,729,733,"Yes",5.06,17.74,410],
["Bakersfield College",670,9141,13.64,1358.5,2.03,14.9,"Leading",22,614,72,0,256,481,15,431,614,"Yes",16.39,58.97,1],
["Santa Ana College",648,2521.5,3.89,370.2,0.57,14.7,"Advancing",53,398,251,12,334,475,20,392,398,"Yes",3.71,14.33,1],
["Cypress College",642,2323.5,3.62,131,0.2,5.6,"Advancing",37,387,255,"<10",88,95,11,249,387,"Yes",3.13,12.55,31],
["Fullerton College",568,1111,1.96,7,0.01,0.6,"Advancing",37,"—","<10",0,37,52,6,306,564,"Yes",1.89,6.64,228],
["Mt. San Jacinto College",546,2103,3.85,0,0.0,0.0,"Advancing",35,537,11,"<10",53,58,12,639,537,"Yes",3.64,12.78,67],
["East Los Angeles College",542,1593,2.94,84,0.15,5.3,"Advancing",26,"—","<10",0,67,74,5,642,539,"Yes",2.76,9.66,0],
["College of the Canyons",541,1634,3.02,0,0.0,0.0,"Advancing",57,"—","<10",0,138,167,16,413,537,"Yes",2.79,9.77,0],
["College of the Desert",492,2870.5,5.83,906.5,1.84,31.6,"Advancing",9,442,53,"<10",67,127,10,264,442,"Yes",4.17,16.2,3],
["San Joaquin Delta College",486,1452,2.99,0,0.0,0.0,"Advancing",50,486,0,0,71,79,3,258,486,"Yes",2.51,8.81,1],
["Los Angeles Trade Technical College",481,1404,2.92,0,0.0,0.0,"Advancing",26,"—","<10",0,175,188,5,310,478,"Yes",2.42,8.5,24],
["El Camino College",462,4149,8.98,9,0.02,0.2,"Advancing",14,"—","<10",0,229,246,16,327,461,"Yes",7.16,25.12,249],
["Modesto Junior College",452,2735,6.05,1723.5,3.81,63.0,"Leading",32,170,289,42,533,551,20,223,170,"Yes",3.63,15.36,0],
["Santa Rosa Junior College",450,1800,4.0,0,0.0,0.0,"Advancing",64,450,0,0,72,81,2,591,450,"Yes",3.11,10.9,1],
["Saddleback College",434,2532,5.83,0,0.0,0.0,"Advancing",46,"—","<10",0,138,267,19,807,432,"No",4.36,15.29,22],
["San Bernardino Valley College",383,2727,7.12,748,1.95,27.4,"Advancing",47,215,173,70,249,406,18,1078,215,"No",4.38,16.54,0],
["Los Angeles Valley College",366,1820,4.97,945,2.58,51.9,"Advancing",26,"—","<10",0,85,159,3,213,364,"Yes",3.14,11.01,101],
["Victor Valley College",350,1044,2.98,0,0.0,0.0,"Advancing",70,350,0,0,46,53,3,74,350,"Yes",1.8,6.3,11],
["Sierra College",330,1650,5.0,0,0.0,0.0,"Advancing",61,330,0,0,90,125,4,344,330,"Yes",2.85,9.98,38],
["Lemoore College",330,1101,3.34,192,0.58,17.4,"Advancing",71,41,289,"<10",86,97,13,76,41,"No",1.13,5.27,2],
["Napa Valley College",304,1229.5,4.04,1170.5,3.85,95.2,"Advancing",36,55,249,"<10",137,156,17,60,55,"Yes",1.23,5.9,1],
["Irvine Valley College",298,2025.5,6.8,1389.5,4.66,68.6,"Leading",46,212,86,0,148,160,14,247,212,"Yes",2.44,10.44,14],
["Cuesta College",290,127.5,0.44,58.5,0.2,45.9,"Advancing",13,186,105,"<10",89,121,11,208,186,"Yes",0.15,0.68,4],
["Antelope Valley College",285,1151,4.04,0,0.0,0.0,"Advancing",0,285,0,0,46,53,3,286,285,"Yes",1.99,6.98,22],
["Los Medanos College",285,99,0.35,9,0.03,9.1,"Advancing",11,263,24,"<10",62,78,6,154,263,"Yes",0.17,0.6,0],
["Los Angeles City College",260,0,0.0,0,0.0,"—","Advancing",26,"—","<10",0,45,52,2,330,259,"Yes",0.0,0.0,11],
["Moorpark College",242,14,0.06,4,0.02,28.6,"Advancing",69,"—","<10",0,22,22,8,204,237,"Yes",0.02,0.07,39],
["Glendale Community College",233,1455.5,6.25,0,0.0,0.0,"Advancing",18,"—","<10",0,115,165,15,192,231,"Yes",2.52,8.83,3],
["Citrus College",220,856,3.89,0,0.0,0.0,"Advancing",7,220,0,0,47,54,4,166,220,"Yes",1.48,5.19,87],
["Los Angeles Harbor College",209,615,2.94,0,0.0,0.0,"Advancing",26,"—","<10",0,8,8,2,114,206,"Yes",1.06,3.73,37],
["Ventura College",207,1056,5.1,0,0.0,0.0,"Advancing",69,207,0,0,90,97,10,238,207,"Yes",1.83,6.41,1],
["Clovis Community College",201,1201,5.98,0,0.0,0.0,"Advancing",66,201,0,0,159,190,4,135,201,"Yes",2.06,7.21,14],
["Shasta College",196,1179,6.02,0,0.0,0.0,"Advancing",60,"—","<10",0,76,93,11,250,194,"Yes",2.03,7.12,0],
["Cerro Coso Community College",196,1120,5.71,106,0.54,9.5,"Advancing",22,"—","<10",0,12,23,3,158,193,"Yes",1.94,6.96,3],
["Diablo Valley College",186,567,3.05,0,0.0,0.0,"Advancing",11,186,0,0,68,80,2,192,186,"Yes",0.98,3.42,78],
["Los Angeles Mission College",182,955,5.25,0,0.0,0.0,"Advancing",26,152,30,0,105,122,11,103,152,"Yes",1.61,5.68,43],
["College of San Mateo",182,546,3.0,0,0.0,0.0,"Advancing",52,182,0,0,1,7,1,181,182,"Yes",0.93,3.28,473],
["Mission College",177,1581,8.93,12,0.07,0.8,"Advancing",56,"—","<10",0,155,177,13,167,177,"Yes",2.73,9.57,1],
["Golden West College",177,980,5.54,0,0.0,0.0,"Advancing",8,177,0,0,148,170,14,227,177,"Yes",1.69,5.91,2],
["Cerritos College",176,637,3.62,0,0.0,0.0,"Advancing",4,"—","<10",0,90,148,5,204,175,"Yes",1.1,3.86,9],
["College of the Sequoias",174,870,5.0,0,0.0,0.0,"Advancing",59,174,0,0,85,111,4,266,174,"No",1.51,5.28,254],
["Oxnard College",169,672,3.98,0,0.0,0.0,"Advancing",69,169,0,0,74,81,2,149,169,"Yes",1.16,4.05,1],
["Barstow Community College",155,2093,13.5,0,0.0,0.0,"Advancing",1,155,0,0,180,250,13,103,155,"Yes",3.62,12.7,39],
["Chabot College",155,15,0.1,0,0.0,0.0,"Advancing",5,"—","<10",0,65,102,7,293,151,"No",0.03,0.09,0],
["Cuyamaca College",153,0,0.0,0,0.0,"—","Advancing",19,153,0,0,0,0,0,144,153,"Yes",0.0,0.0,3],
["Pasadena City College",147,298,2.03,0,0.0,0.0,"Advancing",41,"—","<10",0,45,52,2,428,146,"No",0.5,1.75,35],
["Evergreen Valley College",145,963.5,6.64,0,0.0,0.0,"Advancing",51,"—","<10",0,87,95,10,92,141,"Yes",1.67,5.85,35],
["Allan Hancock College",145,580,4.0,0,0.0,0.0,"Advancing",55,145,0,0,70,78,2,403,145,"No",1.0,3.52,37],
["Reedley College",140,568.5,4.06,0,0.0,0.0,"Advancing",66,"—","<10",0,75,114,5,100,136,"Yes",0.9,3.3,16],
["Lassen College",140,420,3.0,0,0.0,0.0,"Advancing",24,140,0,0,11,11,1,100,140,"Yes",0.73,2.55,410],
["Ohlone College",138,0,0.0,0,0.0,"—","Advancing",38,138,0,0,88,97,9,56,138,"Yes",0.0,0.0,3],
["Las Positas College",137,807,5.89,0,0.0,0.0,"Advancing",5,"—","<10",0,418,446,19,234,134,"No",1.36,4.79,3],
["Solano Community College",136,948,6.97,12,0.09,1.3,"Advancing",63,136,0,0,90,120,4,293,136,"No",1.62,5.68,35],
["Monterey Peninsula College",136,4,0.03,0,0.0,0.0,"Advancing",33,136,0,0,76,84,6,269,136,"No",0.01,0.02,270],
["Rio Hondo College",134,786,5.87,0,0.0,0.0,"Advancing",44,134,0,0,21,64,5,203,134,"No",1.36,4.77,15],
["San Jose City College",131,660,5.04,0,0.0,0.0,"Advancing",51,"—","<10",0,109,125,15,153,125,"Yes",1.13,3.97,18],
["Sacramento City College",128,0,0.0,0,0.0,"—","Advancing",27,128,0,0,69,79,2,233,128,"No",0.0,0.0,1],
["Butte College",123,0,0.0,0,0.0,"—","Advancing",2,123,0,0,120,131,11,315,123,"No",0.0,0.0,44],
["Hartnell College",111,332,2.99,0,0.0,0.0,"Advancing",20,111,0,0,140,167,12,122,111,"Yes",0.57,1.98,16],
["Skyline College",105,315,3.0,0,0.0,0.0,"Advancing",52,105,0,0,1,8,1,138,105,"Yes",0.54,1.91,473],
["College of the Redwoods",93,267,2.87,0,0.0,0.0,"Advancing",10,"—","<10","<10",70,78,3,108,90,"Yes",0.46,1.62,14],
["Santa Barbara City College",89,0,0.0,0,0.0,"—","Advancing",54,"—","<10",0,0,0,0,0,86,"Yes",0.0,0.0,567],
["Porterville College",87,435,5.0,0,0.0,0.0,"Advancing",22,87,0,0,0,0,0,51,87,"Yes",0.74,2.61,22],
["Copper Mountain College",85,303,3.56,0,0.0,0.0,"Advancing",12,"—","<10",0,309,351,15,83,84,"Yes",0.52,1.82,9],
["Laney College",84,492,5.86,0,0.0,0.0,"Advancing",42,"—","<10",0,82,92,10,68,83,"Yes",0.85,2.98,30],
["Coalinga College",79,438,5.54,320,4.05,73.1,"Leading",71,30,49,0,69,73,10,26,30,"Yes",0.49,2.19,1],
["Foothill College",76,304,4.0,0,0.0,0.0,"Advancing",16,76,0,0,177,544,14,301,76,"No",0.51,1.77,38],
["West Valley College",75,444,5.92,0,0.0,0.0,"Advancing",72,75,0,0,123,134,11,58,75,"Yes",0.76,2.66,18],
["Merritt College",67,586,8.75,6,0.09,1.0,"Advancing",42,"—","<10",0,94,105,9,39,64,"Yes",1.02,3.58,51],
["Gavilan College",61,0,0.0,0,0.0,"—","Advancing",17,61,0,0,0,0,0,269,61,"No",0.0,0.0,1],
["American River College",57,171,3.0,0,0.0,0.0,"Advancing",27,57,0,0,167,1551,9,311,57,"No",0.29,1.02,0],
["Yuba College",55,0,0.0,0,0.0,"—","Advancing",73,55,0,0,119,139,11,78,55,"No",0.0,0.0,0],
["Madera College",53,216,4.08,4,0.08,1.9,"Advancing",66,"—","<10","<10",94,104,11,59,52,"Yes",0.37,1.28,3],
["Berkeley City College",52,312,6.0,0,0.0,0.0,"Advancing",42,52,0,0,74,83,4,29,52,"Yes",0.53,1.86,58],
["Columbia College",41,312.5,7.62,0,0.0,0.0,"Advancing",68,41,0,0,117,132,8,43,41,"Yes",0.54,1.9,0],
["Compton College",35,173,4.94,0,0.0,0.0,"Advancing",26,35,0,0,47,54,4,45,35,"Yes",0.25,0.89,0],
["College of Alameda",30,180,6.0,0,0.0,0.0,"Advancing",42,30,0,0,0,0,0,21,30,"Yes",0.3,1.06,50],
["Cañada College",30,90,3.0,0,0.0,0.0,"Advancing",52,30,0,0,0,0,0,52,30,"No",0.15,0.53,473],
["Palo Verde College",29,449.25,15.49,422.25,14.56,94.0,"Leading",39,"<10","—",0,79,79,2,15,"<10","No",0.45,2.16,28],
["Crafton Hills College",26,182,7.0,0,0.0,0.0,"Advancing",47,26,0,0,1,3,1,637,26,"No",0.31,1.1,23],
["College of the Siskiyous",19,0,0.0,0,0.0,"—","Advancing",62,19,0,0,0,0,0,65,19,"No",0.0,0.0,43],
["Contra Costa College",18,5,0.28,0,0.0,0.0,"Advancing",11,"—","<10",0,85,93,5,36,17,"No",0.0,0.02,0],
["Orange Coast College",14,0,0.0,0,0.0,"—","Advancing",8,14,0,0,5,5,1,404,14,"No",0.0,0.0,17],
["Taft College",12,0,0.0,0,0.0,"—","Advancing",67,12,0,0,0,0,0,29,12,"No",0.0,0.0,113],
["Feather River College",12,0,0.0,0,0.0,"—","Advancing",15,12,0,0,0,0,0,12,12,"Yes",0.0,0.0,14],
["Woodland Community College",10,22,2.2,0,0.0,0.0,"Advancing",73,10,0,0,145,174,15,24,10,"No",0.04,0.13,29],
["Palomar College",0,0,"—",0,"—","—","Inactive",40,0,0,0,0,0,0,1091,0,"No",0.0,0.0,"—"],
["Lake Tahoe Community College",0,0,"—",0,"—","—","Inactive",23,0,0,0,104,139,6,57,0,"No",0.0,0.0,"—"],
["Folsom Lake College",0,0,"—",0,"—","—","Inactive",27,0,0,0,69,80,3,80,0,"No",0.0,0.0,"—"],
["Cosumnes River College",0,0,"—",0,"—","—","Inactive",27,0,0,0,0,0,0,138,0,"No",0.0,0.0,"—"],
["California State University Los Angeles",0,0,"—",0,"—","—","Inactive",74,0,0,0,103,116,2,0,0,"No",0.0,0.0,"—"],
["Santa Monica College","<10","—","—","—","—","—","Leading",58,"<10","<10","<10",87,145,14,631,"<10","No","—","—",86],
["Los Angeles Southwest College","<10","—","—","—","—","—","Advancing",26,"<10","<10","<10",34,49,6,67,"<10","No","—","—",2],
["Mendocino College","<10","—","—","—","—","—","Advancing",29,"<10","<10","<10",69,84,5,61,"<10","No","—","—",395],
["MiraCosta College","<10","—","—","—","—","—","Advancing",31,"<10","<10","<10",0,0,0,725,"<10","No","—","—",672],
["Imperial Valley College","<10","—","—","—","—","—","Inactive",21,"<10","<10","<10",0,0,0,561,"<10","No","—","—",672],
["College of Marin","<10","—","—","—","—","—","Inactive",28,"<10","<10","<10",73,85,5,75,"<10","No","—","—",95],
];

const T7M: Record<string, [number, number]> = {"San Diego City College":[12,22],"San Diego Mesa College":[3,6],"Chaffey College":[89,142],"San Diego Miramar College":[87,201],"Merced College":[16,59],"City College of San Francisco":[75,109],"Los Angeles Pierce College":[13,94],"Moreno Valley College":[13,118],"Cabrillo College":[133,214],"Coastline Community College":[0,0],"Southwestern College":[0,2],"De Anza College":[11,59],"Santiago Canyon College":[1,566],"Riverside City College":[11,105],"Norco College":[23,81],"Long Beach City College":[6,33],"Grossmont College":[10,10],"West Los Angeles College":[8,128],"Fresno City College":[2,34],"Mt. San Antonio College":[0,2],"Bakersfield College":[116,272],"Santa Ana College":[150,212],"Cypress College":[0,3],"Fullerton College":[16,41],"Mt. San Jacinto College":[1,23],"East Los Angeles College":[11,11],"College of the Canyons":[0,24],"College of the Desert":[18,76],"San Joaquin Delta College":[1,2],"Los Angeles Trade Technical College":[1,53],"El Camino College":[0,0],"Modesto Junior College":[2,161],"Santa Rosa Junior College":[0,0],"Saddleback College":[0,16],"San Bernardino Valley College":[80,153],"Los Angeles Valley College":[0,0],"Victor Valley College":[1,1],"Sierra College":[42,48],"Lemoore College":[14,22],"Napa Valley College":[3,19],"Irvine Valley College":[0,0],"Cuesta College":[1,30],"Los Medanos College":[9,25],"Antelope Valley College":[1,1],"Los Angeles City College":[0,0],"Moorpark College":[0,7],"Glendale Community College":[43,46],"Citrus College":[2,2],"Los Angeles Harbor College":[1,3],"Ventura College":[0,0],"Clovis Community College":[8,8],"Shasta College":[1,10],"Cerro Coso Community College":[13,20],"Diablo Valley College":[0,0],"Los Angeles Mission College":[4,32],"College of San Mateo":[0,7],"Mission College":[11,16],"Golden West College":[3,22],"Cerritos College":[0,65],"College of the Sequoias":[33,34],"Oxnard College":[0,0],"Barstow Community College":[110,107],"Chabot College":[29,40],"Pasadena City College":[0,0],"Evergreen Valley College":[0,10],"Allan Hancock College":[0,0],"Reedley College":[7,46],"Lassen College":[11,11],"Ohlone College":[0,0],"Las Positas College":[11,113],"Solano Community College":[15,33],"Monterey Peninsula College":[1,1],"Rio Hondo College":[14,51],"San Jose City College":[2,12],"Sacramento City College":[0,0],"Butte College":[2,5],"Hartnell College":[4,4],"Skyline College":[0,8],"College of the Redwoods":[0,0],"Copper Mountain College":[48,72],"Laney College":[0,4],"Coalinga College":[0,0],"Foothill College":[0,399],"West Valley College":[0,0],"Merritt College":[3,8],"American River College":[2,1473],"Yuba College":[0,0],"Madera College":[2,4],"Berkeley City College":[0,1],"Columbia College":[21,31],"Compton College":[2,2],"Palo Verde College":[0,79],"Crafton Hills College":[3,3],"Contra Costa College":[13,15],"Orange Coast College":[5,4],"Woodland Community College":[18,11],"Lake Tahoe Community College":[46,66],"California State University Los Angeles":[0,0],"Folsom Lake College":[0,0],"Santa Monica College":[0,57],"College of Marin":[2,10],"Mendocino College":[26,30],"Los Angeles Southwest College":[9,27]};

const T7: Cell[][] = T2.filter((r: Cell[]) => T7M[String(r[0])] !== undefined).map((r: Cell[]) => {
  const m = T7M[String(r[0])];
  return [r[0], r[1], r[2], r[4], r[13], r[12], r[14], m[0], m[1]];
});

const T3: Cell[][] = [
["Local",27626,252212,9.13,17614,96718,5.49,15932,7303,100,23],
["Industry",325,3355,10.32,298,2806,9.42,346,64,24,11],
["CCC Collaborative",82,1366,16.65,57,1068,18.73,1518,197,70,12],
["Other",355,1461,4.11,65,276,4.25,"With Industry","With Industry","With Industry","With Industry"],
["Military credit, not linked to an articulated exhibit (JST and ACE ids)",33161,171487,5.17,3142,17501,5.57,"—","—","—","—"],
["Other credit, not linked to an articulated exhibit",1355,8234,6.08,1212,4997,4.12,"—","—","—","—"],
];
const T3T: Cell[] = ["All students, counted once",62465,438113,7.01,22049,123366,5.6,17796,7564,"—","—"];

const T4: Cell[][] = [
["Military",33164,171604,5.17,3144,17585,5.59,10.2,164,79,39],
["Credit by Exam",13971,51223,3.67,13334,48941,3.67,95.5,2527,1998,68],
["Standardized Assessment",13179,178470,13.54,4145,37259,8.99,20.9,8312,3488,88],
["Industry Certification",1973,32828,16.64,1372,17124,12.48,52.2,6220,1565,85],
["Portfolio Review",322,2676,8.31,157,1396,8.89,52.2,471,395,36],
["Other",145,1312,9.05,131,1061,8.1,80.9,102,39,12],
];
const T4T: Cell[] = ["All students, counted once",62465,438113,7.01,22049,123366,5.6,28.2,17796,7564,"—"];
const T5: Cell[][] = [
["Military training (includes JST and ACE military credit)",33166,171633,5.17,3146,17609,5.6,10.3,245,96,41],
["Self-study, exam preparation, other",17339,194741,11.23,8052,52487,6.52,27.0,9795,4673,95],
["High school coursework",7048,25350,3.6,6568,23751,3.62,93.7,515,464,21],
["Noncredit and community education",2167,6971,3.22,2151,6910,3.21,99.1,342,254,16],
["Industry training",1285,22344,17.39,927,11846,12.78,53.0,3194,1322,80],
["Apprenticeships and work-based learning",417,6098,14.62,252,3371,13.38,55.3,3554,644,47],
["State and federal government training",217,1469,6.77,210,1397,6.65,95.1,34,17,8],
["Other",54,1045,19.35,42,797,18.98,76.3,87,70,12],
["Proprietary or non-accredited learning",45,230,5.1,42,202,4.81,88.0,28,23,7],
["Justice-involved learning",NF,NF,"—",NF,NF,"—","—",2,1,1],
["Not linked to an articulated exhibit (not military)",1355,8234,6.08,1212,4997,4.12,60.7,"—","—","—"],
];
const T5T: Cell[] = ["All students, counted once",62465,438113,7.01,22049,123366,5.6,28.2,17796,7564,"—"];

const T6: Cell[][] = [
["Military credit, not linked to an articulated exhibit (JST and ACE ids)",33161,171487,5.17,3142,17501,"—","—","—","—","—"],
["Other credit, not linked to an articulated exhibit",1355,8234,6.08,1212,4997,"—","—","—","—","—"],
["Not mapped to a discipline",10014,130775,13.06,1838,5842,7231,2793,539,89,35],
["Engineering and Industrial Technologies",2403,25008,10.41,2022,13499,3843,1279,1652,60,593],
["More than one discipline",4062,16733,4.12,4033,16494,"—","—","—","—","—"],
["Humanities (Letters)",2099,12885,6.14,1261,7573,214,181,55,38,0],
["Foreign Languages",1639,11549,7.05,1254,8409,444,252,190,46,57],
["Social Sciences",1505,9806,6.52,1031,6548,375,311,176,44,4],
["Health",1379,7751,5.62,1115,6279,531,296,340,54,38],
["Mathematics",966,6504,6.73,642,4263,267,220,119,43,0],
["Public and Protective Services",904,5756,6.37,832,4840,1647,648,732,58,546],
["Fine and Applied Arts",1621,5740,3.54,1578,5599,375,323,292,47,0],
["Business and Management",1117,4275,3.83,1079,4034,556,331,277,51,55],
["Biological Sciences",1122,4251,3.79,936,3508,101,88,66,40,0],
["Media and Communications",1155,3852,3.33,1121,3749,86,75,61,19,0],
["Family and Consumer Sciences",1165,3311,2.84,1065,3012,257,154,130,29,18],
["Physical Sciences",451,2554,5.66,297,1669,163,137,96,33,0],
["Information Technology",569,2270,3.99,436,1740,557,322,338,59,137],
["Psychology",735,2205,3.0,417,1251,65,60,16,40,0],
["Environmental Sciences and Technologies",277,1110,4.01,182,717,61,55,45,19,0],
["Interdisciplinary Studies",209,972,4.65,209,972,679,183,43,82,1],
["Agriculture and Natural Resources",116,471,4.06,109,424,120,91,85,8,0],
["Architecture and Related Technologies",81,243,3.0,81,243,39,25,37,9,0],
["Commercial Services",42,207,4.93,"<10","—",61,14,42,5,1],
["Law",45,136,3.02,45,136,5,5,4,3,0],
["Education",15,33,2.17,"<10","—",119,59,82,32,33],
];
const T6T: Cell[] = ["All students, counted once",62465,438113,7.01,22049,123366,"—","—","—","—","—"];

const T8: Cell[][] = [
["JST: area and elective credit",23351,89133,886,3884,4.38,"Military",72,NF,NF,NF],
["JST: course credit",16320,50121,2302,11182,4.86,"Military",32,NF,NF,NF],
["AP U.S. History, score of 3 or higher",2508,15048,0,0,"—","Standardized Assessment",NF,NF,NF,NF],
["AP English Literature and Composition",2433,14598,0,0,"—","Standardized Assessment",NF,NF,NF,NF],
["AP English Language and Composition",2270,13620,0,0,"—","Standardized Assessment",NF,NF,NF,NF],
["AP U.S. Government and Politics",2179,6537,0,0,"—","Standardized Assessment",NF,NF,NF,NF],
["AP World History: Modern",2128,6384,0,0,"—","Standardized Assessment",NF,NF,NF,NF],
];

const T9: Cell[][] = [
["Introduction to Statistics (MATH 110, C-ID)",NF,NF,10,"4 hours in Introduction to Statistics","AP Statistics (+3)",84],
["Academic Reading and Writing (ENGL 100, C-ID)",NF,NF,14,"4 hours in Academic Reading and Writing","AP English Language and Composition (+5)",79],
["Introduction to Psychology (PSY 110, C-ID)",NF,NF,13,"3 hours in Introduction to Psychology","AP Psychology (+4)",77],
["Principles of Macroeconomics (ECON 202, C-ID)",NF,NF,8,"3 hours in Principles of Macroeconomics","AP Macroeconomics (+1)",75],
["Water Treatment I (no course number)",NF,NF,2,"4 hours in Cisco Networking 1","Cisco Networking Academy: Networking Essentials (+1)",75],
["American Government and Politics (POLS 110, C-ID)",NF,NF,7,"3 hours in American Government and Politics","AP United States Government and Politics (+1)",73],
["Introduction to Public Speaking (COMM 110, C-ID)",NF,NF,1,"3 hours in Introduction to Public Speaking","Public Speaking",73],
["Financial Accounting (ACCT 110, C-ID)",NF,NF,3,"5 hours in Financial Accounting I","Financial Accounting",72],
["Principles of Microeconomics (ECON 201, C-ID)",NF,NF,8,"3 hours in Principles of Microeconomics","AP Microeconomics (+1)",71],
["Managerial Accounting (ACCT 120, C-ID)",NF,NF,2,"5 hours in Managerial Accounting","Managerial Accounting",71],
["Interpersonal Communication (COMM 130, C-ID)",NF,NF,1,"3 hours in Interpersonal Communication","Interpersonal Communication",70],
["History of the United States to 1877 (HIST 130, C-ID)",NF,NF,7,"3 hours in History of the United States to 1877","AP United States History (+1)",68],
["General Chemistry I (CHEM 110, C-ID)",NF,NF,1,"5 hours in General Chemistry I","AP Chemistry",68],
["Introduction to the Criminal Justice System (AJ 110, C-ID)",NF,NF,20,"3 hours in Introduction to the Criminal Justice System","POST Basic Academy (+6)",67],
["General Chemistry II (CHEM 120 S, C-ID)",NF,NF,1,"5 hours in General Chemistry, I","AP Chemistry",67],
];


const AP = "Applied";
const TR = "Transcribed";
const AS = "Articulations";

const C1: Col[] = [
  { h: "Metric", i: 0, f: "t" }, { h: "Today", i: 1, f: "t" }, { h: "1 day", i: 2, f: "t" }, { h: "7 days", i: 3, f: "t" },
  { h: "30 days", i: 4, f: "t" }, { h: "Quarter to date", i: 5, f: "t" }, { h: "Since Aug 8", i: 6, f: "t" }, { h: "30-day trend", i: 7, f: "s" },
];
const C2A: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n", g: " " },
  { h: "Units", i: 2, f: "n", g: AP }, { h: "Per student", i: 3, f: "r", g: AP },
  { h: "Units", i: 4, f: "n", g: TR }, { h: "Per student", i: 5, f: "r", g: TR }, { h: "Share", i: 6, f: "p", g: TR },
  { h: "Tier", i: 7, f: "t", g: "Details" }, { h: "District", i: 8, f: "x", left: true, g: "Details" },
];
const C2B: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n", g: " " },
  { h: "Students", i: 9, f: "n", g: "Military" }, { h: "Units", i: -1, f: "nf", g: "Military" },
  { h: "Students", i: 10, f: "n", g: "Workforce and other" }, { h: "Units", i: -1, f: "nf", g: "Workforce and other" },
  { h: "Students", i: 11, f: "n", g: "Apprentice" }, { h: "Units", i: -1, f: "nf", g: "Apprentice" },
];
const C2C: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n", g: " " },
  { h: "Exhibits", i: 12, f: "n", g: AS }, { h: "Credit recs", i: 13, f: "n", g: AS }, { h: "Disciplines", i: 14, f: "n", g: AS },
  { h: "Veterans", i: 15, f: "n", g: "Veterans" }, { h: "JST students", i: 16, f: "n", g: "Veterans" }, { h: "Star college", i: 17, f: "t", g: "Veterans" },
  { h: "Savings", i: 18, f: "m", g: "Savings" }, { h: "20-year impact", i: 19, f: "m", g: "Savings" }, { h: "Last activity", i: 20, f: "d", g: "Savings" },
];
const C3: Col[] = [
  { h: "Category", i: 0, f: "t" },
  { h: "Students", i: 1, f: "n", g: AP }, { h: "Units", i: 2, f: "n", g: AP }, { h: "Per student", i: 3, f: "r", g: AP },
  { h: "Students", i: 4, f: "n", g: TR }, { h: "Units", i: 5, f: "n", g: TR }, { h: "Per student", i: 6, f: "r", g: TR },
  { h: "Credit recs", i: 7, f: "n", g: AS }, { h: "Exhibits", i: 8, f: "n", g: AS }, { h: "Colleges", i: 9, f: "n", g: AS }, { h: "Disciplines", i: 10, f: "n", g: AS },
];
const typeCols = (first: string): Col[] => [
  { h: first, i: 0, f: "t" },
  { h: "Students", i: 1, f: "n", g: AP }, { h: "Units", i: 2, f: "n", g: AP }, { h: "Per student", i: 3, f: "r", g: AP },
  { h: "Students", i: 4, f: "n", g: TR }, { h: "Units", i: 5, f: "n", g: TR }, { h: "Per student", i: 6, f: "r", g: TR }, { h: "Share", i: 7, f: "p", g: TR },
  { h: "Credit recs", i: 8, f: "n", g: AS }, { h: "Exhibits", i: 9, f: "n", g: AS }, { h: "Colleges", i: 10, f: "n", g: AS },
];
const C4: Col[] = typeCols("CPL type");
const C5: Col[] = typeCols("Mode of learning");
const C6: Col[] = [
  { h: "Discipline", i: 0, f: "t" },
  { h: "Students", i: 1, f: "n", g: AP }, { h: "Units", i: 2, f: "n", g: AP }, { h: "Per student", i: 3, f: "r", g: AP },
  { h: "Students", i: 4, f: "n", g: TR }, { h: "Units", i: 5, f: "n", g: TR },
  { h: "Credit recs", i: 6, f: "n", g: AS }, { h: "Exhibits", i: 7, f: "n", g: AS }, { h: "Courses", i: 8, f: "n", g: AS }, { h: "Colleges", i: 9, f: "n", g: AS }, { h: "CCC collab", i: 10, f: "n", g: AS },
];
const C7: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n", g: " " },
  { h: "Applied units", i: 2, f: "n", g: "Units" }, { h: "Transcribed units", i: 3, f: "n", g: "Units" },
  { h: "Credit recs", i: 4, f: "n", g: AS }, { h: "Exhibits", i: 5, f: "n", g: AS }, { h: "Disciplines", i: 6, f: "n", g: AS }, { h: "CCC collab", i: 7, f: "n", g: AS }, { h: "Industry certs", i: 8, f: "n", g: AS },
];
const C8: Col[] = [
  { h: "Exhibit", i: 0, f: "t" },
  { h: "Students", i: 1, f: "n", g: AP }, { h: "Units", i: 2, f: "n", g: AP },
  { h: "Students", i: 3, f: "n", g: TR }, { h: "Units", i: 4, f: "n", g: TR }, { h: "Per student", i: 5, f: "r", g: TR },
  { h: "CPL type", i: 6, f: "t", left: true, g: "Exhibit" }, { h: "Discipline", i: 8, f: "t", g: "Exhibit" },
  { h: "Credit recs", i: 9, f: "n", g: AS }, { h: "Courses", i: 10, f: "n", g: AS }, { h: "Colleges", i: 7, f: "n", g: AS },
];
const C9: Col[] = [
  { h: "Unified course", i: 0, f: "t" },
  { h: "Students", i: 1, f: "n", g: AP }, { h: "Units", i: 2, f: "n", g: AP },
  { h: "Colleges earned", i: 3, f: "n", g: AS }, { h: "Credit recommendation", i: 4, f: "t", left: true, g: AS },
  { h: "Credential", i: 5, f: "t", left: true, g: AS }, { h: "Adoption leverage", i: 6, f: "n", g: AS },
];


const CMP: Cell[][] = [
["Students","62,465","61,694","+771 (+1.2%)","Defect still to find, partly the load date","The Custom Report loads a day after the dashboard snapshot. The dashboard grew by 133 students on its last day and 418 over its last week, so the load date explains part of the difference but not all of it."],
["Applied units","438,113","295,088","+143,025 (+48.5%)","Defect still to find","The Custom Report is far higher. We ruled out credit status and plan status. Removing every duplicate we found (7,846 units, listed in the duplicate check below) leaves 430,272 units, still 135,184 above the dashboard, so duplicates do not explain it. Two colleges with large batch exam uploads account for 85% of the difference. The dashboard's rule for counting units is not documented to us."],
["Transcribed units","123,366","88,941","+34,425 (+38.7%)","Defect still to find","Removing duplicates (3,118 units) leaves 120,248, still 31,307 above the dashboard. One college accounts for 92% of the difference. Transcribed units are units posted to a student's transcript."],
["Transcribed students","22,049","Not in the feed","—","No dashboard figure","The feed carries transcribed units but not transcribed students, so there is nothing to compare."],
["Military students, by CPL type (Table 4)","33,164","33,270","−106 (−0.3%)","Defect still to find","Close, but the Custom Report is lower even though it loads a day later. The dashboard's Military count equals its count of students with a Joint Services Transcript (JST) on file, 33,270 in both, so it may count students with a JST who have no applied credit yet."],
["Military training students (Table 5)","33,166","33,270","−104 (−0.3%)","Reconciled with Table 4, defect still to find against the dashboard as above","Table 5 holds 2 more students than Table 4 because it follows the exhibit list's mode of learning, and 5 students hold exhibits tagged Military training that carry another CPL type code."],
["Workforce and other students","29,393 (Dec 6 read)","28,540","+853 (+3.0%)","Defect still to find","The Custom Report counts students with any non-military credit above 0. The dashboard's grouping rule is not documented to us."],
["Students in both Military and Workforce","92 (Dec 6 read)","116","−24","Defect still to find","The dashboard figure is Military plus Workforce and other (61,810) less students (61,694); the Custom Report counts students with both kinds of credit."],
["Apprentice students","556 (Dec 6 read)","967","−411 (−42.5%)","Defect still to find","The Custom Report counts students with apprenticeship credit above 0 on applied credit; the dashboard's count is larger and its rule is not documented to us."],
["Military applied units","170,712 (Dec 6 read)","151,945","+18,767 (+12.3%)","Defect still to find","Part of the same applied-unit gap as the total."],
["Workforce and other applied units","266,509 (Dec 6 read)","153,002","+113,507 (+74.2%)","Defect still to find","Most of the applied-unit gap sits here."],
["Apprentice applied units","9,586 (Dec 6 read)","11,869","−2,283 (−19.2%)","Defect still to find","The Custom Report is lower here, the opposite of the other groups."],
["Colleges with students","97 colleges with applied credit","109 active colleges","−12","Defect still to find","Table 2 lists 116 colleges, 7 of them inactive. The Custom Report holds student rows under 97 college ids, so 12 colleges the dashboard calls active have no student rows there."],
["JST students","31,935 with JST credit","33,270 (dashboard JST students)","−1,335 (−4.0%)","Defect still to find, likely cause: JST on file","The dashboard counts students who have a JST in MAP, and the Custom Report counts students whose JST credit has been applied."],
["CPL types and modes of learning (Tables 4 and 5)","Tables 4 and 5","Not in the feed we hold","—","No dashboard figure","The dashboard was read for all types together, so no per-type or per-mode figures are on file; comparing them needs a read of the dashboard with its type filter."],
["Credit recs, exhibits and articulating colleges","Copied from the dashboard","Same values","0","Matches","These columns come from the dashboard itself, so they cannot differ."],
["Active, Leading and Veteran Star colleges (Table 2)","109, 20 and 78","109, 20 and 78","0","Matches","Table 2 counts the same colleges as the dashboard cards."],
];
const CDUP: Col[] = [
  { h: "Duplicate pattern", i: 0, f: "t", left: true }, { h: "Rows added", i: 1, f: "t" }, { h: "Students", i: 2, f: "t" },
  { h: "Applied units", i: 3, f: "t" }, { h: "Transcribed", i: 4, f: "t" }, { h: "What it is and what we found", i: 5, f: "t", left: true },
];
const DUP: Cell[][] = [
["Exact repeats, JST Default Credit rows","5,975","5,699","5,417","2,268","The same student, college, exhibit, credit recommendation, course type and catalog year on more than one row. Default Credit is the exhibit id MAP gives JST credit that has no articulated exhibit."],
["Exact repeats, named exhibits","546","261","1,787","789","The same repeat on named exhibits. One college holds 49 of these rows (147 units) and another holds none."],
["Exact repeats, JST area and elective credit","444","422","600","43","The same repeat on JST area and elective rows that carry no exhibit id."],
["Same exam under two exhibit versions","10","10","42","18","One student's exam recorded under two exhibit versions of the same exam (a score band and a historical version), at 2 colleges, 4 of them (24 units) at one college."],
["All duplicate rows removed","6,975","about 6,300","7,846","3,118","The total taken out in the comparison below. Students are barely affected because each of these students keeps one copy."],
["Batch exam upload at one college, checked for repeats","Included above","7,716 students","—","—","One college holds 26,739 rows for 7,716 students, each in one catalog year, and 26,735 different student and exam pairs. These are separate exam records, not repeats."],
["Same recommendation text across exhibits, not yet acted on (JST)","35,447 at most","—","80,830 at most","—","The same recommendation text for one student listed under different exhibits, which is where Marine Corps skill-level repeats would show. Different courses can share the same text, so this is an upper bound. The units are not counted as applied."],
["Same recommendation repeated inside one exhibit, not yet acted on (JST)","543","88","1,323","—","The same exhibit listing one recommendation more than once for one student. Small, and not counted as applied."],
["Load batches and upload dates","Cannot test","—","—","—","Student rows carry no load or upload date, so repeats across batches cannot be seen directly. The load log shows repeats were removed on the source row id when the data was loaded, 5,671 of them on Aug 10."],
];
const CDUPCMP: Col[] = [
  { h: "Measure", i: 0, f: "t" }, { h: "Before", i: 1, f: "t" }, { h: "After removal", i: 2, f: "t" },
  { h: "Dashboard", i: 3, f: "t" }, { h: "Difference after", i: 4, f: "t", tone: true }, { h: "Where it stands", i: 5, f: "t", left: true },
];
const DUPCMP: Cell[][] = [
["Applied units","438,118 (Dec 6 read)","430,272","295,088","+135,184 (+45.8%)","Defect still to find. Duplicates account for 7,846 units, about 5% of the difference."],
["Transcribed units","123,366 (Dec 6 read)","120,248","88,941","+31,307 (+35.2%)","Defect still to find. Duplicates account for 3,118 units, about 9% of the difference."],
["Students","62,466 (Dec 6 read)","62,466","61,694","+772 (+1.3%)","Defect still to find. Removing duplicate rows does not remove any student, and the Dec 5 load date explains only part of the difference."],
];
const DISC: Cell[][] = [
["Applied and transcribed units after removing duplicates","Defect still to find","Removing all 6,975 duplicate rows we found leaves 430,272 applied units against the dashboard's 295,088, and 120,248 transcribed units against 88,941. Two colleges with large batch exam uploads account for 85% of the applied-unit difference (87,001 and 34,544 units) and one of them alone accounts for 92% of the transcribed-unit difference (31,787 units). Outside that college, the Custom Report's workforce and other transcribed units are about 71,600 against the dashboard's 71,849, so the two sources agree closely there."],
["Two colleges with large batch exam uploads, which side looks wrong","Defect still to find","One college looks clean in the Custom Report: 7,716 batch-uploaded students, 26,735 different exam records and no repeats, all at Applied to CPL Plan. The dashboard shows that college with 2,685 students and 37,691 units against 8,202 students and 124,692 units here, which is roughly one catalog year of the batch upload (36,153 units in 2025-26), so the dashboard may be counting only part of it. The other college's transcribed units are posted across catalog years 2020-21 to 2026-27 and look like real transcript postings, against 2,399 in the dashboard. We cannot yet say which side is wrong, so each is listed as a defect still to find."],
["Source of Tables 3 to 8","Reconciled","The student-level read (the Custom Report: MAP's student credit records read directly) gained one student with 5 applied units between the Dec 5 load behind Tables 3 to 8 and a re-read on Dec 6, so those tables keep the Dec 5 figures of 62,465 students and 438,113 units."],
["Table 5, Military training and Not linked to an articulated exhibit (formerly Unmatched)","Reconciled","Table 5 used to show 16 students under Military training and 34,505 under Not linked to an articulated exhibit (formerly labeled Unmatched). The JST, which lists a service member's ACE ID occupations and courses with their credit recommendations, is the exhibit for military credit and has no exhibit id, so JST credit and credit on ACE military exhibits (exhibit ids from the American Council on Education for military training) now count as Military training: 33,166 students and 171,633 units. The row now named Not linked to an articulated exhibit (not military) is 1,355 students and 8,234 units."],
["Where the 34,505 students once labeled Unmatched went","Reconciled","33,161 hold military credit (31,935 with JST credit and 5,660 on ACE military exhibits, 4,434 of them in both), and 1,355 hold other credit: standardized assessment 1,022, industry certification 197, portfolio review 69 and credit by exam 67. Eleven students hold both kinds, so 33,161 plus 1,355 less 11 is 34,505."],
["Tables 3 and 6, Not linked to an articulated exhibit row","Reconciled","The same split applies. The row formerly labeled not matched became military credit not linked to an articulated exhibit (33,161 students, 171,487 units) and other credit not linked to an articulated exhibit (1,355 students, 8,234 units), and the totals did not change."],
["Table 4 against Table 5, Military","Reconciled","Table 4 counts 33,164 Military students by CPL type (the kind of prior learning) and Table 5 counts 33,166 by mode of learning; the 2 extra students and 29 extra units are on exhibits tagged Military training in the exhibit list that carry another type code."],
["Table 8, JST rows","Reconciled","The two JST rows hold 23,351 and 16,320 students, but 7,736 students are in both, so 31,935 students hold JST credit, counted once."],
["Table 8, Colleges column","Explained","The Colleges figure on the JST rows (72 and 32) counts colleges where students hold the credit, because the colleges that give credit for these exhibits are not on file yet."],
["Student columns in Tables 3 to 6","Explained","A student with credit in more than one row is counted in each, so the student columns add to more than the 62,465 total: 62,904 in Table 3, 62,754 in Table 4, 63,093 in Table 5 and 68,207 in Table 6. The total rows count each student once."],
["Table 6, disciplines","Explained","A discipline is a subject area such as Engineering. A student with credit in several disciplines is counted in each, and 4,062 students sit in the More than one discipline row because one exhibit can carry several disciplines."],
["Applied units across rows","Reconciled","Each row is rounded to a whole unit, so the rows add to 438,115 in Table 3, 438,113 in Table 4, 438,115 in Table 5 and 438,118 in Table 6, against a true total of 438,112.5."],
["Table 6, transcribed units","Explained","The rows add to 123,299 transcribed units, 67 below the 123,366 total, because Commercial Services and Education have fewer than 10 transcribed students and their transcribed units are hidden for privacy."],
["Table 2 students and units against Table 1","Explained","The college rows add to 61,669 students, 25 below 61,694: 23 are the hidden students of six colleges with fewer than 10, and 2 are a gap inside the dashboard's own college rows (they add to 61,692), whose cause is not known."],
["Table 2 units against Table 1","Reconciled","The college rows add to 294,957 applied units and 88,905 transcribed units; the 131 and 37 units missing from the cards' 295,088 and 88,941 are the hidden units of the six small colleges, and the dashboard's own rows add to the cards exactly."],
["Table 2, By population tab","Explained","The columns add to less than the cards (33,270, 28,540 and 967) because dashes and <10 hide small colleges' cells; the dashboard's own rows add to 33,267, 28,528 and 962."],
["Table 1 population groups","Reconciled","Military 33,270 plus Workforce and other 28,540 is 61,810, against 61,694 students, because 116 students are in both groups; Apprentice students sit inside Workforce and other."],
["Table 1 population units","Defect still to find","Military and Workforce and other applied units add to 304,947, which is 9,859 above the 295,088 total. The 116 students in both groups would need about 85 units each to explain it, against an average of 4.8. Transcribed units add to 88,939, within 2 of 88,941."],
["Table 2 savings","Reconciled","Savings add to $421.9M against the $422M card, and 20-year impact (the savings projected over twenty years) to $1,702.0M against $1.7B, because each college's figure is rounded."],
["College counts","Reconciled","Table 2 shows 109 active colleges, 20 Leading and 78 Veteran Star colleges, the same as the dashboard cards and Table 1."],
["Credit recs by college","Defect still to find","Tables 2 and 7 add to 17,677 credit recs (the credit the exhibits recommend) across colleges, 119 below the statewide 17,796."],
["Exhibits by college","Explained","Colleges add to 12,159 exhibits against 7,564 statewide, because an exhibit that several colleges articulate is counted at each of them."],
["Credit recs and exhibits in Tables 3 to 5","Reconciled","These columns come from the dashboard's articulation list, not from student records, and the rows add to the statewide 17,796 credit recs and 7,564 exhibits in Tables 3, 4 and 5."],
["Colleges and disciplines in Tables 3 to 6","Explained","These articulation counts do not add across rows because the same college or discipline appears under several categories; Table 3 shows 100, 24 and 70 colleges against 103 articulating colleges in Table 1."],
["Cells marked Not on file yet","Explained","The figure has not been given to COBI: unit columns by population in Table 2 (the dashboard feed leaves them out), Justice-involved learning in Table 5, discipline, credit recs and courses for the exhibit titles in Table 8, and the student columns in Table 9."],
["Table 9, missing student columns","Explained","Table 9 counts opportunities, not students. Student credit names the college course only as free text (2,116 different values), which cannot yet be matched to a unified course, a course identity shared across colleges."],
["Aug 28 dip in units","Defect still to find","Applied units fell from 224,157 to 216,544 and transcribed units from 80,443 to 72,558 on Aug 28 with no fall in students. The cause is not known and it is not tied to the August duplicate cleanup."],
["Table 1 percents and number changes","Reconciled","Every percent is recomputed from the dashboard's daily history and matches the live card; the number beside it is the difference between the same two snapshots."],
];
const CCMP: Col[] = [
  { h: "Measure", i: 0, f: "t" }, { h: "Custom Report", i: 1, f: "t" }, { h: "MAP dashboard, Dec 4", i: 2, f: "t" },
  { h: "Difference", i: 3, f: "t", tone: true }, { h: "Status", i: 4, f: "t", left: true }, { h: "Likely cause, or how it was reconciled", i: 5, f: "t", left: true },
];
const CDISC: Col[] = [
  { h: "Where", i: 0, f: "t" }, { h: "Status", i: 1, f: "t", left: true }, { h: "What we found", i: 2, f: "t", left: true },
];

function fmt(v: Cell | undefined, f: Fmt): string {
  if (f === "nf") return NF;
  if (v === undefined) return "—";
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return "";
  if (f === "x") return DIST[v] ?? "—";
  if (f === "r") return v.toFixed(2);
  if (f === "p") return v.toFixed(1) + "%";
  if (f === "m") return v === 0 ? "$0" : v >= 1 ? "$" + v.toFixed(1) + "M" : "$" + Math.round(v * 1000) + "K";
  if (f === "d") {
    if (v <= 0) return "Today";
    if (v === 1) return "1 day";
    if (v < 365) return v + " days";
    return Math.floor(v / 365) + " yr " + Math.floor((v % 365) / 30) + " mo";
  }
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function rank(v: Cell | undefined): [number, number | string] {
  if (typeof v === "number") return [0, v];
  if (v === "<10") return [1, 0];
  if (typeof v === "string" && v !== "—" && v !== NF) return [0, v];
  return [2, 0];
}

function Spark({ values, color }: { values: number[]; color: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const pts = values.map((v: number, k: number) => `${(k / (values.length - 1)) * 96 + 2},${22 - ((v - min) / span) * 20}`).join(" ");
  return (
    <svg width="100" height="24" viewBox="0 0 100 24" role="img" aria-label="30-day trend">
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinejoin="round" />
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
const MIN_COL = 48;
const GRIP = "#6F86A6";

function DashTable({ cols, rows, total, sortable = true, maxHeight }: { cols: Col[]; rows: Cell[][]; total?: Cell[]; sortable?: boolean; maxHeight?: number }) {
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
  const sorted = sort === null ? rows : [...rows].sort((a: Cell[], b: Cell[]) => {
    const ra = rank(a[sort.i]);
    const rb = rank(b[sort.i]);
    if (ra[0] !== rb[0]) return ra[0] - rb[0];
    const va = ra[1];
    const vb = rb[1];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
    return String(va).localeCompare(String(vb)) * sort.dir;
  });
  const groups: { g: string; span: number }[] = [];
  cols.forEach((c: Col) => {
    const g = c.g ?? "";
    const last = groups[groups.length - 1];
    if (last && last.g === g) last.span += 1; else groups.push({ g, span: 1 });
  });
  const hasGroups = cols.some((c: Col) => c.g !== undefined);
  const cellPad = "8px 10px";
  const fixed = widths !== null;
  const sum = widths === null ? 0 : widths.reduce((a: number, b: number) => a + b, 0);
  const gs = (k: number): boolean => hasGroups && k > 0 && (cols[k].g ?? "") !== (cols[k - 1].g ?? "");
  const gl: CSSProperties = { borderLeft: `1px solid ${theme.border.default}` };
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
    const shown = Array.isArray(v) ? "" : fmt(v, c.f);
    const ink = c.tone ? changeInk(shown) : undefined;
    const base: CSSProperties = { padding: cellPad, borderBottom: `1px solid ${theme.border.subtle}`, textAlign: c.left ? "left" : "center", whiteSpace: c.left ? "normal" : "nowrap", minWidth: c.left && !fixed ? 150 : undefined, color: ink ?? theme.text.primary, fontWeight: isTotal ? theme.weight.semibold : theme.weight.regular, overflow: fixed ? "hidden" : undefined, textOverflow: fixed && !c.left ? "ellipsis" : undefined };
    const bg = isTotal ? theme.bg.subtle : theme.bg.base;
    const style = k === 0 ? { ...base, ...firstCell(bg, 3) } : { ...base, background: bg, ...(gs(k) ? gl : {}) };
    return (
      <td key={k} style={style}>
        {Array.isArray(v) ? <Spark values={v} color={(theme.kind === "light" ? NAVY : theme.text.primary)} /> : shown}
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
          {hasGroups ? (
            <tr>
              {groups.map((g: { g: string; span: number }, k: number) => (
                <th key={k} colSpan={g.span} style={{ background: HEAD_BG, color: HEAD_INK, fontWeight: theme.weight.semibold, padding: "6px 10px 0", textAlign: k === 0 ? "left" : "center", whiteSpace: "nowrap", overflow: fixed ? "hidden" : undefined, ...(k === 0 ? edge(HEAD_BG, 4) : gl) }}>
                  {g.g}
                </th>
              ))}
              {fixed ? <th style={fillBg(HEAD_BG)} /> : null}
            </tr>
          ) : null}
          <tr ref={headRef}>
            {cols.map((c: Col, k: number) => {
              const canSort = sortable && c.i >= 0;
              const style: CSSProperties = { background: HEAD_BG, color: HEAD_INK, fontWeight: theme.weight.semibold, padding: cellPad, paddingRight: fixed ? 16 : undefined, textAlign: k === 0 ? "left" : "center", verticalAlign: "bottom", borderBottom: `1px solid ${theme.border.default}`, minWidth: k === 0 && !fixed ? 150 : undefined, whiteSpace: k === 0 ? "normal" : "nowrap", position: "relative", ...(k === 0 ? edge(HEAD_BG, 5) : gs(k) ? gl : {}) };
              return (
                <th key={k} style={style} aria-sort={sort && sort.i === c.i ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                  <div style={{ overflow: fixed ? "hidden" : undefined, textOverflow: fixed ? "ellipsis" : undefined }}>
                    {canSort ? (
                      <button type="button" aria-label={`Sort by ${c.g ? c.g + " " : ""}${c.h}`} onClick={() => onSort(c.i)} style={{ background: "none", border: "none", padding: 0, margin: 0, font: "inherit", fontWeight: theme.weight.semibold, color: COBALT, cursor: "pointer", textAlign: "inherit", textDecoration: "none", whiteSpace: "inherit" }}>
                        {c.h}
                        {sort && sort.i === c.i ? <SortArrow dir={sort.dir} /> : null}
                      </button>
                    ) : c.h}
                  </div>
                  {fixed ? (
                    <span
                      role="separator"
                      aria-orientation="vertical"
                      aria-label={`Resize the ${c.h} column. Drag, or double-click to reset.`}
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

function Card({ num, title, source, children, calc }: { num?: number; title: string; source: string; children: ReactNode; calc: string }) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(false);
  const link = theme.kind === "light" ? COBALT : theme.text.accent;
  const fs = { fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight };
  return (
    <div style={{ border: `1px solid ${theme.border.default}`, borderRadius: 12, padding: 16, background: theme.bg.base, ...fs }}>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 8, marginBottom: 4 }}>
        <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, lineHeight: 1.25, color: theme.kind === "light" ? NAVY : theme.text.primary }}>{num === undefined ? "" : `Table ${num} · `}{title}</div>
        <button type="button" onClick={() => setOpen((o: boolean) => !o)} aria-expanded={open} style={{ background: "none", border: "none", padding: 0, font: "inherit", color: link, textDecoration: "underline", cursor: "pointer" }}>
          {open ? "Calculation and source (close)" : "Calculation and source"}
        </button>
      </div>
      <div style={{ color: theme.text.secondary, marginBottom: 10, fontSize: 12, lineHeight: 1.45 }}>{source}</div>
      {open ? (
        <div style={{ background: theme.bg.subtle, borderRadius: 8, padding: 12, marginBottom: 12, color: theme.text.primary, fontSize: 12, lineHeight: 1.45 }}>{calc}</div>
      ) : null}
      {children}
    </div>
  );
}


const WASH = "radial-gradient(circle at 60% 55%, rgba(205, 226, 245, 0.45), rgba(205, 226, 245, 0) 32%), linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 55%, #F5FAFF 76%, #EAF4FB 100%)";
const SERIF = "'Playfair Display', Georgia, serif";

interface TileRow { l: string; v: string; d: string; dir: number }
interface TileData { label: string; head: string; sub: string; delta: string; dir: number; rows: TileRow[] }

const TILES: TileData[] = [
  { label: "CPL students", head: "61,694", sub: "49,694 on Aug 8", delta: "+12,000 · +24.1%", dir: 1, rows: [
    { l: "Military", v: "33,270", d: "+24.7% since Aug 8", dir: 1 },
    { l: "Workforce and other", v: "28,540", d: "+23.6% since Aug 8", dir: 1 },
    { l: "Apprentice", v: "967", d: "+64.2% since Aug 8", dir: 1 },
  ] },
  { label: "Applied units", head: "295,088", sub: "216,363 on Aug 8", delta: "+78,725 · +36.4%", dir: 1, rows: [
    { l: "Military", v: "151,945", d: "—", dir: 0 },
    { l: "Workforce and other", v: "153,002", d: "—", dir: 0 },
    { l: "Apprentice", v: "11,869", d: "—", dir: 0 },
    { l: "Per student", v: "4.78", d: "from 4.35 · +9.9% since Aug 8", dir: 1 },
  ] },
  { label: "Transcribed units", head: "88,941", sub: "76,262 on Aug 8", delta: "+12,679 · +16.6%", dir: 1, rows: [
    { l: "Military", v: "17,090", d: "—", dir: 0 },
    { l: "Workforce and other", v: "71,849", d: "—", dir: 0 },
    { l: "Apprentice", v: "6,110", d: "—", dir: 0 },
    { l: "Per student", v: "1.44", d: "from 1.53 · −6.1% since Aug 8", dir: -1 },
  ] },
];

function useInk() {
  const theme = useGrokTheme();
  return theme.kind === "light" ? NAVY : theme.text.primary;
}

function Band({ title, lede }: { title: string; lede: string }) {
  return (
    <div style={{ background: WASH, border: "1px solid rgba(0, 47, 109, 0.14)", borderRadius: 12, padding: "18px 20px" }}>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 28, lineHeight: 1.2, color: NAVY }}>{title}</div>
      <div style={{ marginTop: 6, color: "#3A3A36", fontSize: 12, lineHeight: 1.45 }}>{lede}</div>
    </div>
  );
}

function Tile({ t }: { t: TileData }) {
  const theme = useGrokTheme();
  const ink = useInk();
  const tone = (d: number) => (d > 0 ? (theme.kind === "light" ? UP_INK : theme.text.success) : d < 0 ? (theme.kind === "light" ? DOWN_INK : theme.text.danger) : theme.text.tertiary);
  return (
    <div style={{ border: `1px solid ${theme.border.default}`, borderRadius: 10, padding: "12px 16px", background: theme.bg.base, fontFamily: theme.font.family, fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight }}>
      <div style={{ color: theme.text.secondary }}>{t.label}</div>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 30, lineHeight: 1.15, color: ink, marginTop: 2 }}>{t.head}</div>
      <div style={{ color: tone(t.dir), fontWeight: theme.weight.semibold, marginTop: 2 }}>{t.delta} since Aug 8</div>
      <div style={{ color: theme.text.secondary }}>{t.sub}</div>
      <div style={{ marginTop: 8, borderTop: `1px solid ${theme.border.subtle}` }}>
        {t.rows.map((r: TileRow) => (
          <div key={r.l} style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "0 12px", padding: "4px 0", borderBottom: `1px solid ${theme.border.subtle}` }}>
            <span style={{ color: theme.text.primary }}>{r.l}</span>
            <span><span style={{ fontWeight: theme.weight.semibold, color: theme.text.primary }}>{r.v}</span> <span style={{ color: tone(r.dir) }}>{r.d}</span></span>
          </div>
        ))}
      </div>
    </div>
  );
}

function niceTop(max: number): number {
  const raw = max / 3;
  const mag = Math.pow(10, Math.floor(Math.log10(raw)));
  const r = raw / mag;
  const step = r > 5 ? 10 * mag : r > 2 ? 5 * mag : r > 1 ? 2 * mag : mag;
  return step * 3;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function Trend({ label, values, head, delta, dir, extra, mark }: { label: string; values: number[]; head: string; delta: string; dir: number; extra?: string; mark?: number }) {
  const theme = useGrokTheme();
  const ink = useInk();
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(420);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setW(Math.max(240, Math.floor(el.clientWidth)));
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);
  const H = 150;
  const padL = 52;
  const padR = 10;
  const padT = 10;
  const padB = 24;
  const top = niceTop(Math.max(...values));
  const x = (k: number) => padL + (k / (values.length - 1)) * (w - padL - padR);
  const y = (v: number) => padT + (1 - v / top) * (H - padT - padB);
  const pts = values.map((v: number, k: number) => `${x(k).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const base = H - padB;
  const area = `${padL},${base} ${pts} ${x(values.length - 1).toFixed(1)},${base}`;
  const t0 = Date.UTC(2026, 7, 8);
  const monthTicks: { k: number; t: string }[] = [];
  values.forEach((_: number, k: number) => {
    const d = new Date(t0 + k * 86400000);
    if (k === 0 || d.getUTCDate() === 1) monthTicks.push({ k, t: MONTHS[d.getUTCMonth()] + (k === 0 ? " 8" : "") });
  });
  const tone = dir > 0 ? (theme.kind === "light" ? UP_INK : theme.text.success) : dir < 0 ? (theme.kind === "light" ? DOWN_INK : theme.text.danger) : theme.text.secondary;
  return (
    <div style={{ border: `1px solid ${theme.border.default}`, borderRadius: 10, padding: "12px 16px", background: theme.bg.base, fontFamily: theme.font.family, fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight, minWidth: 0 }}>
      <div style={{ color: theme.text.secondary }}>{label}</div>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "0 10px" }}>
        <span style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 24, color: ink }}>{head}</span>
        <span style={{ color: tone, fontWeight: theme.weight.semibold }}>{delta}</span>
      </div>
      {extra ? <div style={{ color: theme.text.secondary }}>{extra}</div> : <div style={{ color: theme.text.secondary }}>Daily, Aug 8 to Dec 4</div>}
      <div ref={ref} style={{ width: "100%", marginTop: 6 }}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={`${label}, daily from Aug 8 to Dec 4, axis from zero`} style={{ display: "block" }}>
          {[0, 1, 2, 3].map((n: number) => {
            const v = (top / 3) * n;
            return (
              <g key={n}>
                <line x1={padL} x2={w - padR} y1={y(v)} y2={y(v)} stroke={theme.border.subtle} strokeWidth="1" />
                <text x={padL - 6} y={y(v) + 4} textAnchor="end" fontSize="13" fill={theme.text.tertiary}>{Math.round(v).toLocaleString("en-US")}</text>
              </g>
            );
          })}
          <polygon points={area} fill={ink} fillOpacity="0.08" />
          <polyline points={pts} fill="none" stroke={ink} strokeWidth="1.8" strokeLinejoin="round" />
          {mark !== undefined ? (
            <g>
              <line x1={x(mark)} x2={x(mark)} y1={padT} y2={base} stroke={theme.text.tertiary} strokeWidth="1" strokeDasharray="3 3" />
              <circle cx={x(mark)} cy={y(values[mark])} r="3" fill={theme.bg.base} stroke={ink} strokeWidth="1.5" />
            </g>
          ) : null}
          {monthTicks.map((m: { k: number; t: string }, n: number) => (
            <text key={m.t} x={x(m.k)} y={H - 6} textAnchor={n === 0 ? "start" : "middle"} fontSize="13" fill={theme.text.tertiary}>{m.t}</text>
          ))}
        </svg>
      </div>
    </div>
  );
}

function TrendPanel() {
  const ink = useInk();
  const theme = useGrokTheme();
  const dip = 20;
  return (
    <div style={{ border: `1px solid ${theme.border.default}`, borderRadius: 12, padding: 16, background: theme.bg.base, fontFamily: theme.font.family, fontSize: theme.font.body1.fontSize, lineHeight: theme.font.body1.lineHeight }}>
      <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, color: ink }}>Trend since Aug 8</div>
      <div style={{ color: theme.text.secondary, marginBottom: 12, fontSize: 12, lineHeight: 1.45 }}>Three daily series, each axis from zero. The window starts on Aug 8, after a duplicate cleanup of batch-uploaded students at one college.</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
        <Trend label="CPL students" values={TREND.students} head="61,694" delta="+24.1% since Aug 8" dir={1} />
        <Trend label="Applied units" values={TREND.applied} head="295,088" delta="+36.4% since Aug 8" dir={1} mark={dip} />
        <Trend label="Transcribed units" values={TREND.transcribed} head="88,941" delta="+16.6% since Aug 8" dir={1} mark={dip} extra="30.1% of applied units today, 35.2% on Aug 8" />
      </div>
      <div style={{ color: theme.text.secondary, marginTop: 10, fontSize: 12, lineHeight: 1.45 }}>The dashed mark on Aug 28 flags a dip of unknown cause in applied units (224,157 to 216,544) and transcribed units (80,443 to 72,558), with no dip in students. It is not tied to the August duplicate cleanup, and nothing here says credit was lost.</div>
    </div>
  );
}


const SRC_A = "Source: dashboard feed (the CPL Dashboard's own counts, same as the KPI cards), page data of Dec 4, 2026, 7:23 PM PT.";
const SRC_B = "Source: MAP student-level credit records of Dec 5, 2026, using the dashboard's rule (any credit with applied units above 0), with articulation counts from the current dashboard.";
const SRC_P = "Source: MAP student-level credit records of Dec 5, 2026, counting only credit applied to a CPL plan (a narrower rule than the dashboard's), with articulation counts from the current dashboard.";
const CAV_FEED = "The dashboard feed behind Tables 1, 2 and 7 shows 61,694 students and 295,088 applied units (Dec 4, 7:23 PM PT), while MAP's student-level records, the Custom Report, show 62,465 students (1.2% more) and 438,113 applied units (48% more) on its Dec 5 load. About these numbers at the bottom lists each comparison and what is still not explained.";
const CAV_PLAN = "This table counts only credit applied to a CPL plan, which gives 48,825 students, while Tables 4 and 5 use the dashboard's wider rule and give 62,465. The 13,640 students in between are mostly military basic service credit with the status Needs Action, so do not set this table beside Tables 4 and 5.";
const CAV_DEFAULT = "The Joint Services Transcript (JST) is the exhibit for military credit and lists all of a service member's ACE ID occupations and courses with their credit recommendations, so it carries no single exhibit id.";
const CAV_WORKER = "The dashboard feed sends military, workforce and apprentice units for each college, but the worker (the nightly step that copies the feed into COBI) drops them, so the population unit columns read Not on file yet until it carries them.";
const PRIV = "<10 means fewer than 10 students, hidden for privacy; a dash beside it hides a figure that would let a reader work the small number out.";

export default function App() {
  const [t1, setT1] = useState("Students and units");
  const [t2, setT2] = useState("Students and units");
  const t2cols = t2 === "Students and units" ? C2A : t2 === "By population" ? C2B : C2C;
  return (
    <Page title="COBI dashboard tables: students first (mock)" summary="Mock for review. Figures come from the current dashboard data; caveats are marked." width="full">
      <Section id="top">
        <Band title="CPL students and units" lede="Window: August 8, 2026 (after a duplicate cleanup of batch-uploaded students at one college) to December 4, 2026. Not a year-over-year comparison." />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, marginTop: 12 }}>
          {TILES.map((t: TileData) => <Tile key={t.label} t={t} />)}
        </div>
        <Notes items={[
          { k: "note", t: "Source: dashboard feed, same figures as the KPI cards. Population groups overlap: Military 33,270 plus Workforce and other 28,540 is 61,810, against 61,694 students, because 116 students are in both, and Apprentice sits inside Workforce and other. Unit counts by population are today's totals, and earlier values are not stored, so their change shows a dash. Transcribed units by population add to 88,939, within 2 of the 88,941 total, but Military and Workforce and other applied units add to 304,947, which is 9,859 more than the 295,088 total, and the cause is not known yet." },
          { k: "note", t: "One college did a big duplicate cleanup in August 2026, along with a new duplicate-handling system for batch-uploaded students. The window and every change on this page start on Aug 8, after it." },
        ]} />
        <div style={{ marginTop: 16 }}><TrendPanel /></div>
      </Section>

      <Section id="key">
        <Notes items={[
          { k: "note", t: "CPL is credit for prior learning. Applied units are units applied to a student's CPL plan (the current dashboard calls them Eligible Units); transcribed units are units posted to the student's transcript." },
          { k: "note", t: "Each table leads with students and units, then the articulation counts (credit recommendations, exhibits, courses and colleges, the supply of CPL opportunities)." },
          { k: "privacy", t: PRIV + " No table lists a student, a name or any staff detail." },
          { k: "note", t: "Column headers in blue sort the table. Drag the thin grip on the right edge of any header to resize that column, and double-click the grip to reset the table's column widths. Calculation and source opens a short note on each table." },
        ]} />
      </Section>

      <Section id="t1">
        <Card num={1} title="KPI trends" source={SRC_A + " Daily snapshots since Aug 8, 2026."} calc="Today is the Dec 4, 2026 snapshot. Change columns compare it with the snapshot 1, 7 and 30 days earlier, with Oct 1 (start of the academic quarter) and with Aug 8, the start of the window. Per-student rows divide units by CPL students on the same day. Rows counting colleges or titles show the count change rather than a percent. Sparklines show the last 30 days.">
          <Tabs options={["Students and units", "Articulation supply"]} value={t1} onChange={setT1} />
          <DashTable cols={C1} rows={t1 === "Students and units" ? T1A : T1B} sortable={false} />
          <Notes items={[
            { k: "note", t: "Each change shows the percent first and, in brackets, the number it comes from: whole students or units, units per student to two decimals, and savings in millions of dollars. Both come from the same pair of daily snapshots. The rows that count colleges or titles show only the number change, because they have no percent." },
            { k: "note", t: "Since Aug 8 replaces the old 1 year column, which read a dash on every row. Common exhibit titles and CCC common titles began Jul 9, 2026, so Aug 8 is their first window value." },
            { k: "note", t: "Applied and transcribed units dipped on Aug 28 with no dip in students; the cause is unknown. The trend panel above marks it." },
            { k: "note", t: "Units for military, workforce and apprentice students are not stored day by day yet, so they have no rows here." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t2">
        <Card num={2} title="College activity" source={SRC_A + " 116 colleges, in order of students."} calc="One row per college from the dashboard feed. Per student divides units by the college's students. Transcribed share is transcribed units as a share of applied units. Tier: Leading colleges meet at least 3 of 5 marks (500+ students, 3,000+ applied units, 5+ applied units per student, 25%+ transcribed share, 3+ transcribed units per student). Veterans are veterans reported to the state student data system; JST students have a Joint Services Transcript (the military's record of training) in MAP; a Veteran Star college has JST students equal to 75% or more of its veterans.">
          <Tabs options={["Students and units", "By population", "Articulations and savings"]} value={t2} onChange={setT2} />
          <DashTable cols={t2cols} rows={T2} maxHeight={532} />
          <Notes items={[
            { k: "privacy", t: "Six colleges have 1 to 9 students. Their students show <10 and their units, savings and population figures are hidden. Zero is shown as 0." },
            { k: "privacy", t: "By population: where one population is under 10, the other main population shows a dash, since it could be subtracted from the college's students." },
            { k: "note", t: "The college rows add to 61,669 students, 25 below the 61,694 in Table 1: 23 are the hidden students of the six small colleges, and 2 are a gap inside the dashboard's own college rows, which add to 61,692. Applied and transcribed units add to 294,957 and 88,905, below the cards' 295,088 and 88,941 by the hidden units of those six colleges." },
            { k: "note", t: "On the By population tab the Military, Workforce and Apprentice columns add to less than the cards (33,270, 28,540 and 967), because dashes and <10 hide small colleges' cells; the dashboard's own college rows add to 33,267, 28,528 and 962." },
            { k: "note", t: "On the Articulations tab, exhibits add to 12,159 across colleges against 7,564 statewide, because an exhibit that several colleges articulate is counted at each of them; credit recs add to 17,677 across colleges, 119 below the statewide 17,796, for a reason not yet known." },
            { k: "caveat", t: CAV_WORKER },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t3">
        <Card num={3} title="CCC Collaborative and local exhibits" source={SRC_B} calc="Student credit is matched to its exhibit, then to the exhibit's type: Local (one college's own articulation), CCC Collaborative (statewide faculty workgroup articulation), Industry or Other. Credit not linked to an articulated exhibit has two rows, military credit and all other credit, so the table adds up. Articulation columns are the current dashboard's counts.">
          <DashTable cols={C3} rows={T3} total={T3T} />
          <Notes items={[
            { k: "note", t: "A student with credit in more than one category counts in each row, so the student column adds to 62,904, which is 439 more than the 62,465 in the total row, which counts each student once." },
            { k: "note", t: "The current dashboard counts Industry and Other articulations together, so the Other row reads With Industry." },
            { k: "caveat", t: CAV_FEED },
            { k: "caveat", t: CAV_DEFAULT + " The military row holds 33,161 students: 31,935 with JST credit and 5,660 on ACE military exhibits (American Council on Education exhibit ids for military training), with 4,434 in both. The other row holds 1,355 students, and 11 students are in both rows." },
          ]} />
        </Card>
      </Section>

      <Section id="t4">
        <Card num={4} title="CPL type" source={SRC_B} calc="Student credit is matched to its exhibit's CPL type, using the same type rules as the published college credit summary. Transcribed share is transcribed units as a share of applied units. Figures are for all colleges and catalog years, as of Dec 5, 2026.">
          <DashTable cols={C4} rows={T4} total={T4T} />
          <Notes items={[
            { k: "note", t: "A student with more than one CPL type counts in each row, so the student column adds to 62,754, which is 289 more than the 62,465 in the total row, which counts each student once. Military here is 33,164 students; Table 5 shows 33,166 for Military training, because it follows the exhibit list's mode of learning instead of the CPL type." },
            { k: "note", t: "History by type is not stored yet, so this table has no change columns." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t5">
        <Card num={5} title="Mode of learning" source={SRC_B} calc="Student credit is matched to its exhibit's mode of learning; each exhibit has exactly one mode. Credit whose exhibit is not in the exhibit list is counted as Military training when it is military credit (JST credit, or a military exhibit id from ACE, the American Council on Education), and otherwise has its own row, Not linked to an articulated exhibit (not military). Articulation columns are the current dashboard's counts.">
          <DashTable cols={C5} rows={T5} total={T5T} />
          <Notes items={[
            { k: "note", t: "Military training now counts all military credit, including JST credit (31,935 students) and credit on ACE military exhibits (5,660 students), with 4,434 students in both. Before this change that credit sat in the row now named Not linked to an articulated exhibit, and Military training showed 16 students." },
            { k: "note", t: "Not linked to an articulated exhibit (not military) is now 1.9% of applied units (1,355 students, 8,234 units): credit whose exhibit is not in the exhibit list and is not military, mostly standardized assessment (1,022 students), then industry certification (197), portfolio review (69) and credit by exam (67). Of the 34,505 students once in that row (then labeled Unmatched), 33,161 hold military credit, and 11 hold both kinds." },
            { k: "note", t: "A student with credit in more than one mode counts in each row, so the student column adds to 63,093, which is 628 more than the 62,465 in the total row, which counts each student once." },
            { k: "note", t: "Justice-involved learning reads Not on file yet because the Dec 5 student read listed no figure for it." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t6">
        <Card num={6} title="CCC discipline" source={SRC_B + " Discipline is known for 25.3% of applied units (110,885 of 438,113)."} calc="Student credit carries no discipline, so it is matched through its exhibit's discipline. 29.8% of applied units sit on exhibits with no discipline, 39.1% are military credit not linked to an articulated exhibit (JST and ACE ids), 1.9% is other credit not linked to an articulated exhibit and 3.8% sit on exhibits with more than one discipline. A truer path traces each credit to the college course it lands in and that course's discipline.">
          <DashTable cols={C6} rows={T6} total={T6T} />
          <Notes items={[
            { k: "note", t: "Recommended: hold this table until student credit can be traced to the college course and its discipline." },
            { k: "note", t: "A student with credit in more than one discipline counts in each row, so the student column adds to 68,207, which is 5,742 more than the 62,465 in the total row, which counts each student once. Applied units add to 438,118 against a true total of 438,112.5, because each row is rounded to a whole unit." },
            { k: "privacy", t: "Education and Commercial Services transcribed cells are under 10 students and show <10; their transcribed units show a dash, so the transcribed units in the rows add to 123,299, which is 67 below the 123,366 total." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t7">
        <Card num={7} title="Colleges, articulations and students" source={SRC_A + " 103 colleges with articulations, in order of students."} calc="Students and units come from the dashboard feed, as in Table 2. Articulation columns are the current dashboard's counts by college: credit recommendations, exhibits, disciplines, CCC Collaborative credit recommendations and industry certifications.">
          <DashTable cols={C7} rows={T7} maxHeight={532} />
          <Notes items={[
            { k: "note", t: "Recommended: fold this table into Table 2, since both list colleges. Ranked by articulations, one college leads with 1,551 credit recommendations and 57 students; ranked by students, another leads with 6,787." },
            { k: "privacy", t: "Four colleges have 1 to 9 students: students show <10 and units are hidden." },
            { k: "note", t: "Credit recs add to 17,677 across colleges, 119 below the statewide 17,796, for a reason not yet known; exhibits add to more than the statewide count because an exhibit that several colleges articulate is counted at each of them." },
            { k: "caveat", t: CAV_FEED },
          ]} />
        </Card>
      </Section>

      <Section id="t8">
        <Card num={8} title="Top exhibits by students" source={SRC_B} calc="Student credit grouped by exhibit title, all colleges, ranked by students with applied units. The first two rows are JST credit: area and elective credit, then course credit. The five AP rows are the next titles by students.">
          <DashTable cols={C8} rows={T8} />
          <Notes items={[
            { k: "note", t: "JST: area and elective credit is nearly all with the status Needs Action: 23,351 students and 89,133 applied units, at 72 colleges. It is a different group from the course-credit row; 7,736 students appear in both rows, so the two rows do not add: 31,935 students hold JST credit, counted once." },
            { k: "note", t: "The Colleges figure on the two JST rows (72 and 32) counts colleges where students hold this credit, because the colleges that give credit for these exhibits are not on file yet." },
            { k: "note", t: "The top AP exhibits show thousands of students with applied units and none with transcribed units: the gap between applied and real transcript units." },
            { k: "note", t: "Discipline, credit recs and courses read Not on file yet because these exhibit titles do not yet match the titles in the dashboard's articulation list. A zero is shown as 0; it names no student." },
            { k: "caveat", t: CAV_FEED },
            { k: "caveat", t: "The JST course-credit row holds 16,320 students and 50,121 applied units here." },
          ]} />
        </Card>
      </Section>

      <Section id="t9">
        <Card num={9} title="Unified courses" source="Source: current dashboard articulations by unified course (a course identity shared across colleges); top 15 of 50 by adoption leverage." calc="Earned articulations grouped by unified course: C-ID (the statewide course numbering) where the course has one, otherwise a course identity COBI assigns. Colleges earned counts colleges that give credit for it. Adoption leverage counts peer colleges that teach the same course but do not yet give credit for it.">
          <DashTable cols={C9} rows={T9} />
          <Notes items={[
            { k: "note", t: "This table counts opportunities, not students, so its Students and Units columns read Not on file yet. Student credit names the college course only as free text (2,116 different values), so students cannot yet be matched to a unified course, a course identity shared across colleges; Table 8 has students by exhibit." },
            { k: "note", t: "The Water Treatment I row carries a Cisco Networking credit recommendation in the current data; it is shown as recorded." },
          ]} />
        </Card>
      </Section>

      <Section id="about">
        <div style={{ border: `1px solid rgba(0, 47, 109, 0.14)`, borderRadius: 12, padding: 16, background: WASH }}>
          <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 24, lineHeight: 1.2, color: NAVY }}>About these numbers</div>
          <div style={{ marginTop: 8, color: "#1B2533", fontSize: 12, lineHeight: 1.45, fontWeight: 600 }}>An applied unit counts only when a credit recommendation on an exhibit attached to a student record has been articulated, meaning matched to a local course and approved; credit recommendations not yet articulated, once called potential or eligible, are not counted.</div>
          <div style={{ marginTop: 6, color: "#3A3A36", fontSize: 12, lineHeight: 1.45 }}><span style={{ fontWeight: 600 }}>Not counted as applied, not yet acted on by colleges:</span> 1,353,965 units of Joint Services Transcript (JST, the record of a service member's military training) credit recommendations, in 566,589 recommendations for 33,351 students, each still at Needs Action, meaning the college has not yet articulated it, denied it, marked it not applicable or used it as an elective. This figure may count some duplicates: a check of a close variant of it found that the same recommendation text repeated under more than one exhibit accounts for up to about 81,000 of the units (6%), and we cannot yet tell how many are Marine Corps skill-level repeats (the Marine Corps lists a recommendation again at each higher skill level) rather than separate courses.</div>
          <div style={{ marginTop: 6, color: "#3A3A36", fontSize: 12, lineHeight: 1.45 }}>The Custom Report is MAP's student-level credit records, which COBI reads directly (the Dec 5 load, with a few rows re-read on Dec 6 and marked). The MAP dashboard is MAP's own feed, as of Dec 4 at 7:23 PM PT. Matches means the two agree. Reconciled means the difference is fully accounted for. Explained means we know why it does not add. Defect still to find means the numbers differ and, because MAP's rule is that the dashboard and the Custom Report must agree with no duplicates, one side is wrong and we have not yet found where. All figures are counts or sums with no student rows, and counts under 10 stay hidden.</div>
        </div>
        <div style={{ marginTop: 12 }}>
          <Card title="Custom Report against the MAP dashboard" source="Source: Custom Report aggregate reads and the MAP dashboard feed of Dec 4, 2026, 7:23 PM PT. Rows marked Dec 6 read are from a re-read one day after the Dec 5 load and may sit up to 1 student and 5 units above it." calc="Each row sets the same measure side by side. The difference is Custom Report minus MAP dashboard, with the percent of the dashboard value. A status of Defect still to find means the numbers differ and, because the two sources must agree, one side is wrong and we have not yet found which.">
            <DashTable cols={CCMP} rows={CMP} sortable={false} />
          </Card>
        </div>
        <div style={{ marginTop: 12 }}>
          <Card title="Duplicate check" source="Source: Custom Report aggregate reads of 812,579 student credit rows (152,017 with applied units), Dec 6, 2026. Counts only, no student rows." calc="A duplicate is the same student, college, exhibit, credit recommendation, course type and catalog year on more than one row, or the same exam under two versions of the same exhibit. Extra units keep the largest copy and count the rest. The second table sets the Custom Report before and after removing them against the dashboard.">
            <DashTable cols={CDUP} rows={DUP} sortable={false} />
            <div style={{ marginTop: 12 }}>
              <DashTable cols={CDUPCMP} rows={DUPCMP} sortable={false} />
            </div>
          </Card>
        </div>
        <div style={{ marginTop: 12 }}>
          <Card title="Every place the numbers may look inconsistent" source="Source: the tables on this page and the same aggregate reads." calc="One line for each place where numbers do not add across rows or tables, or could look inconsistent to a reader, with the status and what we found.">
            <DashTable cols={CDISC} rows={DISC} sortable={false} />
          </Card>
        </div>
      </Section>
    </Page>
  );
}
