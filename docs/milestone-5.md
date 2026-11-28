# Milestone 5 — Real-photo play ready for owner validation

Implemented 2026-11-28. The real puzzles are playable now; recognition, fairness, fun and playtest validation remain with the owner as explicitly requested. Stop before Milestone 6.

## Play now

Open **http://127.0.0.1:5173/** and refresh if the earlier app is still open. This checkout automatically selects the installed real bundle. Explicit real mode is **http://127.0.0.1:5173/?mode=real**; the original standalone demo is **http://127.0.0.1:5173/?mode=fixture**.

Click Play to open Real puzzle 1, or open any of the 24 boards. Real Play/Continue goes directly to a real board or saved real draft. The original eight-card drawing tutorial remains optional and explicitly illustrative. Every real board has eight photos in two rows of four. Select pairs, rearrange/remove/undo, submit, inspect your score and one best arrangement, reload the saved first result, or replay without overwriting it.

The existing development server was verified without terminating it. Screenshots were captured and visually inspected at 1280px and 320px: ignored data/work/milestone-5/real-desktop.png and real-320.png. Results proof is real-results.png. These show the actual running app and supplied photos, not a mockup.

## What changed

- Added a real/fixture bootstrap and a tiny versioned local-library reference. Installed data is selected automatically; explicit missing/invalid real data has a recovery screen. Only an absent installation in automatic mode selects the clearly labeled synthetic demo.
- Connected the existing prepared static repository to the app. It validates the active index/provenance/permissions and checks loaded model/dataset/source identities. Small immutable index/catalog reads are shared within a repository instance. Raw embeddings/full matrices remain offline.
- Made all 24 M4 candidate boards available, with friendly Real puzzle 1–24 titles. No puzzle IDs, revisions, images, weights or solutions were changed. All 209 staged bundle files exactly match the verified M4 export. All 1,854 source images remain eligible; no image/content exclusions were introduced.
- Updated real-mode rules, result explanations and credits. Numeric pair weights/totals/optimum display in model units to three decimal places. The adjusted score still comes exclusively from the existing pure integer scorer/reducer. Display division by 1000 does not alter calculations, equality or saved scores.
- Retained validated drafts, locked first results, model-separated v2 progress and unranked replay. The original fixture data/progress and its synthetic disclosures remain separate.
- Added npm run stage:local and npm run build:local using only existing Node/Python tools. Staging validates source and copy, retains immutable bundle directories and atomically updates local.json. Normal builds explicitly copy demo assets only, excluding ignored local data even when installed. Explicit local builds validate/include only the active minimal bundle plus demo assets. No new dependency, backend, database, routing framework, telemetry, data download, deployment, commit or push was added.

Active bundle: bundle-95afc5d5f61d7667b73ef8b0ecd1f44c7d27bb02815ffadb437de0ccd196fad9. Source: data/work/bundles/wrangled-review-final-v1. Installed under public/generated/<bundleId>, selected by ignored public/generated/local.json. This remains a local-only bundle with owner public-release approval false. Browser play uses no Python service or external runtime requests.

## Actual scoring verification

The selected model is the supplied wrangled_embeddings.csv profile: unchanged 49-dimensional vectors, dot product without normalization, signed half-away-from-zero quantization at scale 1000. The M4 bundle already contains verified integer pair weights and optima. The same chance-adjusted formula remains in effect; no new score implementation was added to React.

Python independently re-enumerated the 24 staged boards and identified 13 greedy traps. The live development app was then driven through the first such case using Python's exact input pairs, not a result calculated by the React code:

| Check | Actual result |
|---|---|
| Board | Real puzzle 8 |
| Integer player total | 12889 |
| Displayed player total | 12.889 model units |
| Verified integer optimum | 12993 |
| Displayed optimum | 12.993 model units |
| Python expected score | 98.1/100 |
| Actual live UI score | 98.1/100; matched |
| Perfect flag | false |

All 13 independent Python cases are recorded in ignored data/work/milestone-5/oracle-cases.json. Production browser tests separately submit a non-optimal actual arrangement, check the exact adjusted score and model-scaled totals, reload the first result, replay optimally and verify the original saved result is unchanged. All-optimal equality and signed/negative-optimum behavior remain covered by the existing cross-language golden suites.

## Commands and actual results

Node 24.22.3/npm 10.7.0 used the bundled-Node workaround documented in README. Python commands used .venv/Scripts/python.exe (3.12.6). No dependency versions changed in this milestone.

| Command/check | Actual result |
|---|---|
| npm run stage:local | Pass; source and copied 24-board bundle validated; repeat staging reused the immutable bundle safely |
| npm run lint | Pass; zero warnings |
| npm run typecheck | Pass |
| npm test | Pass; 118 tests in nine files |
| python -m pytest pipeline/tests -q | Pass; 129 tests, 51.38 seconds |
| npm run build | Pass; normal build excluded all staged real data |
| npm run test:e2e with MATCHBOX_TEST_PORT=5174, no real-data variable | Pass; 48 tests, 32.7 seconds; self-authored integration data, no supplied datasets required |
| npm run build:local | Pass; validates and includes the active 24-board/181-image bundle; no raw CSV/vector/matrix files |
| npm run test:e2e with MATCHBOX_TEST_PORT=5174 and MATCHBOX_REAL_BUNDLE=data/work/bundles/wrangled-review-final-v1 | Pass; 48 tests, 39.5 seconds against the actual local production bundle |
| Actual board/image/browser sweep | All 24 boards and all displayed images resolved at desktop, 390px and 320px; four columns/two rows, no horizontal overflow or page errors |
| Live localhost:5173 smoke | Pass; default startup showed 24 real boards and Play opened eight loaded actual photos |
| Independent Python versus live UI scoring | Pass; case above matched exact integer-derived score and decimal totals |
| Staged/source byte comparison | Pass; all 209 files identical |
| Build artifact inspection | Pass; normal dist has no generated/local data; local dist has only the validated minimal bundle, not CSV/NPY/raw sources |
| git check-ignore local reference and verification artifacts | Pass |
| git diff --check | Pass |

The browser suite includes the original keyboard/touch/200% text-scaling, storage failure, corruption and missing-image tests, plus real-library image loading, model-scaled results, reload, replay and provenance/credits checks. New unit tests cover default real selection, standalone fallback, explicit missing real errors, malformed/mismatched data and unknown permissions. Real-data browser tests use the actual served staged files without route replacements; CI uses self-authored prepared fixtures for that same integration flow.

Initial checks caught unsupported Testing Library exact-option types, a synchronous effect-state lint issue, an old fixture-only credits-text expectation and an ignored verification script being scanned by ESLint. These were corrected: mode initializes directly, fixture assertions target the accurate fixture-specific copy, and generated/private data directories are excluded from source linting. A manual diagnostic also attempted to read the oracle array as an object; the correct JSON reader was used. No product assertions were disabled or weakened to conceal failures, and no tests were skipped. Playwright emitted the existing NO_COLOR/FORCE_COLOR environment warning only on successful final runs.

Remote CI, physical mobile Safari/WebKit, screen-reader testing and new native-browser zoom checks were not run. Automated Chromium viewport/keyboard/text-scaling coverage and inspected screenshots are not a claim of full accessibility certification. No Internet service is required once the local server is running; browser request audits observed no external requests or embedding/matrix downloads.

## Owner validation and remaining work

The owner explicitly asked for playable real puzzles first and will validate afterward. Consequently all 24 candidates are presented without editorial rejection. Automated checks establish correct data/scoring/wiring, not recognition quality, perceived fairness or fun. No informal playtest results have been invented and no 5–10-person test has been claimed. The owner can now assess the real boards, including 13 mathematically verified greedy traps, and decide whether any imagery, metric, scoring scale, labels or feedback should change.

Image-selection criteria remain deferred under the no-exclusions instruction; people/body parts, branding or identifying text did not cause removals. Exact upstream/wrangling/model interpretation metadata remains as documented in M3/M4. Public release still needs independent owner approval, final content/release review, source-code licensing and name clearance. Do not start Milestone 6 or claim fully validated gameplay until the owner reviews this playable build.

## Subsequent owner feedback (2026-11-28)

The owner confirms recognizable images and reasonable scores, and accepts relatively easy perfect scores at this stage. Milestone 6 was then requested. Preserve images/metric/scoring/layout; keep all images locally eligible. This updates the earlier pending-owner-review status without inventing individual board inspections or a multi-person study. See milestone-6.md for current verification and explicit remaining gates.
