import { Page, Section, useState, useRef, useEffect, useGrokTheme } from "grok/canvas";
import type { ReactNode, CSSProperties } from "grok/canvas";

type Cell = string | number;
type Fmt = "t" | "n" | "r" | "nf";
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
const NF = "Not on file yet";
const CHIP = "No default credit set up";
const SERIF = "'Playfair Display', Georgia, serif";
const WASH = "radial-gradient(circle at 60% 55%, rgba(205, 226, 245, 0.45), rgba(205, 226, 245, 0) 32%), linear-gradient(90deg, #FFFFFF 0%, #FFFFFF 55%, #F5FAFF 76%, #EAF4FB 100%)";
const GRIP = "#6F86A6";
const MIN_COL = 48;

const T1: Cell[][] = [
["CPL students","61,695","+2,229 · +3.7%","+12,001 · +24.1%"],
["Military students","33,271","+2,147 · +6.9%","+6,582 · +24.7%"],
["Workforce and other students","28,540","+95 · +0.3%","+5,455 · +23.6%"],
["Apprentice students","967","+8 · +0.8%","+378 · +64.2%"],
["Applied units","295,093","+10,121 · +3.6%","+78,730 · +36.4%"],
["Transcribed units","88,942","+4,070 · +4.8%","+12,680 · +16.6%"],
];

const T2: Cell[][] = [
["San Diego City College",6787,15634,9245,"—"],
["San Diego Mesa College",5934,16290,9548,"—"],
["Chaffey College",3766,21094,2399,"—"],
["San Diego Miramar College",3654,13293,6295,"—"],
["Merced College",3352,10061,9856,"—"],
["City College of San Francisco",2912,14168,249,"—"],
["Los Angeles Pierce College",2685,37691,1190,"No default credit set up"],
["Moreno Valley College",2645,13920,13178,"—"],
["Cabrillo College",2079,9871,7120,"—"],
["Coastline Community College",1088,3708,0,"No default credit set up"],
["Southwestern College",1018,3420,0,"—"],
["De Anza College",1010,5080,58,"—"],
["Santiago Canyon College",949,17818,3395,"—"],
["Riverside City College",946,4582,4582,"—"],
["Norco College",930,8192,3992,"—"],
["Grossmont College",895,0,0,"No default credit set up"],
["Long Beach City College",895,6180,0,"—"],
["West Los Angeles College",813,9185,7810,"—"],
["Fresno City College",808,3022,0,"—"],
["Mt. San Antonio College",734,2932,0,"—"],
["Bakersfield College",670,9141,1358,"—"],
["Santa Ana College",648,2522,370,"—"],
["Cypress College",642,2324,131,"—"],
["Fullerton College",568,1111,7,"—"],
["Mt. San Jacinto College",546,2103,0,"—"],
["East Los Angeles College",542,1593,84,"—"],
["College of the Canyons",541,1634,0,"—"],
["College of the Desert",492,2870,906,"—"],
["San Joaquin Delta College",486,1452,0,"—"],
["Los Angeles Trade Technical College",481,1404,0,"—"],
["El Camino College",462,4149,9,"—"],
["Modesto Junior College",452,2735,1724,"—"],
["Santa Rosa Junior College",450,1800,0,"—"],
["Saddleback College",434,2532,0,"—"],
["San Bernardino Valley College",383,2727,748,"—"],
["Los Angeles Valley College",366,1820,945,"—"],
["Victor Valley College",350,1044,0,"—"],
["Lemoore College",330,1101,192,"—"],
["Sierra College",330,1650,0,"—"],
["Napa Valley College",304,1230,1170,"—"],
["Irvine Valley College",298,2026,1390,"—"],
["Cuesta College",290,128,58,"No default credit set up"],
["Antelope Valley College",285,1151,0,"—"],
["Los Medanos College",285,99,9,"No default credit set up"],
["Los Angeles City College",260,0,0,"No default credit set up"],
["Moorpark College",242,14,4,"No default credit set up"],
["Glendale Community College",233,1456,0,"—"],
["Citrus College",220,856,0,"—"],
["Los Angeles Harbor College",209,615,0,"—"],
["Ventura College",207,1056,0,"—"],
["Clovis Community College",201,1201,0,"—"],
["Cerro Coso Community College",196,1120,106,"—"],
["Shasta College",196,1179,0,"—"],
["Diablo Valley College",186,567,0,"—"],
["College of San Mateo",182,546,0,"—"],
["Los Angeles Mission College",182,955,0,"—"],
["Golden West College",177,980,0,"—"],
["Mission College",177,1581,12,"—"],
["Cerritos College",176,637,0,"—"],
["College of the Sequoias",174,870,0,"—"],
["Oxnard College",169,672,0,"—"],
["Barstow Community College",155,2093,0,"—"],
["Chabot College",155,15,0,"No default credit set up"],
["Cuyamaca College",153,0,0,"No default credit set up"],
["Pasadena City College",147,298,0,"—"],
["Allan Hancock College",145,580,0,"—"],
["Evergreen Valley College",145,964,0,"—"],
["Lassen College",140,420,0,"—"],
["Reedley College",140,568,0,"No default credit set up"],
["Ohlone College",138,0,0,"No default credit set up"],
["Las Positas College",137,807,0,"—"],
["Monterey Peninsula College",136,4,0,"No default credit set up"],
["Solano Community College",136,948,12,"—"],
["Rio Hondo College",134,786,0,"—"],
["San Jose City College",131,660,0,"—"],
["Sacramento City College",128,0,0,"No default credit set up"],
["Butte College",123,0,0,"No default credit set up"],
["Hartnell College",111,332,0,"—"],
["Skyline College",105,315,0,"—"],
["College of the Redwoods",93,267,0,"—"],
["Santa Barbara City College",89,0,0,"No default credit set up"],
["Porterville College",87,435,0,"—"],
["Copper Mountain College",85,303,0,"—"],
["Laney College",84,492,0,"—"],
["Coalinga College",79,438,320,"—"],
["Foothill College",76,304,0,"—"],
["West Valley College",75,444,0,"—"],
["Merritt College",67,586,6,"—"],
["Gavilan College",61,0,0,"No default credit set up"],
["American River College",57,171,0,"—"],
["Yuba College",55,0,0,"No default credit set up"],
["Madera College",53,216,4,"—"],
["Berkeley City College",52,312,0,"—"],
["Columbia College",41,312,0,"No default credit set up"],
["Compton College",35,173,0,"—"],
["Cañada College",30,90,0,"—"],
["College of Alameda",30,180,0,"—"],
["Palo Verde College",29,449,422,"—"],
["Crafton Hills College",26,182,0,"—"],
["College of the Siskiyous",19,0,0,"No default credit set up"],
["Contra Costa College",18,5,0,"No default credit set up"],
["Orange Coast College",14,0,0,"No default credit set up"],
["Feather River College",12,0,0,"No default credit set up"],
["Taft College",12,0,0,"No default credit set up"],
["Woodland Community College",10,22,0,"—"],
["Mendocino College","<10","—","—","—"],
["Santa Monica College","<10","—","—","—"],
["MiraCosta College","<10","—","—","—"],
["Imperial Valley College","<10","—","—","—"],
["College of Marin","<10","—","—","No default credit set up"],
["Los Angeles Southwest College","<10","—","—","—"],
["California State University Los Angeles",0,0,0,"—"],
["Cosumnes River College",0,0,0,"—"],
["Folsom Lake College",0,0,0,"—"],
["Lake Tahoe Community College",0,0,0,"—"],
["Palomar College",0,0,0,"—"],
];
const T2T: Cell[] = ["All colleges, students counted once",61695,295093,88942,"—"];

const T4: Cell[][] = [
["Military",32979,150514,4.56,16218],
["Credit by Exam",17253,38930,2.26,36972],
["Standardized Assessment",7972,66362,8.32,13793],
["Industry Certification",1665,19005,11.41,15863],
["Portfolio Review",603,14479,24.01,1548],
["Other",104,45,0.43,10],
["More than one type",429,5703,13.29,4533],
["Not recorded",690,54,0.08,3],
];
const T4T: Cell[] = ["All students, counted once",61695,295093,4.78,88942];
const T5: Cell[][] = [
["Military training",32953,150411,4.56,16191],
["High school coursework",14071,31484,2.24,30020],
["Self-study, exam preparation, other",9301,54825,5.89,16573],
["Noncredit, community education and contract education",1221,4131,3.38,4054],
["Industry training",988,11871,12.02,10143],
["Apprenticeships and work-based learning",865,18657,21.57,4888],
["State and federal government training",157,1000,6.37,1000],
["Other",112,116,1.04,109],
["Proprietary or non-accredited learning",13,58,4.46,48],
["More than one mode",1553,22265,14.34,5822],
["Not recorded",461,274,0.59,92],
];

const C1: Col[] = [
  { h: "Measure", i: 0, f: "t" }, { h: "Today", i: 1, f: "t" },
  { h: "Last 30 days", i: 2, f: "t", tone: true }, { h: "Since Aug 8", i: 3, f: "t", tone: true },
];
const C2: Col[] = [
  { h: "College", i: 0, f: "t" }, { h: "Students", i: 1, f: "n" }, { h: "Applied units", i: 2, f: "n" }, { h: "Transcribed units", i: 3, f: "n" },
  { h: "Default credit", i: 4, f: "t" }, { h: "Change since Aug 8", i: -1, f: "nf" }, { h: "Last activity", i: -1, f: "nf" },
];
const typeCols = (first: string): Col[] => [
  { h: first, i: 0, f: "t" }, { h: "Students", i: 1, f: "n" }, { h: "Applied units", i: 2, f: "n" },
  { h: "Applied per student", i: 3, f: "r" }, { h: "Transcribed units", i: 4, f: "n" },
];
const C4: Col[] = typeCols("CPL type");
const C5: Col[] = typeCols("Mode of learning");

const PRIV = "<10 means fewer than 10 students, hidden for privacy; a dash beside it hides the units, which could let a reader work the small number out. Zero is shown as 0.";

function fmt(v: Cell | undefined, f: Fmt): string {
  if (f === "nf") return NF;
  if (v === undefined) return "—";
  if (typeof v === "string") return v;
  if (f === "r") return v.toFixed(2);
  return v.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function rank(v: Cell | undefined): [number, number | string] {
  if (typeof v === "number") return [0, v];
  if (v === "<10") return [1, 0];
  if (typeof v === "string" && v !== "—" && v !== NF) return [0, v];
  return [2, 0];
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

function DashTable({ cols, rows, total, sortable = true, maxHeight, limit }: { cols: Col[]; rows: Cell[][]; total?: Cell[]; sortable?: boolean; maxHeight?: number; limit?: number }) {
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
  const ordered = sort === null ? rows : [...rows].sort((a: Cell[], b: Cell[]) => {
    const ra = rank(a[sort.i]);
    const rb = rank(b[sort.i]);
    if (ra[0] !== rb[0]) return ra[0] - rb[0];
    const va = ra[1];
    const vb = rb[1];
    if (typeof va === "number" && typeof vb === "number") return (va - vb) * sort.dir;
    return String(va).localeCompare(String(vb)) * sort.dir;
  });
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
    const quiet = shown === NF;
    const base: CSSProperties = { padding: cellPad, borderBottom: `1px solid ${theme.border.subtle}`, textAlign: c.left ? "left" : "center", whiteSpace: c.left ? "normal" : "nowrap", minWidth: c.left && !fixed ? 150 : undefined, color: ink ?? (quiet ? theme.text.secondary : theme.text.primary), fontWeight: isTotal ? theme.weight.semibold : theme.weight.regular, overflow: fixed ? "hidden" : undefined, textOverflow: fixed && !c.left ? "ellipsis" : undefined };
    const bg = isTotal ? theme.bg.subtle : theme.bg.base;
    const style = k === 0 ? { ...base, ...firstCell(bg, 3) } : { ...base, background: bg };
    return (
      <td key={k} style={style}>
        {shown === CHIP ? <span style={{ display: "inline-block", border: `1px solid ${theme.border.default}`, borderRadius: 999, padding: "1px 8px", fontSize: 12, lineHeight: 1.4, color: theme.text.primary }}>{shown}</span> : shown}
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
              const canSort = sortable && c.i >= 0;
              const style: CSSProperties = { background: HEAD_BG, color: HEAD_INK, fontWeight: theme.weight.semibold, padding: cellPad, paddingRight: fixed ? 16 : undefined, textAlign: k === 0 ? "left" : "center", verticalAlign: "bottom", borderBottom: `1px solid ${theme.border.default}`, minWidth: k === 0 && !fixed ? 150 : undefined, whiteSpace: k === 0 ? "normal" : "nowrap", position: "relative", ...(k === 0 ? edge(HEAD_BG, 5) : {}) };
              return (
                <th key={k} style={style} aria-sort={sort && sort.i === c.i ? (sort.dir > 0 ? "ascending" : "descending") : undefined}>
                  <div style={{ overflow: fixed ? "hidden" : undefined, textOverflow: fixed ? "ellipsis" : undefined }}>
                    {canSort ? (
                      <button type="button" aria-label={`Sort by ${c.h}`} onClick={() => onSort(c.i)} style={{ background: "none", border: "none", padding: 0, margin: 0, font: "inherit", fontWeight: theme.weight.semibold, color: COBALT, cursor: "pointer", textAlign: "inherit", textDecoration: "none", whiteSpace: "inherit" }}>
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

interface TileRow { l: string; v: string; d: string; dir: number }
interface TileData { label: string; head: string; sub: string; delta: string; dir: number; rows: TileRow[] }

const TILES: TileData[] = [
  { label: "CPL students", head: "61,695", sub: "49,694 on Aug 8", delta: "+12,001 · +24.1%", dir: 1, rows: [
    { l: "Military", v: "33,271", d: "+24.7% since Aug 8", dir: 1 },
    { l: "Workforce and other", v: "28,540", d: "+23.6% since Aug 8", dir: 1 },
    { l: "Apprentice", v: "967", d: "+64.2% since Aug 8", dir: 1 },
  ] },
  { label: "Applied units", head: "295,093", sub: "216,363 on Aug 8", delta: "+78,730 · +36.4%", dir: 1, rows: [
    { l: "Military", v: "151,950", d: "—", dir: 0 },
    { l: "Workforce and other", v: "153,002", d: "—", dir: 0 },
    { l: "Apprentice", v: "11,869", d: "—", dir: 0 },
    { l: "Per student", v: "4.78", d: "from 4.35 · +9.9% since Aug 8", dir: 1 },
  ] },
  { label: "Transcribed units", head: "88,942", sub: "76,262 on Aug 8", delta: "+12,680 · +16.6%", dir: 1, rows: [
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

export default function App() {
  const theme = useGrokTheme();
  const [dim, setDim] = useState("CPL type");
  const [all, setAll] = useState(false);
  const link = theme.kind === "light" ? COBALT : theme.text.accent;
  return (
    <Page title="COBI dashboard tables: students and units" summary="Review copy. Every figure is MAP's own dashboard feed or the two MAP credit reports, as of Dec 7, 2026; columns with no source yet say so." width="full">
      <Section id="top">
        <Band title="CPL students and units" lede="Window: August 8, 2026 (after a duplicate cleanup of batch-uploaded students) to today, December 7, 2026. Not a year-over-year comparison." />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12, marginTop: 12 }}>
          {TILES.map((t: TileData) => <Tile key={t.label} t={t} />)}
        </div>
        <Notes items={[
          { k: "note", t: "Source: MAP's own dashboard feed, the same figures as the dashboard's headline cards. Applied units are credit units applied to a student's CPL plan (credit for prior learning); transcribed units are units posted to the student's transcript." },
          { k: "note", t: "Population groups overlap, so their units add to more than the total. A dash means no earlier value is stored, so no change can be shown." },
        ]} />
        <div style={{ marginTop: 16 }}>
          <Card title="Change since Aug 8" source="Source: the dashboard's daily snapshots of MAP's feed, Aug 8 to Dec 7, 2026." calc="Last 30 days compares today with the value 30 days ago. Since Aug 8 compares today with Aug 8, 2026, the first snapshot after the duplicate-record cleanup. Each change shows the number and the percent; green is an increase and red a decrease.">
            <DashTable cols={C1} rows={T1} sortable={false} />
            <Notes items={[
              { k: "note", t: "Each change shows the number first and the percent after it. The dashboard's headline cards show the same two changes." },
            ]} />
          </Card>
        </div>
      </Section>

      <Section id="colleges">
        <Card title="CPL students by college" source="Source: MAP dashboard feed (students) and View_CreditDistributionByCollege_APIDataset (units), Dec 7, 2026. 116 colleges, in order of students." calc="One row per college. Students are MAP's own count for the college. Applied and transcribed units are the college's totals from the credit distribution report, rounded to whole units. The chip No default credit set up marks a college whose default military credit has not been set up in MAP. The top 10 colleges by students show first; Show all lists the other 106, and any blue header sorts the whole list." action={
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
            { k: "caveat", t: "Change since Aug 8 and Last activity by college are not on file yet, because the two MAP reports behind this table do not carry them. Both stay marked until a source is agreed." },
          ]} />
        </Card>
      </Section>

      <Section id="dims">
        <Card title="Students and units by type and mode" source="Source: View_StudentAggregatedValues_APIDataset, one row per student, Dec 7, 2026, for the 116 colleges above; units are View_CreditDistributionByCollege_APIDataset totals." calc="Each student is counted once, in one row. A student whose record lists more than one type or mode is counted in More than one type or More than one mode, and a student with none is counted in Not recorded, so the rows add up to the total. Applied per student divides applied units by the row's students.">
          <Tabs options={["CPL type", "Mode of learning"]} value={dim} onChange={setDim} />
          <DashTable cols={dim === "CPL type" ? C4 : C5} rows={dim === "CPL type" ? T4 : T5} total={dim === "CPL type" ? T4T : T4T} />
          <Notes items={[
            { k: "note", t: "Rows add to the 61,695 students; units are rounded to whole units, so the unit columns can differ from the total by 1 or 2." },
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
    </Page>
  );
}
