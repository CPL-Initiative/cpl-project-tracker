import q5b as Q, common as K, sys
P=lambda s,p,n: Q.page(s,p,n)[0]
for slug,part,n,a,z in (('los_angeles_valley','Catalog%202026-2027.pdf',112,0,30),('los_angeles_valley','Catalog%202026-2027.pdf',108,84,118),('porterville','FINAL_JUNE_1_2026',91,0,14),('porterville','FINAL_JUNE_1_2026',90,96,110),('porterville','FINAL_JUNE_1_2026',100,0,14),('porterville','FINAL_JUNE_1_2026',99,96,110)):
    try: t=P(slug,part,n)
    except IndexError: print(slug,n,'not held'); continue
    print('=====',slug,n); print('\n'.join('   '+x[:150] for x in t[a:z]))
