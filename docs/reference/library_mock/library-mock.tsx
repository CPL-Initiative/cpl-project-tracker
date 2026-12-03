import { Page, Section, Text, Table, Grid, Image, useState, useRef, type CSSProperties, type ChangeEvent, type PointerEvent, type SyntheticEvent, type KeyboardEvent } from "grok/canvas";

type View = "List" | "Cards" | "Knowledge Base" | "COBI Memory";
type Version = { label: string; date: string; size: string; status: string; current: boolean };
type Visibility = "Team only" | "Public";
type Piece = { id: string; group: string; title: string; kind: string; madeFor: string; stands: string; status: string; updated: string; visibility: Visibility; fileName?: string };
type SortState = { key: string; dir: "asc" | "desc" };
type Col = { key: string; label: string; width: number };
type Details = { title: string; summary: string; audience: string; owner: string; note: string };
type ColDrag = { kind: "list" | "ver"; index: number; startX: number; startW: number };
type BarMode = "view" | "replace" | "details" | "publish";
type JobKind = "redraft" | "publish";
type Job = { kind: JobKind; pieceId: string; percent: number; step: string; done: boolean };

function jobStep(kind: JobKind, percent: number): string {
  if (kind === "redraft") {
    if (percent < 20) return "Sent";
    if (percent < 90) return "Redrafting";
    return "New version ready";
  }
  if (percent < 25) return "Checking";
  if (percent < 90) return "Publishing";
  return "Live on the public Library";
}

const C = {
  paper: "#F4F2ED",
  ink: "#1C1C1A",
  body: "#3A3A36",
  muted: "#5C5C55",
  white: "#FFFFFF",
  subtle: "#F7F5F1",
  border: "rgba(28,28,26,.14)",
  borderStrong: "rgba(28,28,26,.30)",
  cobalt: "#0047AB",
  cobaltHover: "#003B8E",
  hunter: "#2C601A",
  crimson: "#920000",
  mustard: "#E3B341",
  seal: "#002F6D",
  railHover: "rgba(28,28,26,.06)",
  railActive: "rgba(0,71,171,0.10)",
  brandBg: "rgba(227,179,65,0.10)",
  glass: "rgba(255,255,255,.90)",
};
const sans = "'Source Sans 3', Arial, sans-serif";
const serif = "'Playfair Display', Georgia, serif";
const FS = 13;
const TITLE_FS = 32;
const COL_MIN = 72;
const EMPTY_DETAILS: Details = { title: "", summary: "", audience: "", owner: "", note: "" };
const VIEWS: View[] = ["List", "Cards", "Knowledge Base", "COBI Memory"];

const INITIAL_VERSIONS: Version[] = [
  { label: "Scenario 2, music cut V13", date: "2026-09-30", size: "1:41", status: "Approved", current: false },
  { label: "Scenario 2, narrated Draft 7", date: "2026-09-30", size: "2:44", status: "Approved", current: false },
  { label: "Scenario 1, music cut", date: "—", size: "—", status: "Kept for the record", current: false },
  { label: "Scenario 1, narrated cut", date: "—", size: "—", status: "Kept for the record", current: false },
];

const PIECES: Piece[] = [
  { id: "pathways", group: "Not in a project", title: "CPL Pathways with Program Maps, CVC and Transfer", kind: "Visual", madeFor: "—", stands: "—", status: "Draft", updated: "2026-12-01", visibility: "Team only" },
  { id: "adult-ed", group: "Not in a project", title: "Adult Education CPL Starting Points", kind: "Visual", madeFor: "Agency: CA Department of Education", stands: "—", status: "Approved", updated: "2026-11-29", visibility: "Team only" },
  { id: "cable", group: "Not in a project", title: "Cable Splicer CPL Opportunities", kind: "Visual", madeFor: "Agency: San Joaquin Adult School", stands: "—", status: "Draft", updated: "2026-11-19", visibility: "Team only" },
  { id: "collections", group: "Not in a project", title: "College Collections Plan", kind: "Visual", madeFor: "—", stands: "—", status: "Draft", updated: "2026-11-15", visibility: "Team only" },
  { id: "qualify-1", group: "Not in a project", title: "How to confirm and qualify for CPL funding", kind: "Visual", madeFor: "—", stands: "Requested", status: "Draft", updated: "2026-11-13", visibility: "Team only" },
  { id: "jst", group: "Not in a project", title: "JST How To Obtain and Upload to MAP", kind: "Visual", madeFor: "Chancellor's Office: Chancellor's Office", stands: "—", status: "Draft", updated: "2026-11-12", visibility: "Team only" },
  { id: "cpl-funding-in-motion", group: "CPL Funding", title: "CPL Funding in Motion", kind: "Video", madeFor: "Colleges", stands: "—", status: "Approved", updated: "2026-09-30", visibility: "Team only" },
  { id: "coordinator", group: "CPL Funding", title: "Adding CPL Coordinator & Noncredit Lead to MAP", kind: "Visual", madeFor: "Chancellor's Office: Colleges", stands: "Draft to review", status: "Draft", updated: "2026-11-12", visibility: "Team only" },
  { id: "follow-up", group: "CPL Funding", title: "Funding Follow-up Dashboard Guide", kind: "Visual", madeFor: "—", stands: "—", status: "Draft", updated: "2026-11-12", visibility: "Team only" },
  { id: "dsp", group: "Not in a project", title: "DSP Credit Starting Points", kind: "Visual", madeFor: "Agency: DDS, Aging and LWDA", stands: "—", status: "Draft", updated: "2026-11-12", visibility: "Team only" },
  { id: "ell-health", group: "Not in a project", title: "ELL Healthcare Pathways CPL Starting Points", kind: "Visual", madeFor: "Agency: International Rescue Committee", stands: "—", status: "Draft", updated: "2026-11-09", visibility: "Team only" },
  { id: "getting-started", group: "Not in a project", title: "CPL Coordinator Getting Started Guide", kind: "Document", madeFor: "CPL coordinators", stands: "—", status: "Draft", updated: "2026-11-08", visibility: "Team only" },
  { id: "noncredit", group: "Not in a project", title: "Noncredit to Credit: How Noncredit Learning Can Result in Credit", kind: "Visual", madeFor: "—", stands: "—", status: "Approved", updated: "2026-11-06", visibility: "Team only" },
  { id: "ell-iet-start", group: "ELL IET CPL", title: "ELL IET CPL Starting Points", kind: "Visual", madeFor: "Agency: EDD ELL IET Fund grantees", stands: "—", status: "Approved", updated: "2026-11-06", visibility: "Team only" },
  { id: "ell-iet-ideas", group: "ELL IET CPL", title: "ELL IET CPL Ideas", kind: "Document", madeFor: "Agency: EDD ELL IET Fund grantees", stands: "—", status: "Draft", updated: "2026-10-29", visibility: "Team only" },
];

const INITIAL_LIST_COLS: Col[] = [
  { key: "title", label: "Title", width: 240 },
  { key: "project", label: "Grouped with", width: 140 },
  { key: "kind", label: "Kind", width: 90 },
  { key: "madeFor", label: "Made for", width: 180 },
  { key: "status", label: "Status", width: 110 },
  { key: "updated", label: "Updated", width: 110 },
];

const INITIAL_VER_COLS: Col[] = [
  { key: "label", label: "Version", width: 220 },
  { key: "date", label: "Date", width: 120 },
  { key: "size", label: "Size", width: 110 },
  { key: "status", label: "Status", width: 160 },
];

const MEMORY_COLS: Col[] = [
  { key: "entry", label: "Entry", width: 280 },
  { key: "kind", label: "Kind", width: 140 },
  { key: "status", label: "Status", width: 140 },
];

function cmp(a: string, b: string, dir: "asc" | "desc"): number {
  const x = a.toLowerCase();
  const y = b.toLowerCase();
  const n = x < y ? -1 : x > y ? 1 : 0;
  return dir === "asc" ? n : -n;
}

function hasContact(d: Details): boolean {
  const s = [d.title, d.summary, d.audience, d.owner, d.note].join(" ");
  if (/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i.test(s)) return true;
  if (/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/.test(s)) return true;
  return false;
}

function filesFrom(e: SyntheticEvent<HTMLElement>): File[] {
  const dt = (e.nativeEvent as unknown as { dataTransfer?: DataTransfer }).dataTransfer;
  if (!dt || !dt.files) return [];
  const out: File[] = [];
  for (let i = 0; i < dt.files.length; i++) out.push(dt.files[i]);
  return out;
}


function prettyFileTitle(name: string): string {
  const base = name.replace(/^.*\//, "").replace(/\.[^.]+$/, "");
  const cleaned = base.replace(/[_-]+/g, " ").replace(/\s+/g, " ").trim();
  if (!cleaned) return name;
  return cleaned.split(" ").map((w) => (w ? w[0].toUpperCase() + w.slice(1) : w)).join(" ");
}

function guessDetails(p: Piece): Details {
  const raw = ((p.fileName || "") + " " + p.title + " " + p.id).toLowerCase();
  const isFunding = raw.indexOf("funding_in_motion_n2") >= 0 || raw.indexOf("funding-in-motion") >= 0 || p.id === "cpl-funding-in-motion";
  if (isFunding) {
    const fromN2 = raw.indexOf("funding_in_motion_n2") >= 0;
    return {
      title: "CPL Funding in Motion",
      summary: "A short film that explains 2026–2028 CPL implementation funding for colleges, with Scenario 2 and a narrated cut.",
      audience: "Colleges",
      owner: "Sam, initiative lead",
      note: fromN2
        ? "Suggested from funding_in_motion_n2.html, the new public cut."
        : "Suggested from the Funding in Motion record, for the funding_in_motion_n2.html cut.",
    };
  }
  const title = p.fileName ? prettyFileTitle(p.fileName) : p.title;
  let audience = p.madeFor !== "—" && p.madeFor ? p.madeFor : "CPL team";
  if (raw.indexOf("college") >= 0) audience = "Colleges";
  else if (raw.indexOf("coordinator") >= 0) audience = "CPL coordinators";
  return {
    title,
    summary: "A document called " + title + ", drawn from the file name and ready to add to the Library.",
    audience,
    owner: "Team, Library",
    note: p.fileName ? "Suggested from the file " + p.fileName + "." : "Suggested from the Library record.",
  };
}

function projectOf(p: Piece): string {
  return p.group === "Not in a project" ? "None" : p.group;
}

function LibraryMock() {
  const [view, setView] = useState<View>("List");
  const [query, setQuery] = useState<string>("");
  const [filter, setFilter] = useState<string>("All pieces");
  const [pieces, setPieces] = useState<Piece[]>(PIECES);
  const [openId, setOpenId] = useState<string>("");
  const [barMode, setBarMode] = useState<BarMode>("view");
  const [reviseOpen, setReviseOpen] = useState<boolean>(false);
  const [createOpen, setCreateOpen] = useState<boolean>(false);
  const [versions, setVersions] = useState<Version[]>(INITIAL_VERSIONS);
  const [navNote, setNavNote] = useState<string>("");
  const [barH, setBarH] = useState<number>(0);
  const [listCols, setListCols] = useState<Col[]>(INITIAL_LIST_COLS);
  const [verCols, setVerCols] = useState<Col[]>(INITIAL_VER_COLS);
  const [listSort, setListSort] = useState<SortState | null>(null);
  const [verSort, setVerSort] = useState<SortState | null>(null);
  const [memSort, setMemSort] = useState<SortState | null>(null);
  const [memCols, setMemCols] = useState<Col[]>(MEMORY_COLS);
  const [pieceDetails, setPieceDetails] = useState<Record<string, Details>>({});
  const [safeCheck, setSafeCheck] = useState<boolean>(false);
  const [dragOver, setDragOver] = useState<boolean>(false);
  const [fullOpen, setFullOpen] = useState<boolean>(false);
  const [copiedAt, setCopiedAt] = useState<number>(0);
  const [job, setJob] = useState<Job | null>(null);

  const bodyRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const copyTimer = useRef<number>(0);
  const jobTimer = useRef<number>(0);
  const jobGen = useRef<number>(0);
  const colDrag = useRef<ColDrag | null>(null);
  const barDrag = useRef<{ startY: number; startH: number } | null>(null);

  const openPiece = pieces.find((p) => p.id === openId);

  const shown = pieces.filter((p) => {
    const q = query.trim().toLowerCase();
    const byQuery = q === "" || p.title.toLowerCase().indexOf(q) >= 0;
    const byFilter =
      filter === "All pieces" ? true :
      filter === "In the Public Library" || filter === "Public" ? p.visibility === "Public" :
      filter === "Team only" ? p.visibility === "Team only" :
      p.status === filter;
    return byQuery && byFilter;
  });

  const stay = () => setNavNote("This mock stays on the Library.");

  const defaultBarH = (): number => {
    const el = bodyRef.current;
    return el ? Math.max(200, Math.round(el.clientHeight * 0.5)) : 320;
  };

  const ensureBarH = () => {
    setBarH((h) => (h === 0 ? defaultBarH() : h));
  };

  const detailsOf = (p: Piece): Details => {
    const d = pieceDetails[p.id];
    if (d) return d;
    return {
      title: p.title,
      summary: "",
      audience: p.madeFor === "—" ? "" : p.madeFor,
      owner: "",
      note: "",
    };
  };

  const setPieceField = (id: string, field: keyof Details, value: string) => {
    const current = pieces.find((p) => p.id === id);
    const prev = current ? detailsOf(current) : EMPTY_DETAILS;
    setPieceDetails({ ...pieceDetails, [id]: { ...prev, [field]: value } });
  };

  const openInBar = (id: string, mode: BarMode) => {
    const target = mode === "replace" && id !== "cpl-funding-in-motion" ? "cpl-funding-in-motion" : id;
    if (mode === "publish") {
      const p = pieces.find((x) => x.id === target);
      if (p && !pieceDetails[p.id]) {
        setPieceDetails({ ...pieceDetails, [p.id]: guessDetails(p) });
      }
    }
    setOpenId(target);
    setBarMode(mode);
    setReviseOpen(false);
    setSafeCheck(false);
    setFullOpen(false);
    setCopiedAt(0);
    clearJob();
    setNavNote("");
    ensureBarH();
  };

  const closeBar = () => {
    const gone = openId;
    setOpenId("");
    setBarMode("view");
    setReviseOpen(false);
    setSafeCheck(false);
    setFullOpen(false);
    setCopiedAt(0);
    clearJob();
    if (gone.indexOf("new-") === 0) {
      setPieces(pieces.filter((p) => p.id !== gone));
    }
  };

  const openFullPage = () => {
    setFullOpen(true);
    setCopiedAt(0);
  };

  const closeFullPage = () => {
    setFullOpen(false);
    setCopiedAt(0);
  };

  const piecePageUrl = (p: Piece) => "https://cpl-initiative.github.io/cpl-project-tracker/#library/" + encodeURIComponent(p.id);

  const copyLink = (p: Piece) => {
    const url = piecePageUrl(p);
    const done = () => {
      window.clearTimeout(copyTimer.current);
      setCopiedAt(Date.now());
      copyTimer.current = window.setTimeout(() => setCopiedAt(0), 2000);
    };
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(done, done);
      } else {
        done();
      }
    } catch (e) {
      done();
    }
  };

  const startFromFile = (file: File) => {
    const id = "new-" + String(Date.now());
    const next: Piece = {
      id,
      group: "Not in a project",
      title: file.name,
      kind: "File",
      madeFor: "—",
      stands: "—",
      status: "Draft",
      updated: "—",
      visibility: "Team only",
      fileName: file.name,
    };
    setPieces(pieces.concat([next]));
    setPieceDetails({
      ...pieceDetails,
      [id]: guessDetails(next),
    });
    setOpenId(id);
    setBarMode("publish");
    setReviseOpen(false);
    setSafeCheck(false);
    setFullOpen(false);
    setCopiedAt(0);
    clearJob();
    setNavNote("");
    ensureBarH();
  };

  const confirmReplace = () => {
    const next: Version[] = [
      { label: "funding_in_motion_n2.html", date: "—", size: "—", status: "Current", current: true },
    ];
    versions.forEach((v) => next.push({ ...v, current: false, status: v.current ? "Earlier version" : v.status }));
    setVersions(next);
    setBarMode("view");
  };

  const confirmPublish = (p: Piece) => {
    const d = detailsOf(p);
    if (!d.title.trim() || !safeCheck || hasContact(d)) return;
    startJob("publish", p);
  };

  const clearJob = () => {
    jobGen.current += 1;
    window.clearInterval(jobTimer.current);
    setJob(null);
  };

  const applyPublish = (id: string, title: string) => {
    setPieces((prev) => prev.map((x) => (x.id === id ? { ...x, title, visibility: "Public" as Visibility } : x)));
    setSafeCheck(false);
  };

  const applyRedraft = (id: string) => {
    if (id !== "cpl-funding-in-motion") return;
    setVersions((prev) => {
      const next: Version[] = [{ label: "Redraft from a session", date: "2026-12-02", size: "—", status: "Current", current: true }];
      prev.forEach((v) => next.push({ ...v, current: false, status: v.current ? "Earlier version" : v.status }));
      return next;
    });
  };

  const startJob = (kind: JobKind, p: Piece) => {
    if (job && !job.done && job.pieceId === p.id) return;
    const d = detailsOf(p);
    if (kind === "publish" && (!d.title.trim() || !safeCheck || hasContact(d))) return;
    window.clearInterval(jobTimer.current);
    const gen = jobGen.current + 1;
    jobGen.current = gen;
    const duration = 5000 + Math.floor(Math.random() * 3000);
    const started = Date.now();
    const title = d.title.trim() || p.title;
    setBarMode("view");
    setReviseOpen(false);
    setJob({ kind, pieceId: p.id, percent: 0, step: jobStep(kind, 0), done: false });
    ensureBarH();
    jobTimer.current = window.setInterval(() => {
      if (jobGen.current !== gen) return;
      const raw = Math.min(100, Math.round(((Date.now() - started) / duration) * 100));
      const done = raw >= 100;
      if (done) {
        window.clearInterval(jobTimer.current);
        if (kind === "publish") applyPublish(p.id, title);
        if (kind === "redraft") applyRedraft(p.id);
      }
      setJob({ kind, pieceId: p.id, percent: raw, step: jobStep(kind, raw), done });
    }, 80);
  };

  const unpublish = (p: Piece) => {
    setPieces(pieces.map((x) => (x.id === p.id ? { ...x, visibility: "Team only" as Visibility } : x)));
  };

  const pieceVal = (p: Piece, key: string): string => {
    if (key === "title") return p.title;
    if (key === "project") return projectOf(p);
    if (key === "kind") return p.kind;
    if (key === "madeFor") return p.madeFor;
    if (key === "status") return p.status;
    if (key === "updated") return p.updated;
    return "";
  };

  const verVal = (v: Version, key: string): string => {
    if (key === "label") return v.label;
    if (key === "date") return v.date;
    if (key === "size") return v.size;
    if (key === "status") return v.current ? "Current" : v.status;
    return "";
  };

  const sortPieces = (list: Piece[]): Piece[] => {
    if (!listSort) return list;
    return list.slice().sort((a, b) => cmp(pieceVal(a, listSort.key), pieceVal(b, listSort.key), listSort.dir));
  };

  const sortVersions = (list: Version[]): Version[] => {
    if (!verSort) return list;
    return list.slice().sort((a, b) => cmp(verVal(a, verSort.key), verVal(b, verSort.key), verSort.dir));
  };

  const toggleSort = (key: string, current: SortState | null, set: (s: SortState | null) => void) => {
    if (!current || current.key !== key) set({ key, dir: "asc" });
    else set({ key, dir: current.dir === "asc" ? "desc" : "asc" });
  };

  const onColDown = (e: PointerEvent<HTMLElement>, kind: "list" | "ver" | "mem", index: number) => {
    e.preventDefault();
    e.stopPropagation();
    const cols = kind === "list" ? listCols : kind === "ver" ? verCols : memCols;
    colDrag.current = { kind: kind === "mem" ? "list" : kind, index, startX: e.clientX, startW: cols[index].width };
    (colDrag.current as ColDrag & { mem?: boolean }).mem = kind === "mem";
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onColMove = (e: PointerEvent<HTMLElement>) => {
    const d = colDrag.current as (ColDrag & { mem?: boolean }) | null;
    if (!d) return;
    const nextW = Math.max(COL_MIN, d.startW + (e.clientX - d.startX));
    const patch = (cols: Col[]) => cols.map((c, i) => (i === d.index ? { ...c, width: nextW } : c));
    if (d.mem) setMemCols(patch);
    else if (d.kind === "list") setListCols(patch);
    else setVerCols(patch);
  };

  const onColUp = () => {
    colDrag.current = null;
  };

  const onBarDown = (e: PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    barDrag.current = { startY: e.clientY, startH: barH === 0 ? defaultBarH() : barH };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onBarMove = (e: PointerEvent<HTMLDivElement>) => {
    const d = barDrag.current;
    if (!d) return;
    const el = bodyRef.current;
    const max = el ? Math.round(el.clientHeight * 0.92) : 700;
    setBarH(Math.max(160, Math.min(max, d.startH + (d.startY - e.clientY))));
  };

  const onBarUp = () => {
    barDrag.current = null;
  };

  const linkStyle: CSSProperties = {
    display: "inline",
    background: "none",
    border: "none",
    padding: 0,
    margin: 0,
    color: C.cobalt,
    fontFamily: sans,
    fontWeight: 400,
    fontSize: FS,
    lineHeight: 1.5,
    textDecoration: "underline",
    cursor: "pointer",
    textAlign: "inherit",
  };

  const publishBtn: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "8px 20px",
    borderRadius: 6,
    border: "1px solid " + C.cobalt,
    background: C.cobalt,
    color: C.white,
    fontFamily: sans,
    fontWeight: 700,
    fontSize: FS,
    cursor: "pointer",
    lineHeight: 1.3,
  };

  const inputStyle: CSSProperties = {
    fontFamily: sans,
    fontSize: FS,
    color: C.ink,
    background: C.white,
    border: "1px solid rgba(28,28,26,0.2)",
    borderRadius: 4,
    padding: "7px 10px",
    minHeight: 24,
    minWidth: 0,
    width: "100%",
    boxSizing: "border-box",
    lineHeight: 1.5,
  };

  const textStyle: CSSProperties = {
    fontFamily: sans,
    fontSize: FS,
    fontWeight: 400,
    lineHeight: 1.5,
    color: C.body,
  };

  const actionLink = (label: string, onClick: () => void) => (
    <button type="button" onClick={onClick} style={linkStyle}>{label}</button>
  );

  const onActivate = (fn: () => void) => (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  };

  const copyLinkControl = (p: Piece) => (
    <span style={{ position: "relative", display: "inline-flex", alignItems: "center" }}>
      <button type="button" onClick={() => copyLink(p)} style={{ ...linkStyle, textDecoration: "none" }}>Copy link</button>
      {copiedAt ? (
        <span
          key={copiedAt}
          role="status"
          style={{
            position: "absolute",
            left: "50%",
            top: "100%",
            transform: "translateX(-50%)",
            marginTop: 6,
            padding: "6px 10px",
            background: C.white,
            color: C.ink,
            border: "1px solid " + C.borderStrong,
            borderRadius: 6,
            fontFamily: sans,
            fontSize: FS,
            fontWeight: 400,
            lineHeight: 1.4,
            whiteSpace: "nowrap",
            boxShadow: "0 4px 12px rgba(28,28,26,0.16)",
            zIndex: 40,
            pointerEvents: "none",
            animation: "cobiCopyToast 2s ease forwards",
          }}
        >
          Link copied to clipboard
        </span>
      ) : null}
    </span>
  );

  const align = (i: number): CSSProperties => ({ textAlign: i === 0 ? "left" : "center" });

  const gridCols = (cols: Col[]): string => cols.map((c) => c.width + "fr").join(" ");

  const gridHead = (cols: Col[], sort: SortState | null, kind: "list" | "ver" | "mem") => (
    <div style={{ display: "grid", gridTemplateColumns: gridCols(cols), gap: 0, width: "100%", background: "#E6EEF7", borderBottom: "1px solid rgba(0,71,171,0.22)", fontSize: FS }}>
      {cols.map((c, i) => {
        const sortIt = () => toggleSort(c.key, sort, kind === "list" ? setListSort : kind === "ver" ? setVerSort : setMemSort);
        return (
          <div
            key={c.key}
            role="button"
            tabIndex={0}
            onClick={sortIt}
            onKeyDown={onActivate(sortIt)}
            style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: i === 0 ? "flex-start" : "center", padding: "6px 8px", minHeight: 32, boxSizing: "border-box", cursor: "pointer", color: C.cobalt, fontFamily: sans, fontSize: FS, fontWeight: 400, lineHeight: 1.5, textDecoration: "none", overflowWrap: "anywhere" }}
          >
            <span style={{ position: "relative" }}>
              {c.label}
              {sort && sort.key === c.key ? <span style={{ position: "absolute", left: "100%", marginLeft: 4, top: 0, whiteSpace: "nowrap" }}>{sort.dir === "asc" ? "↑" : "↓"}</span> : null}
            </span>
            <span
              aria-label={"Resize " + c.label}
              onPointerDown={(e: PointerEvent<HTMLElement>) => onColDown(e, kind, i)}
              onPointerMove={onColMove}
              onPointerUp={onColUp}
              onPointerCancel={onColUp}
              style={{ position: "absolute", right: 0, top: 0, bottom: 0, width: 6, cursor: "col-resize", background: "transparent", border: "none", boxShadow: "none", zIndex: 2 }}
            />
          </div>
        );
      })}
    </div>
  );

  const versionsGrid = (rowKey: (v: Version) => string) => (
    <div style={{ overflowX: "auto" }}>
      <div style={{ width: "100%", minWidth: verCols.reduce((s, c) => s + c.width, 0), fontSize: FS, color: C.body }}>
        {gridHead(verCols, verSort, "ver")}
        {sortVersions(versions).map((v) => (
          <div key={rowKey(v)} style={{ display: "grid", gridTemplateColumns: gridCols(verCols), gap: 0, width: "100%", background: v.current ? "rgba(44,96,26,0.08)" : "transparent", borderBottom: "1px solid " + C.border }}>
            <div style={{ padding: "6px 8px", overflowWrap: "anywhere", color: C.ink, fontSize: FS, ...align(0) }}>{v.label}{v.current ? " · Current" : ""}</div>
            <div style={{ padding: "6px 8px", overflowWrap: "anywhere", fontSize: FS, ...align(1) }}>{v.date}</div>
            <div style={{ padding: "6px 8px", overflowWrap: "anywhere", fontSize: FS, ...align(2) }}>{v.size}</div>
            <div style={{ padding: "6px 8px", overflowWrap: "anywhere", color: v.current ? C.hunter : C.body, fontSize: FS, ...align(3) }}>{v.current ? "Current" : v.status}</div>
          </div>
        ))}
      </div>
    </div>
  );

  const fieldBlock = (label: string, value: string, onChange: (v: string) => void, area: boolean, placeholder?: string) => (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      <label style={{ ...textStyle, color: C.muted }}>{label}</label>
      {area ? (
        <textarea value={value} onChange={(e: ChangeEvent<HTMLTextAreaElement>) => onChange(e.target.value)} placeholder={placeholder || ""} style={{ ...inputStyle, minHeight: 72, resize: "vertical" }} />
      ) : (
        <input value={value} onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)} placeholder={placeholder || ""} style={inputStyle} />
      )}
    </div>
  );

  const detailsForm = (p: Piece) => {
    const d = detailsOf(p);
    const onField = (field: keyof Details, value: string) => setPieceField(p.id, field, value);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        {fieldBlock("Title", d.title, (v) => onField("title", v), false)}
        {fieldBlock("Short summary", d.summary, (v) => onField("summary", v), true)}
        {fieldBlock("Audience", d.audience, (v) => onField("audience", v), false)}
        {fieldBlock("Owner", d.owner, (v) => onField("owner", v), false, "First name and role")}
        {fieldBlock("Note (optional)", d.note, (v) => onField("note", v), true)}
      </div>
    );
  };

  const publishStep = (p: Piece) => {
    const d = detailsOf(p);
    const blocked = hasContact(d);
    const ready = d.title.trim() !== "" && safeCheck && !blocked;
    return (
      <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, background: C.subtle, display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ ...textStyle, color: C.ink }}>Publish to the public Library</div>
        <div style={textStyle}>Filled in from the document. Check and change anything before you publish.</div>
        {p.fileName ? <div style={textStyle}>File: {p.fileName}</div> : null}
        {detailsForm(p)}
        <div style={{ borderTop: "1px solid " + C.border, paddingTop: 10, display: "flex", flexDirection: "column", gap: 6 }}>
          <div style={{ ...textStyle, color: C.ink }}>Preview</div>
          <div style={textStyle}>Title: {d.title.trim() || "—"}</div>
          <div style={textStyle}>Short summary: {d.summary.trim() || "—"}</div>
          <div style={textStyle}>Audience: {d.audience.trim() || "—"}</div>
          <div style={textStyle}>Owner: {d.owner.trim() || "—"}</div>
          <div style={textStyle}>Note: {d.note.trim() || "—"}</div>
          {p.fileName ? <div style={textStyle}>File: {p.fileName}</div> : null}
        </div>
        <label style={{ ...textStyle, display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", cursor: "pointer" }}>
          <input type="checkbox" checked={safeCheck} onChange={(e: ChangeEvent<HTMLInputElement>) => setSafeCheck(e.target.checked)} />
          <span>I was careful and only the appropriate staff contact details were included and no student data is included</span>
        </label>
        {blocked ? <div style={{ ...textStyle, color: C.crimson }}>This form looks as if it has a staff contact detail. Remove any email or phone number. Owner is first name and role only.</div> : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 16, alignItems: "center" }}>
          <div role="button" tabIndex={ready ? 0 : -1} aria-disabled={!ready} onClick={() => { if (ready) startJob("publish", p); }} onKeyDown={ready ? onActivate(() => startJob("publish", p)) : undefined} style={{ ...publishBtn, opacity: ready ? 1 : 0.5, cursor: ready ? "pointer" : "default" }}>Publish</div>
          {actionLink("Cancel", closeBar)}
        </div>
        <div style={{ ...textStyle, color: C.muted }}>This mock does not change the live Library.</div>
      </div>
    );
  };

  const pieceActions = (p: Piece, withStop: boolean) => {
    const wrap = (fn: () => void) => (e: { stopPropagation: () => void }) => {
      if (withStop) e.stopPropagation();
      fn();
    };
    return (
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
        <button type="button" onClick={wrap(() => openInBar(p.id, "view"))} style={linkStyle}>Open</button>
        {p.visibility === "Public" ? (
          <button type="button" onClick={wrap(() => unpublish(p))} style={linkStyle}>Unpublish</button>
        ) : (
          <button type="button" onClick={wrap(() => openInBar(p.id, "publish"))} style={linkStyle}>Publish</button>
        )}
        <button type="button" onClick={wrap(() => openInBar(p.id, "replace"))} style={linkStyle}>Replace with a new version</button>
      </div>
    );
  };

  const bar = (p: Piece) => {
    const isFilm = p.id === "cpl-funding-in-motion";
    const height = barH === 0 ? defaultBarH() : barH;
    const d = detailsOf(p);
    return (
      <div style={{ flex: "0 0 auto", height, minHeight: 160, borderTop: "1px solid " + C.border, background: C.white, boxShadow: "0 -6px 18px rgba(28,28,26,0.12)", display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div
          role="separator"
          aria-orientation="horizontal"
          aria-label="Resize the bar"
          onPointerDown={onBarDown}
          onPointerMove={onBarMove}
          onPointerUp={onBarUp}
          onPointerCancel={onBarUp}
          style={{ height: 12, cursor: "ns-resize", background: C.subtle, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}
        >
          <div style={{ width: 40, height: 3, borderRadius: 2, background: C.borderStrong }} />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 8, padding: "8px 16px", borderBottom: "1px solid " + C.border }}>
          <div style={{ fontFamily: serif, fontSize: FS, fontWeight: 700, color: C.ink, overflowWrap: "anywhere", flex: "1 1 200px", lineHeight: 1.2 }}>{d.title.trim() || p.title}{p.visibility === "Public" ? " · Public" : ""}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            {actionLink("Open full page", openFullPage)}
            {copyLinkControl(p)}
            {actionLink("Close", closeBar)}
          </div>
        </div>
        <div style={{ padding: "8px 16px 0", ...textStyle }}>Team only until published. People need the phrase to open it.</div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10, ...textStyle }}>
          <div style={textStyle}>
            {isFilm ? "Video · 30 September 2026 · Scenario 2 V13 and narrated Draft 7 · 1:41 and 2:44, MP4" : p.kind}
            {" · "}
            {p.status}
          </div>
          {isFilm ? (
            <div style={textStyle}>
              The published scenario as a music cut with the recorded piano and the Veteran Star (V13), and Sierra's narrated cut for the record (Draft 7). Scenario 1's approved cuts are kept for the record.
            </div>
          ) : null}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            {p.visibility === "Public" ? <span style={textStyle}>Public</span> : null}
            {p.visibility === "Public" ? actionLink("Unpublish", () => unpublish(p)) : actionLink("Publish", () => openInBar(p.id, "publish"))}
            {actionLink("Edit details", () => openInBar(p.id, "details"))}
            {actionLink("Replace with a new version", () => openInBar(p.id, "replace"))}
            {actionLink("Ask a session to redraft", () => startJob("redraft", p))}
          </div>
          {job && job.pieceId === p.id ? (
            <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, background: C.subtle, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ ...textStyle, color: C.ink }}>{job.step}</div>
              <div style={{ height: 8, background: C.white, border: "1px solid " + C.border, borderRadius: 4, overflow: "hidden" }}>
                <div style={{ width: job.percent + "%", height: "100%", background: C.cobalt, transition: "width 0.15s linear" }} />
              </div>
              <div style={textStyle}>{job.percent}%</div>
              {job.done ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={textStyle}>
                    {job.kind === "redraft" ? "The new version is ready." : "It's live on the public Library."}
                  </div>
                  {actionLink(job.kind === "redraft" ? "Open the new version" : "Open the public page", openFullPage)}
                </div>
              ) : null}
            </div>
          ) : null}
          {barMode === "publish" ? publishStep(p) : null}
          {barMode === "details" ? (
            <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, background: C.subtle, display: "flex", flexDirection: "column", gap: 12 }}>
              {detailsForm(p)}
              {actionLink("Close the form", () => setBarMode("view"))}
            </div>
          ) : null}
          {barMode === "replace" ? (
            <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, background: C.subtle, display: "flex", flexDirection: "column", gap: 10 }}>
              <div style={{ ...textStyle, color: C.ink }}>Replace with a new version</div>
              {isFilm ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={textStyle}>1. New file: prototype/funding_video/funding_in_motion_n2.html</div>
                  <div style={textStyle}>2. It becomes Current in the versions table. Earlier versions stay listed under it.</div>
                  <div style={textStyle}>3. The change will show on this Library card. This mock does not change the live Library.</div>
                  {detailsForm(p)}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                    {actionLink("Confirm (mock only)", confirmReplace)}
                    {actionLink("Cancel", () => setBarMode("view"))}
                  </div>
                </div>
              ) : (
                <div style={textStyle}>The walk-through in this mock is on CPL Funding in Motion. Open that piece to try it.</div>
              )}
            </div>
          ) : null}
          {reviseOpen ? (
            <div style={{ border: "1px solid " + C.border, borderRadius: 8, padding: 12, background: C.subtle, display: "flex", flexDirection: "column", gap: 8 }}>
              <div style={{ ...textStyle, color: C.ink }}>Ask a session to redraft {p.title}</div>
              <div style={textStyle}>This sends the piece to a session to redraft. It does not put a new file in place. To put a new file in place, use Replace with a new version.</div>
              <label style={{ ...textStyle, color: C.muted }}>The changes</label>
              <textarea readOnly value="" placeholder="The wording, the figures, the layout, what to add or cut" style={{ ...inputStyle, minHeight: 72, resize: "vertical" }} />
              {actionLink("Close the redraft box", () => setReviseOpen(false))}
            </div>
          ) : null}
          {isFilm ? (
            <div>
              <div style={{ ...textStyle, color: C.muted, margin: "6px 0 4px" }}>Versions and cuts</div>
              {versionsGrid((v) => v.label)}
              {versions.some((v) => v.current) ? (
                <div style={{ marginTop: 8 }}>{actionLink("Reset the mock", () => setVersions(INITIAL_VERSIONS))}</div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    );
  };

  const fullBar = (p: Piece) => {
    const isFilm = p.id === "cpl-funding-in-motion";
    const d = detailsOf(p);
    const el = bodyRef.current;
    const height = el ? Math.max(200, Math.round(el.clientHeight * 0.9)) : 720;
    return (
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height, zIndex: 20, borderTop: "1px solid " + C.border, background: C.white, boxShadow: "0 -6px 18px rgba(28,28,26,0.16)", display: "flex", flexDirection: "column", minWidth: 0 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 8, padding: "8px 16px", borderBottom: "1px solid " + C.border }}>
          <div style={{ fontFamily: serif, fontSize: FS, fontWeight: 700, color: C.ink, overflowWrap: "anywhere", flex: "1 1 200px", lineHeight: 1.2 }}>{d.title.trim() || p.title}{p.visibility === "Public" ? " · Public" : ""}</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "center" }}>
            {copyLinkControl(p)}
            {actionLink("Close", closeFullPage)}
          </div>
        </div>
        <div style={{ padding: "8px 16px 0", ...textStyle }}>Team only until published. People need the phrase to open it.</div>
        <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: 16, display: "flex", flexDirection: "column", gap: 10, ...textStyle }}>
          <div style={textStyle}>
            {isFilm ? "Video · 30 September 2026 · Scenario 2 V13 and narrated Draft 7 · 1:41 and 2:44, MP4" : p.kind}
            {" · "}
            {p.status}
            {" · Grouped with: "}
            {projectOf(p)}
          </div>
          {d.summary.trim() ? <div style={textStyle}>{d.summary}</div> : null}
          {isFilm ? (
            <div style={textStyle}>
              The published scenario as a music cut with the recorded piano and the Veteran Star (V13), and Sierra's narrated cut for the record (Draft 7). Scenario 1's approved cuts are kept for the record.
            </div>
          ) : null}
          {p.fileName ? <div style={textStyle}>File: {p.fileName}</div> : null}
          {p.madeFor && p.madeFor !== "—" ? <div style={textStyle}>Made for: {p.madeFor}</div> : null}
          {p.stands && p.stands !== "—" ? <div style={textStyle}>Stands for: {p.stands}</div> : null}
          {isFilm ? (
            <div>
              <div style={{ ...textStyle, color: C.muted, margin: "6px 0 4px" }}>Versions and cuts</div>
              {versionsGrid((v) => "full-" + v.label)}
            </div>
          ) : (
            <div style={textStyle}>This bar shows the whole document in this mock. Close returns to the first bar and the list.</div>
          )}
        </div>
      </div>
    );
  };

  const listTable = () => {
    const tableW = listCols.reduce((s, c) => s + c.width, 0);
    return (
      <div style={{ minWidth: 0, overflowX: "auto" }}>
        <div style={{ width: "100%", minWidth: tableW, fontSize: FS }}>
          {gridHead(listCols, listSort, "list")}
          {sortPieces(shown).map((p) => (
            <div key={p.id} style={{ display: "grid", gridTemplateColumns: gridCols(listCols), gap: 0, width: "100%", background: openId === p.id ? C.railActive : C.white, borderBottom: "1px solid " + C.border }}>
              {listCols.map((c, i) => (
                <div key={c.key} style={{ padding: 8, color: c.key === "updated" ? C.muted : C.body, overflowWrap: "anywhere", fontSize: FS, ...align(i) }}>
                  {c.key === "title" ? (
                    <div>
                      <div style={{ ...textStyle, color: C.ink, fontWeight: 700, overflowWrap: "anywhere" }}>{p.title}{p.visibility === "Public" ? " · Public" : ""}</div>
                      <div style={{ marginTop: 6 }}>{pieceActions(p, true)}</div>
                    </div>
                  ) : pieceVal(p, c.key)}
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ ...textStyle, color: C.muted, padding: "8px 8px 0" }}>A shortened list for this mock, drawn from today's Library. Titles wrap. The live Library lists 62 pieces. Drag a column's right edge to resize it. Press a column name to sort.</div>
      </div>
    );
  };

  const cards = () => (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 12, minWidth: 0 }}>
      {sortPieces(shown).map((p) => (
        <div key={p.id} style={{ flex: "1 1 220px", background: C.white, border: "1px solid " + (openId === p.id ? C.cobalt : C.border), borderRadius: 8, padding: 14, display: "flex", flexDirection: "column", gap: 8 }}>
          <div style={{ ...textStyle, color: C.ink, fontWeight: 700, overflowWrap: "anywhere" }}>{p.title}{p.visibility === "Public" ? " · Public" : ""}</div>
          <div style={{ ...textStyle, color: C.muted }}>{p.kind} · {projectOf(p)} · {p.status}</div>
          {pieceActions(p, false)}
        </div>
      ))}
    </div>
  );

  const memoryTab = () => {
    const tableW = memCols.reduce((s, c) => s + c.width, 0);
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ ...textStyle, color: C.muted }}>Team memory — unlock to view and curate</div>
        <div style={textStyle}>
          Unlock. Who to ask for the phrase: a teammate who already has it. This view is signed out and read-only.
        </div>
        <div style={{ overflowX: "auto" }}>
          <div style={{ width: "100%", minWidth: tableW, fontSize: FS }}>
            {gridHead(memCols, memSort, "mem")}
            <div style={{ display: "grid", gridTemplateColumns: gridCols(memCols), gap: 0, width: "100%", borderBottom: "1px solid " + C.border }}>
              <div style={{ gridColumn: "1 / -1", padding: 12, ...textStyle, color: C.muted, textAlign: "left" }}>
                No entries visible — unlock with the team phrase above to view team memory. Signed out, the live Memory page shows 0 rows.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const pageTitle = view === "COBI Memory" ? "Memory" : "Library";

  const onFindDragOver = (e: SyntheticEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(true);
  };

  const onFindDragLeave = (e: SyntheticEvent<HTMLDivElement>) => {
    const ne = e.nativeEvent as unknown as { relatedTarget?: Node | null };
    const rel: Node | null = ne.relatedTarget === undefined ? null : ne.relatedTarget;
    if (rel && e.currentTarget.contains(rel)) return;
    setDragOver(false);
  };

  const onFindDrop = (e: SyntheticEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    const files = filesFrom(e);
    if (files.length) startFromFile(files[0]);
  };

  const onBrowse = (e: ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (list && list.length) startFromFile(list[0]);
    e.target.value = "";
  };

  return (
    <div style={{ fontFamily: sans, color: C.body, background: C.paper, border: "1px solid " + C.border, borderRadius: 12, overflow: "hidden", lineHeight: 1.5, fontSize: FS, fontWeight: 400 }}>
      <style>{"@keyframes cobiCopyToast { 0% { opacity: 0; } 8% { opacity: 1; } 70% { opacity: 1; } 100% { opacity: 0; } }"}</style>
      <div style={{ padding: "6px 14px", background: C.seal, color: C.white, fontSize: FS, fontWeight: 400 }}>
        Mock, not live. Nothing here is saved or changed.
      </div>
      <div ref={bodyRef} style={{ display: "flex", flexDirection: "column", minHeight: 560, height: 820, maxHeight: 820, background: C.paper, overflow: "hidden", position: "relative" }}>
          <div style={{ flex: 1, minHeight: 0, overflowY: "auto", padding: "16px 20px 20px" }}>
            <h1 style={{ fontFamily: serif, fontSize: TITLE_FS, fontWeight: 700, color: C.ink, margin: "0 0 12px", lineHeight: 1.2, overflowWrap: "anywhere" }}>{pageTitle}</h1>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", gap: 4, borderBottom: "1px solid " + C.border, marginBottom: 12 }}>
              {VIEWS.map((v) => {
                const on = view === v;
                return (
                  <div
                    role="button"
                    tabIndex={0}
                    key={v}
                    onClick={() => setView(v)}
                    onKeyDown={onActivate(() => setView(v))}
                    style={{
                      fontFamily: sans,
                      fontSize: FS,
                      fontWeight: 400,
                      lineHeight: 1.5,
                      color: C.seal,
                      textDecoration: "none",
                      cursor: "pointer",
                      background: on ? "#E8C35A" : "#F5E6B5",
                      borderLeft: "1px solid " + C.border,
                      borderRight: "1px solid " + C.border,
                      borderTop: on ? "2px solid " + C.cobalt : "2px solid " + C.border,
                      borderBottom: on ? "1px solid #E8C35A" : "1px solid " + C.border,
                      borderRadius: "6px 6px 0 0",
                      padding: "6px 12px",
                      marginBottom: -1,
                      position: "relative",
                    }}
                  >
                    {v}
                  </div>
                );
              })}
            </div>
            {navNote ? <div style={{ ...textStyle, color: C.ink, marginBottom: 10 }}>{navNote}</div> : null}
            {view !== "COBI Memory" && view !== "Knowledge Base" ? (
              <div style={{ marginBottom: 10 }}>
                <button type="button" onClick={() => setCreateOpen(!createOpen)} style={linkStyle}>
                  {createOpen ? "▾ " : "▸ "}Create or remediate a document, or find a document
                </button>
                {createOpen ? (
                  <div style={{ marginTop: 8, ...textStyle }}>The create box stays folded away until you need it. It is not part of this walk-through.</div>
                ) : null}
              </div>
            ) : null}
            {view === "Knowledge Base" ? (
              <div style={{ background: C.white, border: "1px solid " + C.border, borderRadius: 8, padding: 18, ...textStyle }}>
                The team's reading pages. Unlock is the same as the rest of the Library: ask a teammate who already has the phrase. There is no second sign-in here, and nothing pops up over the page.
              </div>
            ) : null}
            {view === "COBI Memory" ? memoryTab() : null}
            {view === "List" || view === "Cards" ? (
              <div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end", marginBottom: 8 }}>
                  <div style={{ flex: "2 1 220px", minWidth: 0 }}>
                    <label style={{ display: "block", ...textStyle, color: C.muted, marginBottom: 4 }}>Find a document</label>
                    <div
                      onDragEnter={onFindDragOver}
                      onDragOver={onFindDragOver}
                      onDragLeave={onFindDragLeave}
                      onDrop={onFindDrop}
                      style={{ minWidth: 0, width: "100%" }}
                    >
                      <div
                        style={{
                          position: "relative",
                          display: "flex",
                          alignItems: "center",
                          background: dragOver ? "rgba(0,71,171,0.08)" : C.white,
                          border: dragOver ? "2px solid " + C.cobalt : "1px solid rgba(28,28,26,0.2)",
                          borderRadius: 4,
                          minWidth: 0,
                        }}
                      >
                        <input
                          value={query}
                          onChange={(e: ChangeEvent<HTMLInputElement>) => setQuery(e.target.value)}
                          placeholder="Find a document, or drop a file"
                          style={{ ...inputStyle, border: "none", background: "transparent", width: "100%", paddingRight: 158 }}
                        />
                        <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", whiteSpace: "nowrap" }}>
                          {actionLink("Browse to attach", () => { if (fileRef.current) fileRef.current.click(); })}
                        </span>
                        <input ref={fileRef} type="file" onChange={onBrowse} style={{ display: "none" }} />
                      </div>
                      {dragOver ? <div style={{ ...textStyle, color: C.ink, marginTop: 6 }}>Drop to add a document</div> : null}
                    </div>
                  </div>
                  <div style={{ flex: "1 1 160px", minWidth: 0 }}>
                    <label style={{ display: "block", ...textStyle, color: C.muted, marginBottom: 4 }}>Filter</label>
                    <select value={filter} onChange={(e: ChangeEvent<HTMLSelectElement>) => setFilter(e.target.value)} style={inputStyle}>
                      <option>All pieces</option>
                      <option>Draft</option>
                      <option>Approved</option>
                      <option>In the Public Library</option>
                    </select>
                  </div>
                </div>
                <div style={{ ...textStyle, marginBottom: 10 }}>{shown.length} in this mock list · 62 pieces in the live Library. List and Cards show the same pieces.</div>
                {view === "List" ? listTable() : cards()}
              </div>
            ) : null}
            <div style={{ marginTop: 16, ...textStyle, color: C.muted }}>
              Rules for the Library — one short page for how the Library works, instead of a long paragraph under the list.
            </div>
          </div>
          {openPiece ? bar(openPiece) : null}
          {openPiece && fullOpen ? fullBar(openPiece) : null}
          <div
            role="button"
            tabIndex={0}
            onClick={stay}
            onKeyDown={onActivate(stay)}
            style={{
              position: "absolute",
              right: 16,
              bottom: 16,
              zIndex: 30,
              minHeight: 48,
              padding: "0 22px",
              border: "none",
              borderRadius: 9999,
              background: C.seal,
              color: C.white,
              fontFamily: sans,
              fontSize: FS,
              fontWeight: 700,
              lineHeight: 1,
              textDecoration: "underline",
              textUnderlineOffset: 3,
              boxShadow: "0 6px 18px rgba(28,28,26,0.20)",
              cursor: "pointer",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            Ask Sierra
          </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Page
      title="COBI Library: a mock"
      summary="A clickable mock of the COBI Library in COBI's own look: a clearer lock, a shorter top, a way to replace a file, and a Current marker on versions."
      width="full"
    >
      <Section heading="The mock">
        <LibraryMock />
        <Text>Press Open to see a piece in the bar at the bottom. Press Publish, or drop a file on Find a document, to enter the title, short summary, audience, owner and an optional note, then preview and publish. Press Edit details in the bar to open the same form. Press a column name to sort; drag its right edge to resize it.</Text>
      </Section>
      <Section heading="Before and after, for the Library">
        <Table
          columns={["Measure", "Today", "In the mock"]}
          align={["start", "start", "start"]}
          rows={[
            ["Lock words", "Three: Sign in, Unlock, and a separate sign-in for the Knowledge Base", "One: Unlock, with who to ask for the phrase"],
            ["Pop-ups on load", "The First Light painting covers the Library", "None"],
            ["Things above the list", "21: three views, a fold-out form, a search box, 12 count chips and 4 tool links", "5: the three views, a folded create link, a search box, one filter, and a count"],
            ["Replace a file", "No way to replace a file. Revise sends a typed request to a session, which then redraws the piece", "A Replace with a new version button on each piece, walked through with funding_in_motion_n2.html"],
            ["Versions table", "Four cuts, with nothing marked Current", "The current file is marked Current; earlier ones stay listed"],
            ["Revise", "The name does not say what it does", "Ask a session to redraft: this sends the piece to a session, and does not replace the file"],
            ["Titles and width", "Titles are cut short when the side card is open", "The list uses the full width, and titles wrap"],
            ["List and Cards counts", "They disagree: 62 on the list, 55 on the cards", "Both views show the same pieces and the same count"],
            ["Procedures on this page", "A long paragraph under the list, plus form text", "One Rules for the Library line"],
          ]}
        />
        <Text>The shortened list in the mock is drawn from today's Library. The live Library still has 62 pieces. Owner and missing dates stay as a dash.</Text>
      </Section>
      <Section heading="Today's Library">
        <Grid columns={3}>
          <Image src="asset:today-library-popup.webp" alt="Today's Library covered by the First Light painting pop-up on load" ratio="1920/1200" caption="On load, a painting covers the Library." />
          <Image src="asset:today-library.webp" alt="Today's unlocked Library list, with a long top of tabs, chips and tool links" ratio="1920/1200" caption="The list you like, with a crowded top." />
          <Image src="asset:today-library-revise.webp" alt="Today's Library side card for CPL Funding in Motion, with a Revise box and no replace button" ratio="1920/1200" caption="The side card has Revise, and no way to replace a file." />
        </Grid>
      </Section>
    </Page>
  );
}
