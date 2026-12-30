import re
import made as M
for u, p in M.PAGES.items():
    s = '\n'.join(p['lines'])
    got = sorted(set(re.findall(r'(?:Agriculture Business|Agricultur\w* Business|Instrumental)[^"<\\\n]{0,70}', s)))
    if got: print(M.RUN_OF[u], u[-90:], got[:8])
