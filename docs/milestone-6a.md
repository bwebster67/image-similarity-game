# Milestone 6A — Local optimal-pair explanations

2026-12-01. Implemented for local owner review. No deployment, commit/push, metric change, source-data download or new dependency.

## Delivered behavior

After submission, each representative optimal pair displays up to three supplied dimension labels and horizontal bars, without visible contribution numbers. Lengths scale separately within each pair. Rankings use strictly positive raw coordinate products, descending, with profile column order for exact ties. Fewer/no positive products have explicit representations. Positive products from two negative coordinates receive a qualification rather than implying a shared trait. Drafts and player-pair panels have no explanations. Reopened completions and replay results have explanations, without changing first results.

The latest workspace edit shortened the introductory results paragraph; that wording is preserved. The detailed per-pair scaling, omitted-dimension and raw-versus-quantized explanation remains in the project documentation. Owner review should assess whether additional in-app explanatory copy is wanted.

## Contracts and implementation

- Offline `explanations.py` implements `positive-dot-top3-v1` only for the explicitly supported unnormalized dot-product metric. Coordinate values and supplied labels remain unchanged, except display whitespace trimming. Full vectors and dimension lists stay offline.
- Bundle-index v3 declares per-puzzle sidecars and checksums. Provenance v2 binds explanation algorithm and ordered hashes into the bundle identity. Pair-explanations v1 binds source/metric/puzzle/revision and canonical representative pair coverage. Existing puzzle-v2, progress-v2 and legacy bundle schemas are unchanged.
- Export recomputes sidecars from the validated source catalog before publishing. `validate --bundle ... --source-catalog ...` repeats that verification; bundle-only validation checks schemas, coverage, hashes, rights and exact files. Tests show a consistently rehashed incorrect contribution passes source-free validation but fails source-aware recomputation.
- The optional repository loader verifies SHA-256 of response bytes and semantic identity/ordering before use. GameSession fetches only after results are visible. Explanation failures show a non-blocking message, with retry by reopening the result. Scoring/reducer/persistence remain independent.
- Staging and production audit allow only the declared minimal sidecars. Existing separate image/embedding/label/derivative rights and public-release approval gates remain enforced.

README, AGENTS, SPEC, PLAN, ARCHITECTURE, schema documentation, local-data guidance and the decision log now describe this feature and its review gate. Self-authored fixtures include a cross-language five-dimensional golden and an enriched synthetic bundle; the original bundle fixture is retained for compatibility.

## Actual local bundle

Exported the same 24 selected candidates to ignored `data/work/bundles/wrangled-explanations-v1` and staged it under ignored `public/generated`. The active bundle is:

`bundle-eac86766eaccc78477777cd19cf45b81007e30499698856a9db7268341959d23`

All 24 puzzle files are byte-for-byte identical to `wrangled-review-final-v1`, including puzzle/revision, cards, weights, optimum, metric and scoring identities. Existing progress keys therefore remain valid; a browser/component regression also opens an existing v2 completion through the enriched library without changing its saved result. Sidecars are 2,752–2,824 bytes each, totaling 67,059 bytes. Source-aware validation reproduced all selected contributions. Prior bundles were retained.

The local production audit reports 256 files / 6,944,237 bytes and `publicReleaseApproved: false`. The ordinary fixture build/audit excluded local data and contained 22 files. Nothing was published.

## Verification commands and results

| Command/check | Actual result |
|---|---|
| `npm run lint` | Passed; no warnings/errors. |
| `npm run typecheck` | Passed. |
| `npm test` | 130 tests passed in 12 files. |
| `.venv/Scripts/python.exe -m pytest pipeline/tests -q` | Final full suite: 144 passed in 45.24 seconds. Earlier full run: 142 passed; affected-suite run after two additional regressions: 40 passed. |
| `npm run build` | Passed; fixture production staging/audit passed. |
| `npm run release:check` | Passed for the fixture build; local-only data excluded. |
| `$env:MATCHBOX_TEST_PORT='5174'; npm run test:e2e` | 119 passed / 1 failed initially across five browser profiles. All 15 new explanation tests passed. The sole failure was Chromium `page.goto: Page crashed` before app navigation in an existing draft-reload case. |
| `npm run test:e2e -- tests/e2e/smoke.spec.ts --project=narrow-chromium --grep 'draft reload' --workers=1 --output=data/work/review/milestone-6a/rerun` (port 5174) | The failed case passed in isolation; no assertions were skipped or weakened. |
| `python -m matchbox_data export --catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json --generation data/work/generation/wrangled-candidates-final-v1 --output data/work/bundles/wrangled-explanations-v1` (venv Python) | Passed; 24-board local enriched export, approximately 72 seconds. |
| `python -m matchbox_data validate --bundle data/work/bundles/wrangled-explanations-v1 --source-catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json` (venv Python) | Passed, including source-vector recomputation. |
| `npm run stage:local -- data/work/bundles/wrangled-explanations-v1` | Passed; updated only the local active pointer and installed a new immutable bundle. |
| `npm run build:local` | Passed; active enriched bundle included and validated. |
| `npm run release:check -- local` | Passed; report retained under ignored `data/work/review/milestone-6a/local-release-audit.json`. |
| `npm run test:e2e -- tests/e2e/real.spec.ts --output=data/work/review/milestone-6a/real-e2e` with `MATCHBOX_TEST_PORT=5174`, `MATCHBOX_REAL_BUNDLE=data/work/bundles/wrangled-explanations-v1` | All 10 actual-data browser checks passed across desktop/320px/390px Chromium and desktop/mobile WebKit, including all 24 boards, scoring, explanations, reload and replay isolation. |
| Headless Chromium desktop/320px visual capture | Both actual-data result screenshots inspected; proportional bars, wrapping and no horizontal overflow. No page errors observed. |
| `git diff --check` | Passed; Git emitted only the existing CRLF-to-LF informational warnings. |

An early TS fixture used an invalid prepared image path and a style assertion assumed a browser-specific number serialization; both were corrected, with no production validation weakened. The existing asynchronous recovery-heading test now waits for its focus effect before asserting. Final typechecking and all frontend tests passed.

On this Windows run the Playwright-owned Vite preview stayed alive during teardown after all test cases had finished. Stopping only each preview PID created by these test runs allowed Playwright to print its final summary and exit. An attempted parallel isolated rerun was initially blocked by Vite's existing-project preview lock; it was rerun after the first preview stopped. No user server was stopped. The original page-crash trace/context is preserved under ignored `data/work/review/milestone-6a/initial-browser-crash-*`.

## Owner review and limits

Refresh the existing local app, open a real puzzle, finish it or reopen a saved result, and inspect “One best arrangement.” Review label usefulness and the bar presentation before expanding scope. The first real board illustrates a large leading contribution: food-related dominates applesauce + jalapeno, while smaller bars remain proportional.

Desktop and phone screenshots are retained at ignored `data/work/review/milestone-6a/real-results-desktop.png` and `real-results-phone.png`. These contain authorized local source labels and are not public release artifacts.

No native screen-reader/VoiceOver or physical-iPhone manual review was performed. WebKit emulation, keyboard interactions, focus, accessible text, narrow layouts and CSS text scaling were tested automatically. No claim is made that label semantics or enjoyment have been validated. Public approval remains false; hosting and Milestone 7 are not started. The pre-existing pair-color adjustment and the shortened results intro were preserved.
