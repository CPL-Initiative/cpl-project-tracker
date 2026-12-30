"""Print the lines each record rests on, for writing the readers of the words test."""
import importlib, sys
import common as K
from stage import done
want = sys.argv[1].split(',')
for slug, name in done():
    if slug not in want and name not in want: continue
    M = importlib.import_module(name)
    for cn in sorted(M.RECORD):
        if len(sys.argv) > 2 and sys.argv[2] and cn not in sys.argv[2].split(','): continue
        print('=====', slug, cn, len(M.TEXT[cn]))
        for i, x in enumerate(M.TEXT[cn]): print(i, repr(x)[:int(sys.argv[3]) if len(sys.argv) > 3 else 200])
