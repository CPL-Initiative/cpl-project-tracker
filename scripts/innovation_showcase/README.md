# Innovation Showcase pages (CCCCO Innovation Showcase, Dec 8, 2026)

Sources for two public Library pages; this folder is not published.

- `library/cpl-innovation-showcase/`: one laptop screen. `showcase_template.html` + `common.css`; every figure is read
  from the repo at build time. `showcase_inputs.json` holds the figures not on `main` yet, each with its source and
  date; when a source lands on `main`, read it there in `build.py` and drop its entry.
- `library/my-cpl-story/`: the My CPL Story slideshow. `stories_template.html` + `stories.json` (only the stories on
  map.rccd.edu/cplstories, each shared with a release). To add a story: its entry in `stories.json`, its photo at
  `library/my-cpl-story/photos/<k>.jpg` (1000x1250), then rebuild.

```
python3 scripts/innovation_showcase/build.py           # write both pages
python3 scripts/innovation_showcase/build.py --check   # what the test runs
```

Images, QR codes (assets/) and the self-hosted Caladea (fonts/, SIL OFL 1.1) live beside each page. The QR codes
encode the final addresses and https://creditforbeingyou.org/ (cfby.org does not resolve). The gold signature is a
CSS mask, which renders over http(s) only, never file://. Guard: `tests/innovation_showcase_pages.test.js`;
a11y: `npm run a11y -- library-innovation-showcase library-my-cpl-story library-my-cpl-story-cta`.
