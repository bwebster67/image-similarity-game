# Eight-card default adjustment — 2026-11-27

Owner request: use eight images instead of twelve and keep two rows of four before starting the next milestone.

Current standard practice boards now contain eight cards/four pairs and load from index-v2.json. Both practice puzzles use revision 2, with unchanged subset weights from the original fixtures. Tutorial remains eight cards. CSS uses four columns on phones and desktop; labels fit the narrow cards while numbered/color/partner state and native controls remain intact.

Original v1 index/puzzle files, checksums and saved revision-1 progress remain unchanged. The smaller boards start separate revision-2 records; no historical scores are migrated or reinterpreted. The UI explains that earlier 12-card results are retained separately. The scoring algorithm is unchanged; the new greedy-trap board scores 61.1 for total 240 against optimum 330, while the tied board has optimum 400. Python verifies each new optimum over all 105 matchings and retains the 12-card oracle tests.

Verification actually run:

| Command | Result |
|---|---|
| npm run lint | PASS |
| npm run typecheck | PASS |
| npm test | PASS, 99 tests |
| npm run build | PASS, including final strict typecheck |
| MATCHBOX_TEST_PORT=5174 npm run test:e2e | PASS, 39 tests across desktop, 390px and 320px |
| .venv/Scripts/python.exe -m pytest pipeline/tests | PASS, 12 tests |

Browser regressions assert exactly eight cards, four column positions and two row positions, plus scoring, persistence/replay, keyboard at 200% text size, touch targets and failure recovery. A stale six-pair expectation caused three initial browser failures; updated it to the correct four-of-four expectation and reran the full suite successfully. No assertions were skipped or weakened. Inspected the current 320px production screenshot under ignored test-results; all eight labels fit in the requested grid.

Updated SPEC, PLAN, architecture defaults, README, schema/fixture notes and the decision log. No new dependencies, dataset acquisition, deployment or next-milestone implementation. Existing public-release and real-data rights gates remain unchanged; older 12-card records are retained but are not entries in the new default library.
