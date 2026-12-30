import csv,gzip,io,collections
import common as K
n=[];
with gzip.open(K.REPO+'kb/reference/coci_program_course_file.csv.gz','rt',encoding='utf-8',errors='replace') as f:
    r=csv.reader(f); h=next(r); print(h)
    for x in r:
        if any(v.strip().lstrip('0')=='45253' for v in x[:6]): n.append(x)
print(len(n)); print(n[:2])
