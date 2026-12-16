import sys
sys.path.insert(0,'/workspace/programs/fixit_next')
from stage_common import *
URL='https://www.elac.edu/sites/elac.edu/files/2026-08/ELAC%20General%20Catalog%202026%202027.pdf#page=302'
def c(code,u,alts=()):
    return {'code':code,'units':u,'units_max':None,'alternatives':[{'code':a,'units':None,'units_max':None} for a in alts],'catalog_addition':False}
def parse():
    b1=new_block('Program prerequisites (24-26 units): Anatomy/Physiology','all')
    a=c('ANATOMY 001',4); a['alternatives']=[{'code':'BIOLOGY 020','units':8,'units_max':None}]
    p=c('PHYSIOL 001',4)
    b1['courses']=[a,p]
    b2=new_block('Program prerequisites: statistics or math, one of','choose_courses',1)
    b2['courses']=[c('STAT C1000',4,['STAT C1000E','MATH 245'])]
    b2['courses'][0]['alternatives'].append({'code':'Higher level MATH (minimum 3 semester units)','units':3,'units_max':None})
    b3=new_block('Program prerequisites: English, one of','choose_courses',1)
    b3['courses']=[c('ENGL C1000',3,['ENGLISH 101Z','E.S.L. 110'])]
    b4=new_block('Program prerequisites: microbiology and psychology','all')
    b4['courses']=[c('MICRO 020',4),c('PSYC C1000',3),c('PSYCH 041',3)]
    b5=new_block('Core required courses','all')
    b5['courses']=[c('COMM C1000',3),c('SOC 001',3),c('NURSING 267',5.5),c('NURSING 268',3.5),c('NURSING 269',5.5),c('NURSING 271',4),c('NURSING 270',4),c('NURSING 272',5.5),c('NURSING 274',1)]
    outs=['Make reasonable clinical judgments by integrating the nursing process and evidence-based practice by promoting health of individuals.',
          'Incorporate the Nursing Process, Eric Erikson\u2019s Developmental Theory, and Maslow\u2019s Hierarchy of Needs, the graduate nurse will care for patients, families and significant others.']
    rec={'program':program('Licensed Vocational Nurse to Registered Nurse, Associate in Science Degree (E008267C)',(29,29),outs),'blocks':[b1,b2,b3,b4,b5]}
    text='Licensed Vocational Nurse to Registered Nurse, Associate in Science Degree (E008267C)\nPROGRAM PREREQUISITES 24-26\nCORE REQUIRED COURSES\nTOTAL UNITS REQUIRED FOR MAJOR: 29\nLACCD GENERAL EDUCATION: AREA 3, AND 6 6\nTotal 65-67'
    notes=['read by hand from the owner-uploaded 2026-27 catalog PDF, pages 302-303 (two columns read separately); the page prints "TOTAL UNITS REQUIRED FOR MAJOR: 29" and a degree total of 65-67 including prerequisites and general education',
           'the Anatomy 001 + Physiology 001 pair (or Biology 020) is recorded as Anatomy 001 with Biology 020 as its alternative; Physiology 001 is listed as required alongside Anatomy 001']
    return rec,text,'Licensed Vocational Nurse to Registered Nurse, Associate in Science Degree (E008267C)',(29,29),notes
