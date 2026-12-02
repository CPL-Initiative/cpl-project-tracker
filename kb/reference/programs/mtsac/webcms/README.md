# Mt. SAC WebCMS programs-of-study extract

Source: Pedro, Mt. SAC WebCMS extract, provided 2026-12-02 at Sam's request.

File: `20261202_MtSACOfficialPOS.json`, committed byte-for-byte (`.gitattributes` marks it `-text`, so its CRLF line
endings stay). sha256 `38122f19772d2f07454191c9d37c8f90c52a02b77ebb9f0bbc834eba984fd861`, 873,932 bytes, 293 rows.

One row per program and award; no course lists; SP00 repeats across awards; _CIPCode unreliable.

Every record carries the key `_TopCode` twice with the same value; a reader keeps the last. The converter is
`kb/_program_webcms_extract.py`, which writes the add-only load
`kb/migrations/2026-12-02_s765_mtsac_webcms_pos_load.sql` into `public.program_webcms_extract` and its receipt beside
it (COBIx's load note, 2026-12-02).
