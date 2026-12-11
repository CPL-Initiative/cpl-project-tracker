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
      <div style={{ marginTop: 6, color: "#3A3A36", fontSize: 13, lineHeight: 1.45 }}>{lede}</div>
    </div>
  );
}

function Tile({ t }: { t: TileData }) {
  const theme = useGrokTheme();
  const ink = useInk();
  const tone = (d: number) => (d > 0 ? theme.text.success : d < 0 ? theme.text.danger : theme.text.tertiary);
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
  const tone = dir > 0 ? theme.text.success : dir < 0 ? theme.text.danger : theme.text.secondary;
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
      <div style={{ color: theme.text.secondary, marginBottom: 12 }}>Three daily series, each axis from zero. The window starts on Aug 8, after the Pierce duplicate cleanup.</div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 12 }}>
        <Trend label="CPL students" values={TREND.students} head="61,694" delta="+24.1% since Aug 8" dir={1} />
        <Trend label="Applied units" values={TREND.applied} head="295,088" delta="+36.4% since Aug 8" dir={1} mark={dip} />
        <Trend label="Transcribed units" values={TREND.transcribed} head="88,941" delta="+16.6% since Aug 8" dir={1} mark={dip} extra="30.1% of applied units today, 35.2% on Aug 8" />
      </div>
      <div style={{ color: theme.text.secondary, marginTop: 10 }}>The dashed mark on Aug 28 flags a dip of unknown cause in applied units (224,157 to 216,544) and transcribed units (80,443 to 72,558), with no dip in students. It is not tied to the Pierce cleanup, and nothing here says credit was lost.</div>
    </div>
  );
}
