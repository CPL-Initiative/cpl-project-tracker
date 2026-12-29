-- declared-rows: public.course_outcomes 81
-- El Camino College: 79 rows filed under a broken course code, such as "* Course Number:* 254", leave, for the newer read of the same outline stands under
-- the right code. The two rows of The Solar System take their code, ASTR 20, with the marks the same read gave a course whose code it could read (S880).
-- "Fix a wrong rule at its source" (CLAUDE.md): the read of 2026-12-10 took a printed label for the course code; #5773's read of the same outlines names each course.
-- Built from the committed read kb/course_outcomes/grok_el_camino/read_20261210194601_p1of1.json, which holds the text of all 81 rows, and proved against the live rows
-- of 2026-12-29 20:02 UTC: md5 of id:fingerprint 16aaeaa155b2ef2531c11eb786ac228c; md5 of every other column but the load time d118bbd60605a59b6e56768b12c426c2.
-- The guard: each row is found by id, must hold the list as it was read and carry no mapping. All 81 rows or nothing is written.
-- Privacy (Rule 10 a3): published course outline text; no student or staff detail.
-- RECEIPT: kb/migrations/2026-12-29_s880_el_camino_codes_receipt.json
-- ROLLBACK: kb/migrations/2026-12-29_s880_el_camino_codes_rollback.sql

with gone(id, fp) as (values   -- the rows whose outline stands under the right code
  (141124, '52acfafdff1c86dda2fb2bd9e1f69846'),
  (141125, '378e9df81fadd6c88f7cfd5131b69233'),
  (141154, '02f3e5b5f04b4217e32e6cbf3fbae3c4'),
  (141178, '19eecd1ea53a214a904b00cd6bf2065b'),
  (141179, '22810a0f9a764079900dce4b9133e118'),
  (141180, '72de06d35875341e28518625a47fb2f2'),
  (141181, '8b16b198f7fd84003f79421d9ab5f3b2'),
  (141318, 'f4fb96ff96a4952f81d856701f620177'),
  (141319, 'adc0cf966dfbb6bca1b6aea43580d71e'),
  (141320, 'fad3444c2a2841b4dedd34bc16133198'),
  (141321, 'b5b514fc475ad1a8de6e271df6133631'),
  (141608, '02b0a0e98748a34f381e178af7046f82'),
  (141609, 'ffe9ac796e1559b5367057e89ba3c491'),
  (141610, '1f058f05aae90e77c49795f52ca60658'),
  (141611, 'a780d578b619e38da272a7fc05bb5fff'),
  (141612, '36225865bba5095f47d1f8cfd5cb3f99'),
  (141613, '3b4564aa812b7bcf7c5a2308386b84b9'),
  (141614, '7f2b308d499ea5e9d5e07bf9281d4552'),
  (141615, 'ede49f85aceebe283573592e7efb9a24'),
  (141672, '3a91ff6e05accc770931119ecb3f4790'),
  (141673, '87f183429a675f176cc462d012fff918'),
  (141680, 'fee327bb722774ef39e8cb34f861a32a'),
  (141681, '1297d40cec8ced630567a84f2769994b'),
  (141893, '2adcd460c9d203cd8e17952cebfe75df'),
  (141894, '21cf5aa5ff106cfabf2968fd58b5dddf'),
  (141895, 'b7cc4e21f4290c004a5d107fd83c5aef'),
  (141896, '1da17dda808b79d4e9d66468c5f0966a'),
  (141897, '99910348f5f4549a5a2cf05e90faa5d6'),
  (141898, 'ca22d03d5c36c597e3320c132a517a2f'),
  (141899, '802aadda9f3a9f154fc62e18536afb32'),
  (141900, 'a26de99492707efb407917e737e65dac'),
  (141903, '4c5eed46ae57c03876313757ca49d734'),
  (141904, '91d04596bf2c98ba01392605dd4feaa8'),
  (141905, '4aa79e7f475685bb080985b6a5cdcee1'),
  (141906, '8784ec8ff1e61eaa60b95881367818e3'),
  (141907, '95da9b7cafdfc5118c51a0d1b3c05d22'),
  (141908, '28c5c4e364533e97c8f0920aa0b6f159'),
  (141911, 'ec884417526a891cc43417e261549ad6'),
  (141912, '32e7a598de11bd879d49b7dd0d27cbb6'),
  (141913, 'fbc90e6889e2c50014bc8864a942a7e2'),
  (141914, 'f1de16198e900aea322d234f6241881e'),
  (141915, '357ee812a403d78f6e9581e544f03b5c'),
  (141916, 'd6e985ce46eba87dbfab778c7dd63748'),
  (141917, '63487abff8a84b113577b489c1146666'),
  (141918, '4f6ee699f7a80448494d9262ad5670e1'),
  (141919, 'a9d2b70483679cdd2349c21158b3b676'),
  (141920, 'cdf6e25a71e5505d8b2fc13b4e3d810d'),
  (141921, 'd764e351291fbe51a339a650e00181b5'),
  (141922, 'f0ec5cab0a76f4ccae973b6af2c161a8'),
  (141923, '6f149e72b897c6dc060b1f5e9d6b54f7'),
  (141924, '5972d2b9892df25e0cf90a2e1d6b618f'),
  (141927, 'b3136b79ab1de7ad652a100c93ead2c0'),
  (141928, '6c3a56c739ae511547143e23b4c38168'),
  (141929, '560360ff3b3bb91b2dac907bb5ae536a'),
  (141930, 'f44302b016bab6fbe6e43ffd72ee6078'),
  (141933, 'bd20ce8e79042029192984245ef03d92'),
  (141934, '21a221e701f967fb41e324a296e4defb'),
  (141935, '4eb1134d8cd08e09b8fe7457068c8a30'),
  (141936, '5f5f8fd6bcfca9c9980da8e6b621b77f'),
  (141937, '37f364b3a5ab0e697e94cbea98583a57'),
  (141938, 'e7b0e3d1831be460a05db1d4bce870e1'),
  (141950, '3abbc0dbc0c6ff40b4654468c97e6016'),
  (141951, 'e03ee8480617fcdccafe464896b8d666'),
  (141964, '9986f35bdcdb887e9b8fcb296ea1905f'),
  (141965, '301562e1eaef372d75a68c48ba5c56c3'),
  (141966, '0b700340830dc6cb560d8a48ebf9a25c'),
  (141967, '36861c19e3bdc252aacfec06a744b660'),
  (141968, 'c21585cbfb09bfe9b48d865e883c9889'),
  (141969, '36861c19e3bdc252aacfec06a744b660'),
  (142214, '1a6d15264c09be66bddf22bfd1f8f8a2'),
  (142215, '73b375a33e02077239f293a4ea7d7f0d'),
  (142224, '0cb2c93603a63cd9b5ef98135e7dd6c7'),
  (142225, '7098ec8f99eac1213eb8c20d341ac074'),
  (142226, 'abc2afa96e18925767a6563dafaa79c8'),
  (142227, 'f060f66ba595b420886313891d07c19c'),
  (142228, '09b01aa0bf7c93318887258485274a8d'),
  (142229, '28f5e09aaedde703b31de382ba24eb87'),
  (142230, 'ac1472955358e27ade1a4f02d35a6492'),
  (142231, '527c29852056553f1188cbcab93773f4')
), code(id, fp) as (values   -- The Solar System, printed in the outline ASTR 20
  (141176, '5a04759c5fe7e4c7032f2a0e42a400bd'),
  (141177, 'e397ff32720bb282169f0f32f7efbea2')
), moving as (
  select o.id from gone g join public.course_outcomes o on o.id = g.id
  where o.college = 'El Camino College' and o.fingerprint = g.fp and md5(o.outcomes::text) = g.fp and o.maps_to is null
    and (select count(*) from public.course_outcomes t where t.college = o.college and t.source_url = o.source_url and t.kind = o.kind
         and t.id <> o.id and t.course_code !~ 'Course Number|^\*') = 1
), target as (
  select o.id from code c join public.course_outcomes o on o.id = c.id
  where o.college = 'El Camino College' and o.fingerprint = c.fp and md5(o.outcomes::text) = c.fp and o.maps_to is null
    and o.course_code = '*' and o.course_title = '* The Solar System' and strpos(o.source_url, '/nats/docs/ASTR%2020_COR%20Spring%202021.pdf') > 0
    and not exists (select 1 from public.course_outcomes t where t.college = o.college and t.course_code = 'ASTR 20' and t.kind = o.kind)
), guard as (
  select t.n as coded, m.n as moving, t.n = 2 and m.n = 79 as ok
  from (select count(*) as n from target) t, (select count(*) as n from moving) m
), changed as (
  update public.course_outcomes o set course_code = 'ASTR 20', course_title = 'The Solar System', confidence = 70, flags = array['control_number_absent','source_elcamino_cor_pdf']::text[]
    from target t, guard g where g.ok and o.id = t.id
  returning o.id
), moved as (
  delete from public.course_outcomes o using moving m, guard g where g.ok and o.id = m.id
  returning o.id
)
select case when g.ok then jsonb_build_object('updated', (select count(*) from changed), 'deleted', (select count(*) from moved))
            else ('refused by the guard: ' || g.coded || ' of 2 and ' || g.moving || ' of 79 rows stand as they were read')::int::text::jsonb end as result
from guard g;
