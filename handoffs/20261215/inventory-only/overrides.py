MATCH = {
 # Canada
 **{c:'local A.A./A.S. page printed in 2026-27 catalog and not yet loaded' for c in '05707 05711 05715 05719 05725 05729 05733 05734 05737'.split()},
 '05789':'local A.S. page printed, not loaded','09103':'local A.A. page printed, not loaded',
 '21925':'renamed: catalog prints "Computer Science Applications and Development" certificate','21963':'likely renamed: catalog prints a "CAD/Drafting Technology" Certificate of Achievement page not yet loaded',
 **{c:'Foothill prints a local A.A./A.S. page not yet loaded' for c in '06044 06057 06086 06097 06099 06100 19484'.split()},
 **{c:'Sierra prints the department award heading "AA or AS Degree"; this award is printed and not yet loaded' for c in '04292 10861 04302 04303 04308 10839 13871'.split()},
 **{c:'renamed: catalog prints "Mechanical Computer Aided Design and Drafting", formerly "Drafting and Engineering Support - Mechanical/Civil"' for c in '10509 10836 21575'.split()},
 '03123':'Pasadena prints the A.S. page, not yet loaded','14689':'Pasadena prints the A.S. page, not yet loaded','43088':'Pasadena prints the A.S. page, not yet loaded','22595':'Pasadena prints the certificate on the same page, not yet loaded','19245':'Pasadena prints the Music A.A., not yet loaded',
 '08159':'Business Administration A.A. page printed (page currently cited by record 08156)','19319':'Liberal Arts SBS A.A. page printed, not loaded','33655':'Journalism A.A.-T page printed, not loaded','38018':'SWHS A.A.-T page printed, not loaded',
 '18615':'renamed Interdisciplinary Studies option printed','18682':'renamed Interdisciplinary Studies option printed (two COCI listings for one page)','18683':'renamed Interdisciplinary Studies option printed (two COCI listings for one page)','18827':'renamed Interdisciplinary Studies option printed',
 '03396':'renamed: catalog prints "Nursing, Registered, Occupational or Transfer"','34012':'catalog prints a bachelor\'s degree in the same award line','08267':'plan code E008267C printed in the catalog',
 '02533':'local "Administration of Justice, AA" heading printed','02529':'local "Physics, AS" heading printed','02540':'local "Geography, AS" heading printed',
}
LISTED = {'19205':'same program already loaded as 19206','32010':'catalog prints "Physics for Transfer 2.0", already loaded as 46074','10848':'combined "AA or AS" page already loaded under the sibling control number','10863':'combined "AA or AS" page already loaded under the sibling control number','10870':'combined "AA or AS" page already loaded under the sibling control number','10794':'combined "AA or AS" page already loaded as 04271','10806':'combined "AA or AS" page already loaded as 08307','05700':'loaded as 43514 from the same page','24043':'duplicate of the loaded 31101','30909':'catalog prints the 2.0 version, loaded as 46387','31683':'catalog prints the 2.0 version, loaded as 46516'}
NEEDS = {
 '17363':'COCI has a Certificate of Achievement; the catalog prints a Certificate of Specialization (unit check)',
 '19862':'Real Estate printed only as an option list','15253':'Digital Arts option list only','15255':'Digital Arts option list only',
 '33408':'possible old name of "Child Care Provider"','33409':'possible old name of "Child Care Provider"','33559':'possible old name of Medical/Legal Translation and Interpretation','33696':'possible old name of Medical/Legal Translation and Interpretation',
 '22640':'possible renamed Fashion program','41034':'possible renamed Yoga program','03163':'possible old name of Wildland Fire Technology','22652':'possible old name of Wildland Fire Technology',
 '24173':'Cabling and Wiring levels vs a combined certificate','24370':'Cabling and Wiring levels vs a combined certificate','31598':'Adult High School Diploma printed in a different form','24400':'CNA printed under another award','24248':'Landscape Design and Construction possible rename',
 '12336':'candidate "University Studies - X (AA)" pages; unclear which option','21391':'Vascular Technology certificate may sit under Cardiovascular Technology',
 '07963':'catalog lists "Administrative Office Specialist (formerly Business Information Worker)"; the "IT:" prefix leaves it unclear','21537':'same as 07963 (certificate)','15307':'catalog lists "Innovation and Entrepreneurship" (formerly Business Entrepreneurship / Interdisciplinary Entrepreneurship); award mapping unclear',
}
