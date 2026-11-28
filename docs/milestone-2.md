# Milestone 2 verification — 2026-11-27

Status: implemented and verified for fixture scope; awaiting owner review. Milestone 3 has not started.

## Delivered behavior

The owner accepted the Milestone 1 experience (“It works well”) and requested Milestone 2. Reviewed the current instructions, specifications, README, source and tests before implementation. Existing uncommitted foundation/fixture work was preserved. The score formula, original standard puzzle payload and original artwork were not changed.

- Library with Play/Continue, a short How to play disclosure, a separate eight-card tutorial and two 12-card practice boards. The existing greedy-trap board remains unchanged; a new board has multiple tied optima. Tutorial skip/revisit, completion and results use the same game logic while remaining separate from practice counts. Continue resumes the most recently edited nonempty draft; Next follows library order.
- Pure reducer undo for successful creation/removal, selection cancellation, clear/reset and lock-on-submit. Undo restores creation order and clears pending selection; confirmed reset clears history. Restored drafts/completions start without selection or undo history.
- Versioned localStorage progress behind an awaitable repository with an injected storage provider and clock. Validate schema and complete puzzle/version identity; recompute and compare saved scores before acceptance. First completions are immutable and idempotent. A completion already stored by another repository/tab takes precedence over a later draft or submission; simultaneous tabs remain best-effort.
- Explicit unranked replay creates empty transient state and makes no persistence calls. Leaving or refreshing discards it; opening a completed board returns the recorded first result.
- Preserve corrupt, unsupported or mismatched saved data until confirmed reset of only the affected invalid record. A valid completion cannot be deleted through that recovery action. Storage denial, quota and failed write read-back switch to a session-only fallback with a visible warning.
- Distinct pair colors on cards and image/name tray entries, together with numbers, dashed paired boundaries and accessible partner names. Colors represent membership, never correctness. Artwork colors remain unchanged. Native controls, status announcements, focus after navigation/remove/undo/reset/submit and responsive layouts support keyboard and touch.
- Rules/Credits sections, recoverable index/puzzle errors, missing-image placeholders and a content-repair notice. Missing images do not prevent name-based completion. Invalid puzzle/progress data never produces a fabricated result or silent overwrite.

Implementation groups: domain/reducer changes; puzzle/progress repositories; App/GameSession orchestration; presentational Game/Results/ObjectImage; puzzle/index/progress schemas; original fixture JSON/provenance; regression tests; README, specifications and decision log. No dependencies or additional infrastructure were added. Existing fixture CI includes the expanded suites through its normal commands.

## Verification commands and actual results

Toolchain: Windows x64, Node 24.22.3, npm 10.7.0, Python 3.12.6. As documented in README, npm was invoked through the bundled Node 24 binary and system npm-cli.js, with the bundled Node directory first in PATH. The system npm.cmd otherwise selects its adjacent older Node. Python checks ran first in the existing project venv, then in a newly created staged venv with the documented pinned requirements and editable package install.

The owner's development server was already listening on 5173 (PID 20344). It was left running. A first browser-test attempt correctly failed on that occupied port; no server reuse or process termination was used. Added a validated MATCHBOX_TEST_PORT override for test preview only, retaining 5173 as the default development/preview origin. Final browser commands used port 5174 and started/stopped their own production preview.

To check fresh fixture setup without reinstalling under the running app, copied only source/configuration, schemas, synthetic fixtures and Python source/tests into ignored `playwright-report/milestone-2-fresh/`, excluding node_modules, dist, .git, raw/private/generated data and browser profiles. Installed dependencies there with npm ci, then ran the same checks. SHA-256 comparison confirmed 63 source/configuration/fixture files were byte-identical to the workspace; all 19 production output files were also byte-identical. This is a clean staging test on the same Windows machine, not a remote checkout or Linux CI claim.

| Command / check | Actual result |
|---|---|
| `npm ci` in clean fixture stage | PASS; 232 packages installed, 233 audited, 0 reported vulnerabilities |
| `npm run lint` | PASS; exit 0, no lint warnings, including clean stage |
| `npm run typecheck` | PASS; strict check, including final staged sources |
| `npm test` | PASS; final clean stage: 98 tests in 5 files |
| `npm run build` | PASS in workspace and clean stage; byte-identical outputs |
| `MATCHBOX_TEST_PORT=5174 npm run test:e2e` | PASS in final clean stage: 39 tests, no skipped tests; desktop, 390px and 320px Chromium |
| `python -m venv .venv` in clean stage | PASS; fresh staged virtual environment |
| `.venv/Scripts/python.exe -m pip install -r pipeline/requirements-dev.txt` | PASS in the fresh staged venv; all pinned requirements installed |
| `.venv/Scripts/python.exe -m pip install --no-build-isolation --no-deps -e ./pipeline` | PASS; staged package built and installed without restricted inputs |
| `python -m pytest pipeline/tests` | PASS; 10 tests in workspace and clean stage, including the fresh staged venv |
| `.venv/Scripts/python.exe -m pip check` / `-m matchbox_data --help` | PASS in the fresh staged venv; no broken requirements; CLI still exposes no data commands |
| Independent fixture enumeration | PASS; tutorial 105 matchings/optimum 330, each standard board 10,395 matchings/optima 495 and 600; exact random expectations and representative totals checked |
| Shared contracts/provenance | PASS; puzzle/index/progress schemas, golden scores, preserved original checksums, new fixture hashes and all served asset references |
| Native Chrome 200% page zoom | PASS; actual Page zoom setting 200%, CSS viewport 640px within a 1280px window, devicePixelRatio 2, scrollWidth 640; full board completed without horizontal overflow |
| Browser process restart | PASS; closed and relaunched isolated Chrome profile, opened original first result and compared serialized localStorage record unchanged |
| Pair contrast and visual audit | PASS for delivered six colors; minimum measured text contrast 10.87:1, pair-boundary contrast 3.62:1; six distinct colors, paired card targets at least 44×44 CSS px |
| `git -c safe.directory=<workspace> diff --check` | PASS; no whitespace errors in tracked changes |
| Production output inspection | PASS for this fixture build: index.html, JS/CSS, fixture index, three puzzle JSONs and 12 original SVGs only; no raw/private/generated data, tests or progress examples |

For PowerShell the browser invocation is `$env:MATCHBOX_TEST_PORT = '5174'` followed by `npm run test:e2e`. Fresh-stage checks used that directory as cwd. Dependency lockfiles and Python requirements remain unchanged from Milestone 1. No licensed inputs, credentials or external runtime services are needed.

## Test coverage and acceptance

| Requirement | Current evidence |
|---|---|
| A1: independently complete a 12-card board locally | Production pointer, keyboard and touch flows through scoring/reveal; both standard boards completed; primary flow asserts zero external requests and page errors |
| A2: invariants, editing and keyboard controls | Reducer/repository/UI tests reject self/duplicate/unknown/incomplete matching; undo create/remove, cancel, clear confirmation, restored order and completion lock verified |
| A3: first result survives reload; replay isolation | Browser reload and separate native browser-process restart; replay earns a different score without changing original serialized record; completed board opens first result; same-session and cross-repository repeated completion tests |
| A4: exact scores and ties | Shared TS/Python 28.9/100.0/0.0, floor-to-99.9 and above-optimum rejection; tied standard board scores 100.0 for an arrangement different from its stored representative |
| A5: comparison and honest copy | Browser checks actual player/best weights and totals, baseline, adjusted score, perfect badge and “One best arrangement”; all content explicitly synthetic |
| A7: narrow/desktop access and zoom | 320px/390px/desktop keyboard and real touch-event tests; focus outline/status/partner labels; all interactive button targets checked ≥44px; 200% text scaling, native Chrome 200% zoom and visual/contrast checks |
| A8: recoverable failures | Tests for corrupt JSON/schema, identity/revision/metric/scoring/dataset/generator mismatch, bad saved scores, denied storage getter, quota, silent write loss, targeted reset/cancel, malformed library/puzzle and broken-image completion |
| A9: documented fixture setup and static build | Clean fixture stage npm ci, lint/typecheck/unit/build/browser/Python tests; byte-identical source and production outputs; no restricted data |

A1–A5 and A7–A9 are satisfied for this fixture milestone. A6 real-data boards and A10 public-release clearance/validation are not claimed. Images are original drawings; real-photo review remains pending. Automated tests and this focused audit do not certify full WCAG conformance.

## Visual and native-browser evidence

Native zoom used installed Chrome 158.0.8127.38 in a separate ignored test profile. Changed its actual **Settings → Appearance → Page zoom** to 200%, following [Chrome’s page-zoom controls](https://support.google.com/chrome/answer/96810?hl=en), rather than treating CSS text scaling as native zoom. Selected, paired and submitted the board, closed Chrome, reopened the same isolated profile and verified the first result. No user browser profile or settings were changed.

The native audit's JSON and screenshots are retained locally under ignored `playwright-report/milestone-2/`: `manual-audit.json`, `library-320.png`, `paired-320.png`, `native-200-paired-cdp.png` and `native-200-controls-cdp.png`. Inspected the narrow library/cards/tray and native-zoom board/controls. Chrome's direct capture was used for scrolled native-zoom screenshots because Playwright's screenshot wrapper cropped the zoomed scrolled view incorrectly. Normal browser-test board/results screenshots also exist in the clean stage's test-results directory. Evidence files are not served or published.

## Issues resolved and remaining limits

- Initial strict checking caught an unsupported Testing Library option in new tests; corrected it. The first expanded browser run passed 30/33 cases; the three failures detected an accidental text-encoding regression in a rewritten title assertion. Corrected the assertion and the same encoding issue in result copy, retaining the original exact-title assertion. A full rerun passed 36/36; final touch coverage increased the final suite to 39/39. No skipped tests or weakened invariants.
- Downloaded full Chromium could not spawn for the extra native-zoom audit, even outside the sandbox. The normal headless Chromium suite worked; the native audit used installed Chrome with an isolated profile instead. A whitespace-only zoom-menu label assertion was normalized before the successful audit. All audit contexts were closed and the temporary preview stopped.
- Browser checks ran outside the sandbox because Milestone 0 established preview-shutdown restrictions. Output included harmless NO_COLOR/FORCE_COLOR warnings. Git's existing LF/CRLF notices remain; diff-check returned zero. No application/browser errors occurred in the passing primary workflow.
- Storage is local to the browser/origin. Clearing it removes progress. Blocked or failed storage cannot provide durability; the warning is deliberate. Replay, selection and undo history are intentionally transient. A skipped tutorial remains incomplete and may be offered again by Play until completed; explicit practice-board buttons always bypass it.
- Multi-tab completion is best-effort, with existing completions re-read before writes; there is no atomic first-writer guarantee or real anti-cheat. Static answer data is inspectable.
- Hosted CI, Linux, WebKit/iOS Safari and a screen-reader user audit were not run. Fixture CI remains credential-free. Clean npm setup and a fresh Python venv were tested on the same machine, not a separate Node/Python installation; no dependency changes were needed.
- No production solver, generator, import/export, actual dataset or public-release pipeline was added. SPoSE/THINGS permissions, source license, name clearance and public-release owner approval remain unresolved. The provenance manifest continues to state publicReleaseApproved=false.

## Owner handoff

Refresh the local app on the existing 5173 development origin, or follow README with Node 24 and run `npm run dev`. Try Play/tutorial/Skip, both library entries, Remove/Undo/Clear, draft reload, final submission and unranked replay. Completed boards should reopen their first score; replay must leave it unchanged. Rules and Credits are available from the main navigation.

Review this local experience before starting Milestone 3. No data acquisition or next-milestone work has begun, and no commit, push, deployment or license change was performed.
