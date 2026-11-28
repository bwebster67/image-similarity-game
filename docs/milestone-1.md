# Milestone 1 verification — 2026-11-27

Status: implemented; awaiting owner play/review. Milestone 2 has not started.

## Scope and changes

Reviewed the current worktree, AGENTS.md, SPEC.md, ARCHITECTURE.md, PLAN.md, README, scaffold and tests before editing. The Milestone 0 files were still uncommitted; they were preserved and extended. The owner's new request authorizes Milestone 1, not future milestones or ratification of the provisional product defaults.

- `public/demo/`: one fixed 12-card puzzle, 66 integer weights, one representative optimum and 12 original SVG object drawings. These are synthetic, not SPoSE or human judgments.
- `tests/fixtures/`: SPEC four-card greedy trap, tied optimum, intentionally invalid degenerate board, shared exact score vectors, provenance and SHA-256 manifest. Python verifies asset references and hashes.
- `schemas/`: draft 2020-12 minimal puzzle/card/edge/solution contract and contract notes. Each version and revision is explicit; fixture asset paths are inline until a catalog is needed.
- `src/domain/`: readonly types, canonical unordered pairs, draft/complete matching validation, semantic puzzle validation, safe exact integer scoring and pure reducer transitions. No UI, browser, I/O, clock or randomness imports.
- `src/data/`: async static fixture repository, unknown-input Ajv validation, semantic checks and strict requested identity/revision. No storage adapter.
- `src/components/` and `src/app/`: responsive board, native card buttons, numbered/non-color pair markers, pair tray with Remove, cancellation/Escape, clear confirmation, complete-only submit, active-attempt lock, live status, focus movement and player/best-result comparison. Weights and results are absent from the rendered draft UI until submission. Corrupt/missing puzzle load fails closed with Retry.
- `package.json` / lockfile: Ajv 8.20.0 added for the architecture's schema boundary. Python requirements add jsonschema 4.26.0 and pinned transitive dependencies for portable fixture/schema tests. No scientific dependencies or production solver were added.
- README, architecture notes, PLAN status, fixture/schema docs and decision log describe the actual contract, commands, fixture provenance and review gate. Existing fixture CI automatically includes all new tests through its established commands.

No datasets, third-party artwork, embedding/mapping files, production import/export/generation, persistence, replay, undo, tutorial, library, backend or additional infrastructure were implemented. No deployment, source license change, commit or push was performed.

## Requirement audit

| Milestone 1 requirement | Evidence |
|---|---|
| Four-card golden and full 12-card synthetic fixture with provenance | Versioned fixture JSON, original drawings, tests/fixtures/provenance.json and fixture README |
| Independent proof of the 12-card optimum | pipeline/tests/test_fixtures.py enumerates all 10,395 matchings, checks maximum 495, representative total, complete edge set and exact random mean 105 |
| Greedy trap, tie and degenerate cases | Golden optimum 165 vs greedy 120; standard optimum 495 vs greedy 360; distinct tied matchings score 100.0; degenerate fixture is rejected by runtime semantic validation |
| Minimal schema, TS types and runtime validation | Shared schema checked by Ajv and Python jsonschema; domain/repository tests reject unsupported versions, duplicate/unknown IDs, missing/duplicate/reversed edges, unsafe paths/weights, inconsistent totals and incomplete solutions |
| Exact scoring and invalid submission rejection | TS/Python shared 28.9/100.0/0.0 and tied-perfect vectors; pair-order/endpoint reversal; self/duplicate/unknown/incomplete matching tests; above-optimum corruption throws; safe large weights and 99.9 flooring boundary tested |
| Pure reducer and canonical matching | Reducer tests cover selection/cancellation, canonical creation, removal, cleared pending selection, reset, invalid intents, immutable previous state and all edit/submit intents after completion |
| Playable board through score/reveal | Component test and production browser select → remove → select → submit; 12 cards/six pairs; exact 65.3 greedy and 100.0 optimal UI results, player and best weights, totals and baseline |
| Blind feedback, complete-only submit and locked result | Component/browser tests assert disabled incomplete submit and no optimal arrangement/weights in draft; reducer prevents duplicate submission or edits after result |
| Keyboard, status, focus and narrow layout | Chromium desktop and 320px flows; real Tab traversal, Enter/Space, Escape, visible outline, focus after remove/reset/submit; 200% text scaling and no horizontal overflow |
| Static adapter with no licensed data dependency | Known local fixture identity/revision; same-origin JSON and images; browser primary flow asserts no external requests or page errors; pytest needs only tracked synthetic files |
| Owner review before expansion | README reproduction instructions and review request below; Milestone 2 remains unstarted |

## Commands and actual results

Windows x64, Node 24.22.3, npm 10.7.0, Python 3.12.6. As in Milestone 0, npm commands used the bundled Node binary with the system npm-cli.js and the bundled Node directory first in PATH; README documents this because system npm.cmd launches its adjacent Node 20.15.1. A normal matching Node 24/npm installation uses the ordinary commands below.

| Command | Actual result |
|---|---|
| `npm ci` | PASS; 232 packages installed, 233 audited, 0 reported vulnerabilities |
| `npm run lint` | PASS; exit 0, zero lint warnings |
| `npm run typecheck` | PASS; strict TS check, exit 0 |
| `npm test` | PASS; 57 tests in 4 files |
| `npm run build` | PASS; typecheck and Vite production bundle |
| `npm run test:e2e` | PASS; final run 8 tests, desktop/320px Chromium, production preview, exit 0 |
| `.venv/Scripts/python.exe -m pip install -r pipeline/requirements-dev.txt` | PASS; pinned environment satisfied |
| `.venv/Scripts/python.exe -m pip check` | PASS; no broken requirements |
| `.venv/Scripts/python.exe -m pytest pipeline/tests` | PASS; 7 tests, including existing CLI smoke |
| `git -c safe.directory=<workspace> diff --check` | PASS; no whitespace errors in tracked changes |
| Production output inspection | PASS for this fixture build: index.html, one JS/CSS bundle, only demo/standard-v1.json and the 12 original drawings; no generated/raw/private/test fixtures |

The first typecheck found that the browser image locator's union type needed an `instanceof HTMLImageElement` guard; this was corrected without an unchecked cast. The first browser suite had six passes and two failures: its keyboard test kept locating `Apple, available` after selection correctly changed the accessible name to `Apple, selected…`. The locator now follows the card across states while retaining the same aria-pressed/focus/keyboard assertions. The full browser rerun passed all eight tests. No tests were skipped or assertions weakened.

Playwright ran outside the sandbox with tool approval because the prior milestone established sandbox preview-shutdown hangs. Production preview started and stopped normally. Test tool output included the execution environment's NO_COLOR/FORCE_COLOR warnings. Git reported its existing LF/CRLF conversion notice for edited planning documents; diff-check returned zero. These are not application or lint failures.

Visually inspected both desktop and 320px board/result screenshots from the production browser tests. They are ignored local outputs under `test-results/smoke-select-remove-select-2e5c2--exact-synthetic-comparison-{desktop,narrow}-chromium/board.png` and `results.png`. Layouts show four/three card columns respectively; results are side-by-side/stacked. The narrow board scrolls naturally with readable labels and controls.

## Limitations and unresolved decisions

- In-memory draft/result only: refresh loses progress and allows a new attempt. The active attempt locks on submit. Persisted first-result enforcement, undo, tutorial, library and unranked replay are expressly Milestone 2 work and are disclosed in the UI/README.
- Missing-image fallback, storage failures and the wider error/accessibility matrix remain later work. All delivered assets are present, hashed and browser-loaded. The invalid-puzzle retry path is implemented and tested now.
- Tests use Chromium desktop/320px and 200% CSS text scaling. Native browser zoom, screen-reader behavior, real iOS Safari/WebKit and human contrast/accessibility audit have not been completed; automated checks do not establish full WCAG compliance. No motion or drag interaction is required.
- Hosted CI/Linux and an independent fresh machine were not run. Updated npm lockfile reinstall and Python pinned requirements were checked locally. Fixture CI is credential-free and includes the new suites, but no remote CI result is claimed.
- Fixture numbers were hand-authored, not empirically fitted. They test global matching and score mechanics, not scientific validity or fun with real photos. There is no production solver or generator; the independent enumeration code is test-only. Runtime validates solution totals but relies on offline verification for optimality.
- D1–D6 remain provisional. SPoSE/THINGS rights, source license, name clearance and owner public-release approval remain unresolved. The provenance manifest explicitly records no public-release approval. No release/export rights gate is implemented yet; the README's clean-build/allowlist rule still applies.

## Play and review

With the README prerequisites installed, run `npm run dev`, open `http://127.0.0.1:5173`, select two objects per pair, try Remove and Clear, then submit six pairs. Alternatively run `npm run build` then `npm run preview` to play the verified production build. Stop any server on 5173 before browser tests.

Please play the fixture before expanding the UI. Review whether blind feedback is the intended challenge and whether the chance-adjusted score feels satisfying. Record owner feedback in the decision log before changing those contracts. Milestone 1 is ready for review; stop before Milestone 2.
