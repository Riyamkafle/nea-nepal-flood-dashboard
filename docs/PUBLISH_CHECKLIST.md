# Publish checklist (dashboard stays PRIVATE until every item is done)

Status as of 16 Dec 2026. Written from the project notes, not re-checked line by line.

## Blocking a public release
1. Map licence: NOT CONFIRMED. The exact License line from the HDX dataset
   (cod-ab-npl) was never read. Do not copy a licence from another dataset.
   See docs/MAP_CREDITS.md.
2. Images: the sidebar and header pictures (img/side-top.jpg, img/side-bottom.jpg,
   img/topbar.jpg) have unknown source and licence. Replace or remove them.
3. Stub pages: Research paper, Methodology and Data downloads still show
   "Data not yet available".
4. Press work: branch "press" (commit 916db98) is pushed to GitHub but NOT merged
   into main. Separately, the 8 press sources (SRC-024 to SRC-031) were inserted
   into the local database on one machine only. Any other machine, including the
   other laptop, still has 22 sources until sql/23b_press_sources_apply.sql is run
   there. Script 15 on press expects 30 sources and stops on a count mismatch if
   the database has 22. Run that SQL on each machine before merging press or
   rebuilding data.js there.
5. Dependencies: requirements.txt was updated in commit a86c844 (pandas 3.1.1,
   numpy 2.5.5, python-dateutil 4.0.0). Still open: pymupdf (imported as fitz) and
   nepali_datetime are imported by scripts but not listed, and need an audit for
   exact versions. The PDF scripts (pdfplumber, pypdf, openpyxl, tabulate) have not
   been tested against the updated environment.

## Open data points (not blockers, but must stay labelled)
- Every stored record is verified = No.
- Map: boundaries shown as in the source file; not an official border map.
- September press headline figures (723.31 / 723.315 / 723.32 bn NPR; USD 4.74 /
  4.77 bn) are not mapped to outlets.
