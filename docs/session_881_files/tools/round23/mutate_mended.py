"""Each clause of mended() turns red on the fault it stands for (nothing is written in the repository)."""
import copy, io, contextlib, json, os, subprocess, sys
sys.dont_write_bytecode = True
os.chdir('/tmp/claude-0/s/191517059510/scratchpad/elumen2')
sys.path.insert(0, '/tmp/claude-0/s/191517059510/scratchpad/elumen2/tests')
import missing_records_s880w_test as T
RA = T.RA; real = T.read; checked = RA.check
MAN = real(os.path.join(RA.COLLEGE_DIR, RA.OWN_ENTRY + '.json'))
old = {r['control_number']: json.loads(subprocess.run(['git', 'cat-file', 'blob', r['before']['blob']], capture_output=True).stdout) for r in MAN['colleges']['las_positas']['records']}
def with_(path_end, change):
    def r(p):
        d = real(p)
        if str(p).endswith(path_end):
            d = copy.deepcopy(d); d = change(d) or d
        return d
    return r
def go(label, reader=None, check=None):
    T.read = reader or real; RA.check = check or checked; out = io.StringIO()
    try:
        with contextlib.redirect_stdout(out):
            code = T.mended()
    except Exception as e:
        code, out = 'raises ' + type(e).__name__, out
    T.read = real; RA.check = checked
    print('RED  ' if code else 'BLIND', label, '|', [x[6:110] for x in out.getvalue().splitlines() if x.startswith('FAIL')])
row = lambda d, i: d['colleges']['las_positas']['records'][i]
go('nothing changed (must be blind)')
go('the earlier record back', with_('las_positas/records/39074.json', lambda d: old['39074']))
go('the other earlier record back', with_('las_positas/records/45735.json', lambda d: old['45735']))
def a(d): d['mended']['39074']['lines'] = ['Occupational Safety and Health, Certificate of Achievement (CA)'] + d['mended']['39074']['lines'][1:]
go("an entry with another program's name", with_('s880w_pages.json', a))
def b(d): d['mended']['45735']['pages'][0]['url'] += '1'
go('a page of another address', with_('s880w_pages.json', b))
def c(d): row(d, 0)['before']['courses'] = 4
go('another number of courses than before', with_('own_entry.json', c))
def e(d): row(d, 1)['another_programs'] = []
go('an outcome lost without a word', with_('own_entry.json', e))
def f(d): row(d, 1)['another_programs'].append('Another.')
go("an outcome called another's that stands in no such record", with_('own_entry.json', f))
def g(d): row(d, 0)['before']['source_url'] = 'https://example.org/'
go('an earlier record that cited some other page', with_('own_entry.json', g))
def h(d): row(d, 1)['before']['sha256'] = '0' * 64
go('another file under the undo', with_('own_entry.json', h))
def i(d): d['colleges']['las_positas']['extracted_run'] = '38984747530'
go('a run other records carry', with_('own_entry.json', i))
def j(d): d['colleges']['las_positas']['reread'] = d['colleges']['las_positas']['reread'].replace('52715673163', '52711273803')
go('a line with another run', with_('own_entry.json', j))
def k(d): d['programs'] = 3
go('a manifest that counts another program', with_('own_entry.json', k))
go('a record that differs from its manifest', check=lambda p: ['las_positas 39074: the filed record differs from the manifest'])
def l(d): d['score']['pass'] = False
go('a score the scorer does not give', with_('las_positas/records/39074.json', l))
