import re
L=open('dash-tables-mock.v2-backup.tsx').read().split('\n')
def seg(a,b): return '\n'.join(L[a-1:b])  # inclusive 1-based
src=open('dash-tables-mock.v2-backup.tsx').read()
head=seg(1,7)
head=head.replace('import { Page, Section, useState, useGrokTheme }','import { Page, Section, useState, useRef, useEffect, useGrokTheme }')
consts=seg(8,19)  # constants + DIST line (18) + blank
t1=open('gen_t1.ts').read()
trend=open('gen_trend.ts').read()
t2_t3=seg(40,174)       # T2..T3T (line 40 'const T2' up to T3T line + blank)
t45=open('gen_t45.ts').read()
t6_t9=seg(200,254)
cols=open('parts/cols.tsx').read()
slim=open('parts/slim.tsx').read()
comp=seg(319,442)       # fmt .. DashTable end (before Tabs)
tabs_notes=seg(443,508)  # Tabs, Icon, Notes, Card
app=open('parts/app.tsx').read()
def must(a,b,txt):
    assert a in txt,a
    return txt.replace(a,b)
comp=must('const cellPad = "8px 12px";','const cellPad = "8px 10px";\n  const gs = (k: number): boolean => hasGroups && k > 0 && (cols[k].g ?? "") !== (cols[k - 1].g ?? "");\n  const gl: CSSProperties = { borderLeft: `1px solid ${theme.border.default}` };',comp)
comp=must('minWidth: 170, maxWidth: 260','minWidth: 150, maxWidth: 240',comp)
comp=must('minWidth: c.left ? 200 : undefined','minWidth: c.left ? 150 : undefined',comp)
comp=must('const style = k === 0 ? { ...base, ...firstCell(bg, 3) } : { ...base, background: bg };','const style = k === 0 ? { ...base, ...firstCell(bg, 3) } : { ...base, background: bg, ...(gs(k) ? gl : {}) };',comp)
comp=must('theme.dataviz.categorical[0]','(theme.kind === "light" ? NAVY : theme.text.primary)',comp)
comp=must('color: HEAD_QUIET, fontWeight: theme.weight.regular, padding: "6px 12px 0"','color: HEAD_INK, fontWeight: theme.weight.semibold, padding: "6px 10px 0"',comp)
comp=must('...(k === 0 ? edge(HEAD_BG, 4) : {}) }}>\n                  {g.g}','...(k === 0 ? edge(HEAD_BG, 4) : gl) }}>\n                  {g.g}',comp)
comp=must('minWidth: k === 0 ? 170 : 110, whiteSpace: k === 0 ? "normal" : "nowrap", ...(k === 0 ? edge(HEAD_BG, 5) : {}) };','minWidth: k === 0 ? 150 : undefined, whiteSpace: k === 0 ? "normal" : "nowrap", ...(k === 0 ? edge(HEAD_BG, 5) : gs(k) ? gl : {}) };',comp)
comp=must('<button type="button" onClick={() => onSort(c.i)}','<button type="button" aria-label={`Sort by ${c.g ? c.g + " " : ""}${c.h}`} onClick={() => onSort(c.i)}',comp)
tabs_notes=must('<div style={{ color: theme.text.primary, fontWeight: theme.weight.semibold }}>Table {num} · {title}</div>','<div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, lineHeight: 1.25, color: theme.kind === "light" ? NAVY : theme.text.primary }}>Table {num} · {title}</div>',tabs_notes)

out='\n'.join([head,consts,t1,trend,t2_t3,'',t45,t6_t9,'',cols,'',comp,'',tabs_notes,'',slim,'',app])
open('dash-tables-mock.tsx','w').write(out)
print(len(out.split('\n')))
