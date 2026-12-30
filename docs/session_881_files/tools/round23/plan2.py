"""The first read of Moreno Valley, American River, Compton and Reedley: two curriQunet catalogs' own lists with the entries the files on hand already name, and two PDF catalogs whole."""
import json, re
from planlib import *
SRC = '/tmp/claude-0/s/191517059510/scratchpad/elumen2/kb/program_requirements_college/%s/sources.json'

# ------------------------------------------------------------ Moreno Valley College: curriQunet, catalog 115, on its district's site
nav, pg, top, view = cq('https://rccd.curriqunet.com/', 'https://rccd.curriqunet.com/catalog/alias/mvc-catalog/iq/', 115)
write('moreno_valley_missing_programs_s880.json', dict(BASE, **{
    '_readme': intro('Moreno Valley College', 5, "The 2026-2027 catalog is a curriQunet site (catalog 115) on the district's host. This read prints the catalogs the site lists, the catalog's sections, the whole list of degrees and certificates, "
                     "and the entries nearest to three of these programs, whose headings name two awards at once. The list also says whether the catalog still prints the two general education certificates."),
    'college': 'Moreno Valley College', 'questions': ask('index', 'own_page', 'edition'), 'keywords': [NO_STAFF],
    'outside_hosts': {'curriqunet.com': "Moreno Valley College (rccd.curriqunet.com): the college's own 2026-2027 catalog, served on its catalog vendor's domain"}, 'pages':
        top + [nav(4702, "the section the programs' list stands under"), nav(4731, 'every degree and certificate, with its number'),
               view('4702/4731/4494', 'Dental Hygiene A.S. (30139)'),
               view('4702/4731/4521', 'Fire Service Leadership (37431), a page headed with a degree and a certificate'),
               view('4702/4731/4459', 'Administration of Justice/Law Enforcement Basic Peace Officer Modular Academy (38874), a page headed with a degree and a certificate'),
               page('https://rccd.curriqunet.com/catalog/alias/mvc-catalog/iq/6375', "the catalog's page of addenda", 'edition', links=r'addend|\.pdf', links_cap=60)]}))

# ------------------------------------------------------------ American River College: one PDF, the copy filed by hand
meta = json.load(open('/tmp/claude-0/s/191517059510/scratchpad/elumen2/kb/hand_filed_catalogs/american_river.json'))
write('american_river_missing_programs_s880.json', {
    '_readme': intro('American River College', 4, "The catalog is one PDF of 1,001 pages. This reads the copy filed by hand (kb/hand_filed_catalogs/american_river.json), the file every record of the college was read from, and prints it line for "
                     "line, so each program is judged against the whole text and against a program printed under a new title."),
    'college': 'American River College', 'questions': ask('own_page'), 'keywords': ['\\S'], 'stop_on_refusal': True, 'pdf_span': [1, 1000], 'pdf_page_cap': 1000, 'pdf_unfolded': True,
    'pages': [{'answers': ['own_page'], 'url': meta['copy_url'], 'hand_filed': True, 'why': 'the 2026-2027 catalog, whole, from the copy filed by hand'}]})

# ------------------------------------------------------------ Compton College: one PDF
K = 'https://www.compton.edu/academics/docs/2026-2027_Compton-College-Catalog.pdf'
write('compton_missing_programs_s880.json', {
    '_readme': intro('Compton College', 4, "The 2026-2027 catalog is one PDF of 263 pages. This read prints it line for line, so each program is judged against the whole text and against a program printed under a new title. A page that holds an "
                     "address or a list of staff is left out."),
    'college': 'Compton College', 'questions': ask('own_page'), 'keywords': [NO_STAFF], 'stop_on_refusal': True, 'pdf_span': [1, 400], 'pdf_page_cap': 400, 'pdf_unfolded': True,
    'pages': [{'answers': ['own_page'], 'url': K, 'why': 'the catalog, whole'}]})

# ------------------------------------------------------------ Reedley College: curriQunet, catalog 23
nav, pg, top, view = cq('https://reedley.curriqunet.com/', 'https://reedley.curriqunet.com/catalog/alias/2026-2027-catalog/iq/', 23)
sections = {}
for r in json.load(open(SRC % 'reedley')):
    m = re.search(r'/iq/3101/(\d+)/(\d+)$', (r.get('source') or {}).get('url') or '')
    if m:
        sections.setdefault(int(m.group(1)), []).append(r['title'])
write('reedley_missing_programs_s880.json', dict(BASE, **{
    '_readme': intro('Reedley College', 4, "The 2026-2027 catalog is a curriQunet site (catalog 23). This read prints the catalogs the site lists, the catalog's sections, its departments and each department's own list of degrees and "
                     "certificates, and the entry nearest to Leadership Development. The next plan reads the entries the lists name."),
    'college': 'Reedley College', 'questions': ask('index', 'own_page'), 'keywords': [NO_STAFF],
    'outside_hosts': {'curriqunet.com': "Reedley College (reedley.curriqunet.com): the college's own 2026-2027 catalog, served on its catalog vendor's domain"}, 'pages':
        top + [nav(3100, "the section of requirements"), nav(3101, 'the departments, with their numbers')]
            + [nav(n, "a department's degrees and certificates: %s" % t[0]) for n, t in sorted(sections.items())]
            + [view('3101/3529/3339', 'the entry whose title is nearest to Leadership Development, noncredit (43594)')]}))
