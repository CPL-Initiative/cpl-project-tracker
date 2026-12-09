#!/usr/bin/env python3
"""parse_mpc_cor.py - inventory and parse Monterey Peninsula College (MPC) course outlines of record (CORs).

Input : evidence/mpc_cor/active/  (unzipped "Active" folders of MPC's COR library, handed over by Sam Lee)
Work  : evidence/mpc_cor/text/    (plain text extracted from each file; re-created if missing)
Output: mpc_cor.csv, mpc_cor.json (one row per course), mpc_cor_files.csv (one row per file),
        mpc_cor_summary.json (counts used by the hand-over note)

No network access. No student data is read (CORs are curriculum documents). Run:
    python3 parse_mpc_cor.py            # extract (if needed) and parse
    python3 parse_mpc_cor.py --reextract  # force text extraction again
"""
import os, re, sys, glob, json, csv, subprocess, datetime, collections, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
ACTIVE = os.path.join(HERE, 'active')
TEXT = os.path.join(HERE, 'text')
LIB = 'MPC Course Outlines of Record (COR) Library '

# ---------------------------------------------------------------- extraction
def rel_of(path):
    return os.path.relpath(path, ACTIVE)

def disp(s):
    # a few file names hold bytes that are not valid UTF-8; show them with replacement characters
    return s.encode('utf-8', 'surrogateescape').decode('utf-8', 'replace')

def txt_path(path):
    return os.path.join(TEXT, rel_of(path) + '.txt')

def extract_all(force=False):
    files = [p for p in glob.glob(os.path.join(ACTIVE, '**', '*'), recursive=True) if os.path.isfile(p)]
    docs_by_dir = collections.defaultdict(list)
    for p in files:
        low = p.lower()
        out = txt_path(p)
        if os.path.exists(out) and not force:
            continue
        os.makedirs(os.path.dirname(out), exist_ok=True)
        if low.endswith('.pdf'):
            subprocess.run(['pdftotext', '-layout', p, out], stderr=subprocess.DEVNULL)
        elif low.endswith('.docx'):
            extract_docx(p, out)
        elif low.endswith('.doc'):
            docs_by_dir[os.path.dirname(p)].append(p)
    # .doc via LibreOffice headless, one call per folder; soffice writes <name>.txt, we rename to <name>.doc.txt
    env = dict(os.environ, HOME='/tmp/lohome')
    for d, plist in docs_by_dir.items():
        tmp = os.path.join('/tmp', 'mpc_doc_txt')
        shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        for i in range(0, len(plist), 40):
            subprocess.run(['soffice', '--headless', '--convert-to', 'txt:Text', '--outdir', tmp] + plist[i:i+40],
                           env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=900)
        for p in plist:
            base = os.path.splitext(os.path.basename(p))[0] + '.txt'
            if os.path.exists(os.path.join(tmp, base)):
                shutil.move(os.path.join(tmp, base), txt_path(p))

def extract_docx(p, out):
    import docx
    from docx.table import Table
    from docx.text.paragraph import Paragraph
    try:
        d = docx.Document(p)
        lines = []
        for el in d.element.body.iterchildren():
            if el.tag.endswith('}p'):
                lines.append(Paragraph(el, d).text)
            elif el.tag.endswith('}tbl'):
                t = Table(el, d)
                for r in t.rows:
                    seen, cells = [], []
                    for c in r.cells:
                        if c._tc in seen: continue
                        seen.append(c._tc); cells.append(c.text)
                    lines.append('\t'.join(cells))
        open(out, 'w').write('\n'.join(lines))
    except Exception as e:
        open(out, 'w').write('')

# ---------------------------------------------------------------- text helpers
LIG = {'\ufb01': 'fi', '\ufb02': 'fl', '\ufb00': 'ff', '\ufb03': 'ffi', '\ufb04': 'ffl', '\u00a0': ' ', '\u000c': '\n', '\u2022': '•'}
def norm(t):
    t = t.encode('utf-8', 'replace').decode('utf-8')
    for k, v in LIG.items(): t = t.replace(k, v)
    t = t.replace('\r', '\n').replace('\\u000c', '\n')
    out = []
    for l in t.split('\n'):
        s = l.strip()
        if re.match(r'^[A-Z]{2,6} [A-Z]?\d+[A-Z]{0,3}\s*:.* - \d+$', s):      # CIM running page header
            continue
        if re.match(r'^http://www\.curricunet\.com/.*\[\d', s) or s == 'College - Report':   # old-format page footer/header
            continue
        out.append(l.rstrip())
    return '\n'.join(out)

def sec(t, start, ends, flags=re.M):
    """text from first match of start regex to the earliest following end regex (or the end of text)."""
    m = re.search(start, t, flags)
    if not m: return None
    rest = t[m.end():]
    cut = len(rest)
    for e in ends:
        m2 = re.search(e, rest, flags)
        if m2 and m2.start() < cut: cut = m2.start()
    return rest[:cut]

def clean_lines(s):
    return [re.sub(r'\s+', ' ', l).strip() for l in (s or '').split('\n')]

def para_items(lines, numbered=False):
    """turn lines into items: blank lines separate, numbered/bulleted markers start items, wrapped lines are joined."""
    items, cur = [], ''
    def flush():
        nonlocal cur
        if cur.strip(): items.append(cur.strip())
        cur = ''
    for l in lines:
        if not l:
            flush(); continue
        m = re.match(r'^(?:\d+[.)]|[•●○▪\-–*]|[a-z][.)])\s*(.*)$', l)
        if m and (m.group(1) or True):
            flush(); cur = m.group(1); continue
        if cur and not re.search(r'[.?!:;)]$', cur) and not re.match(r'^[A-Z]', l):
            cur += ' ' + l           # lower-case line continues the previous item
        elif cur and not re.search(r'[.?!:;)"]$', cur):
            cur += ' ' + l           # previous item has no sentence end: wrapped line
        else:
            flush(); cur = l
    flush()
    return [i for i in items if len(i) > 2]

# ---------------------------------------------------------------- filename parsing
FN_RE = re.compile(r'^(?:REMOVED[^-]*-\s*)?(?:COR[\s_-]*)?([A-Z]{2,6})\s*([A-Z]?\d{1,4}(?:\.\d{1,2})?[A-Z]{0,3})(?![A-Za-z0-9])')
EFF_RE = re.compile(r'Eff\.?\s*(Fall|Spring|Summer|Winter)\s*(20\d\d)', re.I)
SEASON = {'winter': 0, 'spring': 1, 'summer': 2, 'fall': 3}

def fn_info(name):
    base = os.path.splitext(name)[0]
    m = FN_RE.match(base.strip())
    subj = num = None
    if m: subj, num = m.group(1), m.group(2)
    e = EFF_RE.search(base)
    eff = (e.group(1).title() + ' ' + e.group(2)) if e else None
    return subj, num, eff

def eff_ord(eff):
    if not eff: return None
    m = re.search(r'(Fall|Spring|Summer|Winter)\s*(20\d\d)', eff, re.I) or None
    if m: return int(m.group(2)) * 10 + SEASON[m.group(1).lower()]
    m = re.search(r'(20\d\d)\s*-\s*(Fall|Spring|Summer|Winter)', eff, re.I)
    if m: return int(m.group(1)) * 10 + SEASON[m.group(2).lower()]
    return None

def eff_label(eff):
    o = eff_ord(eff)
    if o is None: return None
    return ['Winter', 'Spring', 'Summer', 'Fall'][o % 10] + ' ' + str(o // 10)

def num_val(s):
    try: return float(s)
    except Exception: return None

# ---------------------------------------------------------------- content parsers
def parse_cim(t, rec):
    g = lambda pat: (re.search(pat, t, re.M).group(1).strip() if re.search(pat, t, re.M) else None)
    rec['subject'] = g(r'^Discipline\s*\n\s*([A-Z]{2,6})\s*$')
    rec['number'] = g(r'^Course Number \(CB01B\)\s*\n\s*(\S+)\s*$')
    rec['title'] = g(r'^Course Title \(CB02\)\s*\n\s*(.+?)\s*$')
    rec['credit_status'] = g(r'^Credit Status \(CB04\)\s*\n\s*(.+?)\s*$')
    rec['effective_term'] = g(r'^Effective Term/Year\s*\n\s*(.+?)\s*$')
    m = re.search(r'^Last approved:\s*\w+,\s*(\d+ \w+ \d{4})', t, re.M)
    if m:
        d = datetime.datetime.strptime(m.group(1), '%d %b %Y').date().isoformat()
        rec['approval_date'], rec['approval_date_source'] = d, 'cim_last_approved'
    d = sec(t, r'^Catalog Description\s*$', [r'^Method\(s\) of Instruction', r'^Schedule Description', r'^Recommended Maximum'])
    rec['description'] = ' '.join(x for x in clean_lines(d) if x) or None
    # units and hours
    rec['units_min'] = num_val(g(r'^Units of Credit Minimum \(CB07\)\s*\n\s*([\d.]+)'))
    rec['units_max'] = num_val(g(r'^Units of Credit Maximum \(CB06\)\s*\n\s*([\d.]+)'))
    if rec['units_max'] is None and rec['units_min'] is not None: rec['units_max'] = rec['units_min']   # fixed-unit course: max equals min
    for key, lab in (('lecture', 'lecture hours per semester'), ('lab', 'laboratory hours'), ('studio', 'studio hours per semester')):
        rec['hours_' + key + '_min'] = num_val(g(r'^Minimum ' + lab + r'\s*\n\s*([\d.]+)'))
        rec['hours_' + key + '_max'] = num_val(g(r'^Maximum ' + lab + r'\s*\n\s*([\d.]+)'))
    # SLOs
    s = sec(t, r'^Student Learning Outcomes( & Methods of (Assessment|Evaluation))?\s*$', [r'^Objectives & Methods of Evaluation', r'^Course Preparation / Requisites', r'^Course Content\s*$'])
    slos = []
    if s is not None:
        for blk in re.split(r'^Outcome\s*$', s, flags=re.M)[1:]:
            txt = re.split(r'^(Competencies|Assessment|Categories of Assessment|Level of learning)', blk, flags=re.M)[0]
            x = ' '.join(l for l in clean_lines(txt) if l)
            if x: slos.append(x)
        rec['slo_section_present'] = True
    rec['slos'] = slos
    o = sec(t, r'^Objectives & Methods of Evaluation\s*$', [r'^Course Preparation / Requisites', r'^Course Content\s*$'])
    objs = []
    if o is not None:
        for blk in re.split(r'^Objective\s*$', o, flags=re.M)[1:]:
            txt = re.split(r'^Methods of Evaluation', blk, flags=re.M)[0]
            x = ' '.join(l for l in clean_lines(txt) if l)
            if x: objs.append(x)
        rec['objective_section_present'] = True
    rec['objectives'] = objs
    # requisites
    r = sec(t, r'^Course Preparation / Requisites\s*$', [r'^Course Content\s*$'])
    reqs = {}
    if r is not None:
        rec['requisite_section_present'] = True
        heads = r'^(Prerequisite\(s\)|Corequisite\(s\)|Pre/Corequisite\(s\)|Advisory|Enrollment Limitation\(s\)|Other Enrollment Limitations|Other|Preparation/Requisite Justification|Requisite purpose|Entrance Skills.*|Requisite Skills.*|Content Review.*)\s*$'
        parts = re.split(heads, r, flags=re.M)
        # parts: [pre, head1, body1, head2, body2, ...]
        for i in range(1, len(parts) - 1, 2):
            h = parts[i]
            body = ' '.join(x for x in clean_lines(parts[i + 1]) if x)
            if h in ('Prerequisite(s)', 'Corequisite(s)', 'Pre/Corequisite(s)', 'Advisory', 'Enrollment Limitation(s)'):
                reqs.setdefault(h.replace('(s)', '').replace('Enrollment Limitation', 'Limitation'), body)
    rec['requisites'] = reqs
    c = sec(t, r'^Course Content\s*$', [r'^Representative Class Assignments', r'^Representative Textbooks', r'^Course Content\s*$'])
    rec['content_text'] = ' '.join(x for x in clean_lines(c) if x) if c else ''

def parse_old(t, rec):
    g = lambda pat, fl=re.M: (re.search(pat, t, fl).group(1).strip() if re.search(pat, t, fl) else None)
    dep = g(r'^\s*Department:\s*([A-Z]{2,6})\s*-')
    rec['subject'] = dep
    rec['number'] = g(r'^\s*Course Number:\s*(\S+)')
    rec['title'] = g(r'^\s*Course Title:\s*(.+?)\s*$')
    if rec['title']: rec['title'] = re.sub(r'\s*Second Discipline:.*$', '', rec['title']).strip() or None
    ct = g(r'^\s*Credit Status\s+([A-Z] - .+?)\s*$')
    rec['credit_status'] = ct
    ps = g(r'^\s*Proposed Start:\s*(.+?)\s*$')
    ef = g(r'^\s*Effective Date:\s*(.+?)\s*$')
    rec['effective_term'] = eff_label(ef) or eff_label(ps) if (ef or ps) else None
    cac = g(r'CAC Approval:\s*(\d{1,2}/\d{1,2}/\d{4})')
    if cac:
        rec['approval_date'] = datetime.datetime.strptime(cac, '%m/%d/%Y').date().isoformat()
        rec['approval_date_source'] = 'doc_cac_approval'
    lr = g(r'Last Outline revision:\s*(\d{1,2}/\d{1,2}/\d{4})')
    if lr: rec['last_outline_revision'] = datetime.datetime.strptime(lr, '%m/%d/%Y').date().isoformat()
    pr = g(r'\[(\d{1,2}/\d{1,2}/\d{4}) \d')
    if pr: rec['report_print_date'] = datetime.datetime.strptime(pr, '%m/%d/%Y').date().isoformat()
    d = sec(t, r'^\s*Catalog Description:\s*$', [r'^\s*Schedule Description:', r'^\s*Are there Material Fees', r'^\s*Proposal Information'])
    rec['description'] = ' '.join(x for x in clean_lines(d) if x) or None
    m = re.search(r'Units:\s+Variable:\s+(YES|NO)\s+Min:\s+([\d.]+)(?:\s+Max:\s+([\d.]+))?', t, re.I)
    if m:
        rec['units_min'] = num_val(m.group(2)); rec['units_max'] = num_val(m.group(3)) if m.group(3) else None
        if rec['units_max'] is None and m.group(1).upper() == 'NO': rec['units_max'] = rec['units_min']
    for key, lab in (('lecture', 'Lecture Scheduled'), ('lab', 'Lab/Activity Scheduled'), ('studio', 'Studio Scheduled')):
        m = re.search(r'^\s*' + re.escape(lab) + r'\s+([\d.]+)(?:\s+([\d.]+))?\s+([\d.]+)\s+([\d.]+)\s*$', t, re.M)
        if m and m.group(2): rec['hours_' + key + '_min'] = num_val(m.group(2))
        elif m: rec['hours_' + key + '_min'] = 0.0 if num_val(m.group(1)) == 0 else None
    # SLOs (CurricUNET PDF only; the Word versions leave this section out)
    s = sec(t, r'^\s*Student Learning Outcomes\s*$', [r'^\s*GEOs?\s*$', r'^\s*Course Objectives/Exit', r'^\s*Requisites:'])
    slos = []
    if s is not None:
        rec['slo_section_present'] = True
        lines = [l for l in clean_lines(s)]
        lines = [l for l in lines if not re.match(r'^(Upon (satisfactory |successful )?completion.*:?)$', l, re.I)]
        # A CurricUNET outline prints its SLO bullets as U+F0B7, a private-use character: strip only that leading
        # marker and the space after it (#4452, S786). kb/_mpc_handover_convert.py applies the same strip to the CSV.
        slos = [re.sub(r'^\uf0b7\s*', '', x) for x in para_items(lines)]
    rec['slos'] = slos
    o = sec(t, r'^\s*Course Objectives/Exit Standards.*$', [r'^\s*Requisites:', r'^\s*Current Objectives:', r'^\s*Limitation', r'^\s*Lecture Content:', r'^\s*Comment or Non-Course'])
    objs = []
    if o is not None:
        rec['objective_section_present'] = True
        lines = clean_lines(o)
        lines = [l for l in lines if not re.match(r'^(Upon (satisfactory |successful )?completion.*:?)$', l, re.I)]
        objs = para_items(lines)
    rec['objectives'] = objs
    r = sec(t, r'^\s*Requisites:\s*', [r'^\s*Lecture Content:', r'^\s*Lab Content:', r'^\s*Class Assignments:', r'^\s*Textbooks'])
    reqs = {}
    if r is not None:
        rec['requisite_section_present'] = True
        for m in re.finditer(r'^\s*(Prerequisite|Corequisite|Pre/Corequisite|Advisory|Limitation(?: \(Non-Course\))?)\s*:\s*(.*?)(?:\s{3,}.*)?$', r, re.M):
            k = m.group(1).replace(' (Non-Course)', '')
            v = re.sub(r'\s+', ' ', m.group(2)).strip()
            if v and k not in reqs: reqs[k] = v
    rec['requisites'] = reqs
    c1 = sec(t, r'^\s*Lecture Content:\s*', [r'^\s*Lab Content:', r'^\s*Class Assignments:', r'^\s*Textbooks'])
    c2 = sec(t, r'^\s*Lab Content:\s*', [r'^\s*Lecture Content:', r'^\s*Class Assignments:', r'^\s*Textbooks'])
    rec['content_text'] = ' '.join(x for x in clean_lines((c1 or '') + '\n' + (c2 or '')) if x)

# ---------------------------------------------------------------- per file
def classify(t, name):
    if 'Course Title (CB02)' in t: return 'cor_courseleaf'
    if re.search(r'Catalog Description:', t) and re.search(r'Course Title:', t): return 'cor_curricunet'
    return 'other'

def parse_file(path):
    name = os.path.basename(path)
    ext = os.path.splitext(name)[1].lower().lstrip('.')
    rec = {'file': disp(rel_of(path)), 'file_name': disp(name), 'ext': ext, 'size_bytes': os.path.getsize(path),
           'slos': [], 'objectives': [], 'requisites': {}, 'gaps': []}
    tp = txt_path(path)
    raw = open(tp, errors='ignore').read() if os.path.exists(tp) else ''
    rec['text_chars'] = len(re.sub(r'\s', '', raw))
    t = norm(raw)
    fsub, fnum, feff = fn_info(disp(name))
    rec['fn_subject'], rec['fn_number'], rec['fn_effective'] = fsub, fnum, eff_label(feff)
    rec['doc_type'] = classify(t, name) if rec['text_chars'] >= 200 else 'no_text'
    if ext == 'pdf' and rec['text_chars'] < 200:
        rec['image_only'] = True
    if rec['doc_type'] == 'cor_courseleaf': parse_cim(t, rec)
    elif rec['doc_type'] == 'cor_curricunet': parse_old(t, rec)
    # filename-derived fallbacks and cross-check
    if not rec.get('subject'): rec['subject'] = fsub
    if not rec.get('number'): rec['number'] = fnum
    if rec.get('subject') and rec.get('number'):
        if fsub and fnum and (rec['subject'] != fsub or str(rec['number']).upper() != fnum.upper()):
            rec['gaps'].append('filename_says_%s_%s_but_content_says_%s_%s' % (fsub, fnum, rec['subject'], rec['number']))
    if not rec.get('effective_term'): rec['effective_term'] = rec['fn_effective']
    if rec['effective_term'] and rec['fn_effective'] and eff_ord(rec['effective_term']) != eff_ord(rec['fn_effective']):
        rec['gaps'].append('effective_term_differs_filename_%s_content_%s' % (rec['fn_effective'], rec['effective_term']))
    rec['course'] = ('%s %s' % (rec['subject'], str(rec['number']).upper())) if rec.get('subject') and rec.get('number') else None
    if not rec.get('title'):
        m = re.match(r'^(?:COR[\s_-]*)?[A-Z]{2,6}\s*[A-Z]?\d{1,4}(?:\.\d{1,2})?[A-Z]{0,3}[\s_-]*(?:COR)?[\s_-]*(.*?)[\s_-]*(?:COR\s*)?(?:AFR\s*)?[-\s]*Eff', os.path.splitext(name)[0])
        if m: rec['title_from_filename'] = m.group(1).strip(' _-')
    return rec

def completeness(rec):
    """0-100 score; see hand-over note for the rubric."""
    if rec['doc_type'] == 'no_text': return 30
    if rec['doc_type'] == 'other': return 35 if rec.get('course') else 30
    sc = 20
    if rec.get('description'): sc += 10
    if rec.get('units_min') is not None: sc += 15
    if rec['objectives']: sc += 20
    if rec['slos']: sc += 20
    if len(rec.get('content_text', '')) >= 40: sc += 5
    if any('filename_says' in g for g in rec['gaps']): sc -= 5
    return sc

# ---------------------------------------------------------------- main
def main():
    force = '--reextract' in sys.argv
    extract_all(force)
    files = sorted(p for p in glob.glob(os.path.join(ACTIVE, '**', '*'), recursive=True) if os.path.isfile(p))
    recs, index_files = [], []
    for p in files:
        if p.lower().endswith('.xlsx'):
            index_files.append(p); continue
        recs.append(parse_file(p))
    # ---- xlsx index (the two spreadsheets in the library root)
    import openpyxl
    idx = {}          # course -> dict from "Course Approval Dates (Active Courses 2021-2022)"
    allstat = collections.defaultdict(list)   # course -> list of (status, desc, cac) from the all-statuses checklist
    for p in index_files:
        wb = openpyxl.load_workbook(p, read_only=True, data_only=True)
        ws = wb.worksheets[0]
        rows = list(ws.iter_rows(values_only=True))
        hdr_i = next(i for i, r in enumerate(rows) if r and any(c in ('SUBJECT CODE',) for c in r))
        hdr = [str(c).strip() if c else '' for c in rows[hdr_i]]
        for r in rows[hdr_i + 1:]:
            d = dict(zip(hdr, r))
            sub, num = d.get('SUBJECT CODE'), d.get('COURSE NUMBER', d.get('COURSE #'))
            if not sub or num is None: continue
            if isinstance(num, float) and num == int(num): num = int(num)
            key = '%s %s' % (str(sub).strip(), str(num).strip().upper())
            fmt = lambda v: v.date().isoformat() if hasattr(v, 'date') else (str(v) if v else None)
            if 'Approval Dates' in os.path.basename(p):
                idx[key] = {'title': d.get('COURSE TITLE'), 'state_approval': fmt(d.get('STATE APPROVAL')), 'last_outline_rev': fmt(d.get('LAST OUTLINE REV')),
                            'effective': fmt(d.get('EFFECTIVE DATE')), 'status': d.get('COURSE STATUS'), 'cac_approval': fmt(d.get('CAC APPROVAL')), 'crs_id': d.get('CRS ID')}
            else:
                allstat[key].append({'status': d.get('COURSE STATUS'), 'cac': fmt(d.get('CAC APPROVAL')), 'title': d.get('COURSE TITLE')})
    # ---- group by course
    groups = collections.defaultdict(list)
    for r in recs:
        groups[r['course'] or ('UNKNOWN:' + r['file'])].append(r)
    DOC_RANK = {'cor_courseleaf': 3, 'cor_curricunet': 2, 'other': 1, 'no_text': 0}
    EXT_RANK = {'pdf': 2, 'docx': 1, 'doc': 0}
    def sortkey(r):
        cim_date = r.get('approval_date') if r.get('approval_date_source') == 'cim_last_approved' else ''
        return (DOC_RANK[r['doc_type']], eff_ord(r.get('effective_term')) or 0, cim_date or '', completeness(r),
                EXT_RANK.get(r['ext'], 0), r['file'])
    rows, file_rows = [], []
    unassigned = []
    for course, rs in sorted(groups.items()):
        if course.startswith('UNKNOWN:'):
            unassigned += rs
            continue
        # a real COR always beats a syllabus/other doc, then newest effective term, then newest approval, then completeness, then pdf
        rs.sort(key=sortkey, reverse=True)
        kept, sup = rs[0], rs[1:]
        gaps = list(kept['gaps'])
        conf = completeness(kept)
        idxrec = idx.get(course)
        if kept['doc_type'] == 'no_text':
            gaps.append('image_only_or_unreadable_pdf_no_text_layer')
        if kept['doc_type'] == 'other':
            gaps.append('kept_file_is_not_a_course_outline_of_record_format')
        if kept['doc_type'] in ('cor_courseleaf', 'cor_curricunet'):
            if not kept['slos']:
                gaps.append('no_SLOs_in_kept_outline' + ('_(word_version_omits_SLO_section)' if kept['ext'] in ('doc', 'docx') else ''))
            if not kept['objectives']: gaps.append('no_objectives_found')
            if kept.get('units_min') is None: gaps.append('no_units_found')
            if not kept.get('description'): gaps.append('no_description_found')
            if len(kept.get('content_text', '')) < 40: gaps.append('no_content_outline_found')
            if not kept.get('requisite_section_present'): gaps.append('requisite_section_not_found')
            if not kept.get('approval_date'):
                if idxrec and idxrec.get('cac_approval'):
                    kept['approval_date'], kept['approval_date_source'] = idxrec['cac_approval'], 'index_xlsx_cac_approval_2021'
                else:
                    gaps.append('no_approval_date')
        slo_alt = [s['file'] for s in sup if s['slos']]
        if not kept['slos'] and slo_alt: gaps.append('SLOs_exist_in_superseded_file')
        notes = []
        if sup and all(s['effective_term'] == kept['effective_term'] for s in sup):
            notes.append('all_superseded_files_have_same_effective_term_as_kept')
        if 'REMOVED' in kept['file_name'].upper(): gaps.append('filename_says_REMOVED')
        if '(WRONG)' in kept['file_name'].upper(): gaps.append('filename_says_WRONG')
        if kept.get('effective_term') and eff_ord(kept['effective_term']) and eff_ord(kept['effective_term']) > 20263:
            gaps.append('effective_term_in_future')
        if conf < 30: conf = 30
        row = {
            'course': course, 'subject': kept.get('subject'), 'number': kept.get('number'),
            'title': kept.get('title') or kept.get('title_from_filename') or (idxrec or {}).get('title'),
            'units_min': kept.get('units_min'), 'units_max': kept.get('units_max'),
            'hours_lecture': kept.get('hours_lecture_min'), 'hours_lab': kept.get('hours_lab_min'), 'hours_studio': kept.get('hours_studio_min'),
            'effective_term': kept.get('effective_term'), 'approval_date': kept.get('approval_date'), 'approval_date_source': kept.get('approval_date_source'),
            'credit_status': kept.get('credit_status'),
            'description': kept.get('description'),
            'slo_count': len(kept['slos']), 'slos': kept['slos'],
            'objective_count': len(kept['objectives']), 'objectives': kept['objectives'],
            'has_content_outline': len(kept.get('content_text', '')) >= 40,
            'prerequisites': kept['requisites'].get('Prerequisite'), 'corequisites': kept['requisites'].get('Corequisite') or kept['requisites'].get('Pre/Corequisite'),
            'advisory': kept['requisites'].get('Advisory'), 'limitation': kept['requisites'].get('Limitation'),
            'kept_file': kept['file'], 'kept_format': kept['doc_type'], 'kept_ext': kept['ext'],
            'image_only': bool(kept.get('image_only')),
            'superseded_count': len(sup), 'superseded_files': [s['file'] for s in sup],
            'superseded_detail': [{'file': s['file'], 'effective_term': s.get('effective_term'), 'approval_date': s.get('approval_date'), 'doc_type': s['doc_type']} for s in sup],
            'slo_file_in_superseded': slo_alt,
            'in_2021_active_index': course in idx,
            'index_title_2021': (idxrec or {}).get('title'), 'index_state_approval_2021': (idxrec or {}).get('state_approval'),
            'index_last_outline_rev_2021': (idxrec or {}).get('last_outline_rev'),
            'confidence': conf, 'gaps': gaps, 'notes': notes,
        }
        rows.append(row)
        for r in rs:
            file_rows.append({'file': r['file'], 'ext': r['ext'], 'doc_type': r['doc_type'], 'course': r['course'], 'effective_term': r.get('effective_term'),
                              'approval_date': r.get('approval_date'), 'text_chars': r['text_chars'], 'role': 'kept' if r is kept else 'superseded',
                              'kept_file_for_course': kept['file'], 'slo_count': len(r['slos']), 'objective_count': len(r['objectives']),
                              'file_gaps': ';'.join(r['gaps'])})
    for r in unassigned:
        file_rows.append({'file': r['file'], 'ext': r['ext'], 'doc_type': r['doc_type'], 'course': None, 'effective_term': None, 'approval_date': None,
                          'text_chars': r['text_chars'], 'role': 'unassigned_not_a_cor', 'kept_file_for_course': None, 'slo_count': 0, 'objective_count': 0, 'file_gaps': 'not a course outline; no course code found'})
    for p in index_files:
        file_rows.append({'file': disp(rel_of(p)), 'ext': 'xlsx', 'doc_type': 'index_spreadsheet', 'course': None, 'effective_term': None, 'approval_date': None,
                          'text_chars': 0, 'role': 'index', 'kept_file_for_course': None, 'slo_count': 0, 'objective_count': 0, 'file_gaps': ''})
    # ---- outputs
    cols = [c for c in rows[0].keys() if c not in ('slos', 'objectives', 'superseded_detail')]
    with open(os.path.join(HERE, 'mpc_cor.csv'), 'w', newline='') as f:
        w = csv.writer(f); w.writerow(cols + ['slos_joined', 'objectives_joined'])
        for r in rows:
            out = []
            for c in cols:
                v = r[c]
                out.append('; '.join(v) if isinstance(v, list) else v)
            out += [' | '.join(r['slos']), ' | '.join(r['objectives'])]
            w.writerow(out)
    json.dump(rows, open(os.path.join(HERE, 'mpc_cor.json'), 'w'), indent=1, ensure_ascii=False)
    with open(os.path.join(HERE, 'mpc_cor_files.csv'), 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(file_rows[0].keys())); w.writeheader(); w.writerows(file_rows)
    # ---- summary
    cc = collections.Counter(r['ext'] for r in recs); cc['xlsx'] = len(index_files)
    gapc = collections.Counter(g.split('_(')[0] if not g.startswith(('filename_says', 'effective_term_differs')) else g.split('_')[0] + '_' + g.split('_')[1] for r in rows for g in r['gaps'])
    bands = collections.Counter()
    for r in rows:
        c = r['confidence']; bands['90-100' if c >= 90 else '75-89' if c >= 75 else '60-74' if c >= 60 else '40-59' if c >= 40 else '30-39'] += 1
    summ = {
        'files_by_type': dict(cc), 'files_total': sum(cc.values()), 'cor_files_parsed': len(recs),
        'files_by_format': dict(collections.Counter(r['doc_type'] for r in recs)),
        'courses': len(rows), 'subjects': len(set(r['subject'] for r in rows if r['subject'])),
        'courses_per_subject': dict(sorted(collections.Counter(str(r['subject']) for r in rows).items())),
        'courses_with_slos': sum(1 for r in rows if r['slo_count']), 'courses_with_slos_in_any_file': sum(1 for r in rows if r['slo_count'] or r['slo_file_in_superseded']),
        'courses_with_objectives': sum(1 for r in rows if r['objective_count']),
        'courses_with_units': sum(1 for r in rows if r['units_min'] is not None),
        'courses_with_description': sum(1 for r in rows if r['description']),
        'courses_with_content_outline': sum(1 for r in rows if r['has_content_outline']),
        'courses_with_prerequisite': sum(1 for r in rows if r['prerequisites']),
        'courses_with_approval_date': sum(1 for r in rows if r['approval_date']),
        'image_only_pdfs': sum(1 for r in recs if r.get('image_only')),
        'courses_with_superseded': sum(1 for r in rows if r['superseded_count']), 'superseded_files': sum(r['superseded_count'] for r in rows),
        'unassigned_non_cor_files': [r['file'] for r in unassigned], 'confidence_bands': dict(bands), 'confidence_mean': round(sum(r['confidence'] for r in rows) / len(rows), 1),
        'confidence_exact': dict(sorted(collections.Counter(r['confidence'] for r in rows).items())),
        'gaps': dict(gapc.most_common()),
        'kept_by_ext': dict(collections.Counter(r['kept_ext'] for r in rows)),
        'kept_by_format': dict(collections.Counter(r['kept_format'] for r in rows)),
        'index_active_2021_courses': len(idx), 'index_active_courses_with_a_file': sum(1 for k in idx if k in {r['course'] for r in rows}),
        'courses_not_in_2021_index': sum(1 for r in rows if not r['in_2021_active_index']),
        'index_active_without_file': sorted(k for k in idx if k not in {r['course'] for r in rows}),
    }
    # ---- comparison with the MPC "Active-program" proxy list (July COCI file, 1,009 courses), if present on this box
    proxy = os.path.join(HERE, '..', 'no_source_shortcuts', 'active_monterey.json')
    cb = os.path.join(HERE, '..', 'no_source_shortcuts', 'cb_eight.csv')
    keyed = {re.sub(r'[\s.]+', '', r['course']).upper(): r for r in rows}   # COCI codes drop spaces and decimal points
    if os.path.exists(proxy):
        pl = json.load(open(proxy))
        cmp_rows = []
        for ccc, code in sorted(pl.items(), key=lambda kv: kv[1]):
            k = re.sub(r'[\s.]+', '', code).upper()
            r = keyed.get(k)
            cmp_rows.append({'ccc_id': ccc, 'proxy_code': code, 'matched': bool(r), 'course': r['course'] if r else None,
                             'has_slos': bool(r and r['slo_count']), 'has_objectives': bool(r and r['objective_count']),
                             'confidence': r['confidence'] if r else None, 'kept_file': r['kept_file'] if r else None})
        with open(os.path.join(HERE, 'mpc_cor_vs_proxy_stuck_list.csv'), 'w', newline='') as f:
            w = csv.DictWriter(f, fieldnames=list(cmp_rows[0].keys())); w.writeheader(); w.writerows(cmp_rows)
        proxy_keys = {re.sub(r'[\s.]+', '', c).upper() for c in pl.values()}
        summ['proxy_list_courses'] = len(pl)
        summ['proxy_matched'] = sum(1 for c in cmp_rows if c['matched'])
        summ['proxy_matched_with_slos'] = sum(1 for c in cmp_rows if c['has_slos'])
        summ['proxy_matched_with_objectives'] = sum(1 for c in cmp_rows if c['has_objectives'])
        summ['proxy_matched_conf_ge_85'] = sum(1 for c in cmp_rows if c['matched'] and c['confidence'] >= 85)
        summ['proxy_unmatched_codes'] = [c['proxy_code'] for c in cmp_rows if not c['matched']]
        summ['cor_courses_not_in_proxy'] = sum(1 for k in keyed if k not in proxy_keys)
    if os.path.exists(cb):
        codes = set()
        for line in csv.reader(open(cb, errors='ignore')):
            if line and line[0].startswith('MONTEREY PENINSULA'):
                codes.add(re.sub(r'[\s.]+', '', line[3]).upper())
        summ['coci_monterey_codes'] = len(codes)
        summ['coci_monterey_matched'] = sum(1 for c in codes if c in keyed)
    json.dump(summ, open(os.path.join(HERE, 'mpc_cor_summary.json'), 'w'), indent=1)
    print(json.dumps({k: v for k, v in summ.items() if k not in ('courses_per_subject', 'index_active_without_file')}, indent=1))

if __name__ == '__main__':
    main()
