# Are the "missing" numbers in the spreadsheet itself, or only off our cards? And in the MIS course file?
import json,re,csv,collections,sys,time
S='/tmp/claude-0/s/191517059510/scratchpad/'; R=S+'links/kb/reference/'
key=lambda n: re.sub(r'^CCC0*','',str(n or '').strip())
miss=json.load(open(S+'nocard/missing.json')); want={n for m in miss.values() for n in m}
import openpyxl
t=time.time(); wb=openpyxl.load_workbook(R+'coci_course_list.xlsx',read_only=True); ws=wb.worksheets[0]; it=ws.iter_rows(values_only=True); h=list(next(it)); print(ws.title,h)
ix={k:i for i,k in enumerate(h)}; X={}; n=0
for r in it:
    n+=1; X[key(r[ix['CourseControlNumber']])]=[r[ix['College']],str(r[ix['Subject']] or '')+' '+str(r[ix['Course_Number']] or ''),r[ix['CourseTitle']],r[ix['UnitValue']],r[ix['CreditType']],r[ix['TopCode']],r[ix['CIDNumber']],r[ix['CommonCourseNumber']]]
print('rows',n,'distinct numbers',len(X),round(time.time()-t),'s'); json.dump(X,open(S+'nocard/sheet.json','w'))
inn={k for k in want if k in X}; print('of',len(want),'numbers off our cards, in the spreadsheet itself',len(inn)); print([ (k,X[k][:4]) for k in list(inn)[:6]])
with open(R+'cb_course_basic_fall2025.csv',encoding='utf-8',errors='replace',newline='') as f:
    r=csv.DictReader(f); print(r.fieldnames); M={}
    c=[k for k in r.fieldnames if 'CONTROL' in k.upper()][0]
    for row in r: M[key(row[c])]=row
print('MIS file rows',len(M),'| of the wanted, in it',sum(1 for k in want if k in M)); k=next(iter(k for k in want if k in M),None); print(M.get(k))
