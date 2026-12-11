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
