# MAP Tech Showcase film

A 4:25 autoplay film for a Chancellor's Office technology showcase, built from Malone's handoff brief of 2026-12-07: student discovery, local college action, faculty-built credit, statewide reuse, measurable outcomes, data-guided next steps. Ten scenes; captions are burned in, so it reads with the sound off.

The MP4s are deliverables and are never committed (`out/` is ignored); they go to the team's SharePoint Drafts folder by hand.

## Files

- `narration.json`: the script, the voice, and the spellings the voice reads (`say`). `narrate.py` reads each scene once in ElevenLabs (premade voice Sarah, `eleven_multilingual_v2`), keeps the clips and their character timings in `voice/`, and writes `narration.mp3` and `narration_layout.json` (scene spans and caption times). `narrate.py --check` fails when a clip was read from other text.
- `capture.cjs`: captures the public pages at 2x into `shots/` (the PNGs are ignored; `crops/` holds what the film shows), with the position of each feature a scene rings (`shots/meta.json`). Public pages only; nothing is signed in to, submitted or uploaded.
- `facts.json`: every figure a tag shows, with its source and date. Read from the pages at capture.
- `build.py`: crops the captures to the regions shown, masks the two email addresses, makes the QR code, writes `film.html` from `film.src.html`.
- `film.src.html`: the film. Each scene draws itself from the time alone; reveals are pinned to caption start times (`o.c[i]`).
- `render.sh`: frames through `render.cjs` (four at once), the bed from `score.py`, the mix and the MP4s into `out/`. `stills.cjs DIR t ...` captures review stills.
- `script_doc.py`: the narration script with visual cues and timings.

## To change it

The crops and voice clips are about 11 MB of binaries. Commit a new crop or clip only when its content changed (a refreshed capture the film will ship with, a scene read again); a re-render alone commits nothing.

A figure: re-run `node capture.cjs`, update `facts.json` from its output, `bash render.sh`. If a spoken figure changed, edit the scene in `narration.json` and run `python3 narrate.py` first (a new read; the free ElevenLabs plan allows about 10,000 characters a month, and the script is 3,600).

## Choices that depart from the brief

- Funding: the public page shows no statewide status counts today (its own filter reads 0 of 118 for all three minimum conditions), so the scene shows what the page shows: 118 institutions, the Statewide max awards and funds qualified so far.
- Sierra: this environment cannot reach her answer service, so the film shows the sample question chosen, never an answer.
- Student Portal: no sign-in was recorded. The signed-in view is a designed illustration, labeled simulated.
- Voice: the team's library voice (Sarah Explains) needs a paid ElevenLabs plan; the key in use is on the free plan, so the read is the premade Sarah. The free plan asks for attribution (the closing frame carries it) and is not licensed for commercial use.
