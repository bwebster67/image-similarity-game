# Matchbox

Local-first image-pairing puzzle prototype. **Milestone 6 complete: local MVP 0.1.0, with owner-accepted manual-test limitations. Milestone 6A adds local optimal-pair explanations.** This checkout opens 24 real-photo puzzles with saved drafts, locked first results, undo and unranked replay. Every board has eight photos in two rows of four. The drawing tutorial and standalone synthetic demo remain available.

Read [AGENTS.md](AGENTS.md), [SPEC.md](SPEC.md), [ARCHITECTURE.md](ARCHITECTURE.md) and [PLAN.md](PLAN.md) for constraints and gates. The eight-card local default is owner-approved; other experimental product defaults remain subject to review. Matchbox is a working name, not a cleared trademark. No source license has been selected; this repository does not grant rights to datasets or change existing licenses.

## 3D material study

Run `npm run dev` and open [the 3D studio](http://127.0.0.1:5173/studio.html). Drag vertically to slide the drawer, or use the box button. Drag sideways or focus the scene and use the left and right arrows to turn. Try **Tilt**, the magnifier and the three lighting presets on each sleeve. Switch to **Grove** for a sculpted holder with three illustrative flame levels. Replay resets the pose. Reduced motion shows the settled objects immediately.

Choose **Grove** to move from overhead to a low perspective view of the upright holder. **Angle** and **Front** change the inspection view. The three sample scores drive both the illustrated flames and the displayed sum. **Box** reverses the camera move.

This isolated study uses Three.js and its types as development dependencies for WebGL 2 rendering, shadow maps and procedural geometry. Textures come from the tabletop artwork and generated stock. It reads no practice data and saves no results. Browsers without WebGL 2 get a link to the playable demo.

## Three-round tabletop demo

Run `npm run dev` and open [Play three rounds](http://127.0.0.1:5173/play.html). Pair eight cards, submit, then swipe right or choose **Light match** or **Show result now**. Compare each result or review all three from Grove. The demo sums the three scores out of 300. It uses a fixed set of practice boards, keeps progress in memory and starts over on refresh. The normal game and saved results are independent.

Each round opens a 3D drawer and deals the eight photographs. Submitting returns the prints in pairs, closes the drawer and moves that same model into position for a left-to-right strike. The images remain native buttons. If WebGL 2 is unavailable or lost, the illustrated box keeps the current draft and controls.

Choose **See Grove** after the third reveal. The upright 3D holder uses your locked round scores in left-to-right order. Choose **Show scores now** to skip the camera move. Reduced motion skips it automatically. An illustrated holder preserves the same scores and comparisons if WebGL 2 is unavailable or its context is lost.

The demo uses the installed photo library or falls back to drawings if unavailable. [Play with drawings](http://127.0.0.1:5173/play.html?source=fixture) forces the synthetic boards. Like the studies below, this page is served by the development server only.

## Tabletop pairing demo

Run `npm run dev` after setup and open [the separate tabletop](http://127.0.0.1:5173/tabletop.html). The normal game stays at `/`. This development-only page uses the installed photo library when available. [Use practice drawings](http://127.0.0.1:5173/tabletop.html?source=fixture) for a reproducible fixture session.

Choose two images by tap, click, Enter or Space. Repeat or press Escape to cancel selection. Activate either joined image to split the pair in place. Undo restores the previous arrangement. Four pairs unlock Next deal. This study has no scoring, saved progress or daily rounds. Sound starts muted. See the [design direction](docs/design-direction.md).

Open the [strike and fire study](http://127.0.0.1:5173/tabletop.html?study=strike) and swipe from left to right. The box slides away as the lit match moves to the centre. You can also activate Light match or skip directly to the result. Compare flames with the sample score slider. This separate study never reads or writes game progress.

Compare [Sunburst, Grove and Atomic](http://127.0.0.1:5173/centerpiece.html) with the same three adjustable sample scores. The sum out of 300 is illustrative. Pause the flames to compare stills or replay the assembly. The strike study synthesizes its sound locally and starts muted.

Run `npm test` for placement and audio coverage and `npx playwright test --config playwright.tabletop.config.ts` for the separate development-page browser checks.

## Prerequisites

- Node **24.22.3–24.x** or **26.14.0–26.x**, with npm **10–12**. The reproducible default in `.nvmrc` remains 24.22.3; Node 26.14.0 with npm 11.21.3 is also supported. Node 20 is insufficient. Verify `node --version` and `npm --version`; strict engine checking remains enabled.
- Python **3.12.6** (also in `.python-version`), venv and pip. Python dependencies are pinned in `pipeline/requirements-dev.txt`, resolved on Windows x64; fixture CI targets Linux with the same Python. No Docker or credentials needed.
- First-time dependency/browser installation needs internet. Tests use no licensed data or remote runtime services.

Current primary versions: React 19.3.1, TypeScript 5.9.3, Vite 8.4.0, ESLint 10.16.0, Vitest 5.1.2 and Playwright 1.65.1. Exact direct and transitive frontend versions are in `package-lock.json`. React/DOM and Ajv 8.20.0 (draft 2020-12 puzzle validation) are runtime dependencies. Development dependencies provide Vite React compilation, TS types/checks, ESLint React checks, jsdom/Testing Library component tests, Vitest and Playwright. Python uses NumPy 2.5.5 and Pillow 13.0.0 for offline ingestion/preprocessing, jsonschema 4.26.0 for shared contracts and pytest for tests. Runtime dependencies are pinned in pipeline/requirements-runtime.txt; test/build dependencies include that file. NetworkX 3.7 supplies the maintained offline matching solver in Milestone 4. Python package version: matchbox-data 0.2.0.

## Setup and run

From the repository root, with a supported Node version selected:

```powershell
npm ci
npx playwright install chromium webkit
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r pipeline/requirements-dev.txt
.venv/Scripts/python.exe -m pip install --no-build-isolation --no-deps -e ./pipeline
npm run dev
```

Open `http://127.0.0.1:5173`. Dev and preview bind to localhost on fixed port 5173 with strict port checking. Stop the dev server before running browser checks or preview on that port. No `file://` serving. A clean checkout opens the standalone synthetic demo. This owner checkout has a validated real bundle installed, so the app opens the real-photo library automatically. Use ?mode=real or ?mode=fixture to choose explicitly. For an existing checkout, reinstall the Python requirements and editable package after Milestone 4; the frontend dependencies are unchanged.

On Linux/macOS use `.venv/bin/python` in place of `.venv/Scripts/python.exe`. On Linux install Chromium prerequisites with `npx playwright install --with-deps chromium webkit` (may need OS package permissions). Alternatively activate the venv (`.venv/Scripts/Activate.ps1` on PowerShell or `source .venv/bin/activate` on POSIX), then use `python` for all Python commands below. Activation is optional.

During the original Milestone 6 verification, Node 24 was bundled at `C:/Users/bwebs/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe`. At that time the system `npm.cmd` invoked its adjacent Node 20 even if PATH changed. That verification therefore prepended the bundled Node directory to PATH and invoked that Node with `C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js`. A normal supported Node installation with its matching npm does not need this workaround; the current Node 26.14.0/npm 11.21.3 installation runs npm directly.

## Verification commands

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
.venv/Scripts/python.exe -m pytest pipeline/tests
.venv/Scripts/python.exe -m matchbox_data --help
.venv/Scripts/python.exe -m matchbox_data --version
```

`npm test` runs non-watch domain, repository and component tests, including shared golden scores 28.9/100.0/0.0, ties, invalid data, undo, hydration and persistence. Storage tests cover immutable first completion, identity/version mismatch, corrupt JSON/scores, denied access, quota and silent write loss. Python independently enumerates all 105 matchings of each current eight-card board, plus all 10,395 matchings of each historical 12-card fixture, and checks shared puzzle/index/progress schemas, golden scores, hashes and asset references. The production Python solver uses NetworkX with integer weights and exhaustive verification through 12 cards. Shared signed golden vectors also check all 10,395 matchings of a signed 12-card case in Python and TS.

Playwright starts and stops production preview itself and checks pairing/removal/undo, tutorial skip/revisit/completion, reload of drafts/results, replay isolation, both practice boards, invalid-data recovery, blocked/quota storage, missing images, keyboard and touch completion. It runs Chromium at desktop, 390px and 320px plus desktop and mobile WebKit, including 200% text scaling, exact results and no external requests/page errors in the primary flow. WebKit emulation is not a physical iPhone or VoiceOver test. **Build before test:e2e**; it deliberately tests `dist/`, not the dev server. For a manual production check run `npm run preview` after building. `npm run build` includes typechecking; lint/typecheck remain independently runnable.

If port 5173 is already serving your app, use an isolated browser-test port without stopping it:

```powershell
$env:MATCHBOX_TEST_PORT = '5174'
npm run test:e2e
```

On POSIX use `MATCHBOX_TEST_PORT=5174 npm run test:e2e`. Tests still fail on an occupied port and never reuse an existing server. The override affects only test preview, not the fixed development origin or its saved progress. Native Chrome 200% zoom, contrast and browser-restart checks are documented in the Milestone 2 report; these supplement the automated CSS text-scaling checks.

The installed Python module supports explicit `import`, `generate`, `validate` and `export` commands, plus help/version. Synthetic importer/solver/generator/export tests run without the supplied data. Public export requires independently cleared rights, owner release approval and an exact candidate/asset allowlist; the current real data has no owner release approval. `.github/workflows/fixture-ci.yml` runs these fixture checks in a clean checkout without secrets or dataset access. CI has not been run remotely by this task.

## Boundaries and data safety

`src/app/` composes library/view state and orchestrates async puzzle/progress repositories. `src/components/` renders cards, pairs and results and dispatches intent. `src/domain/` holds pure matching validation, canonicalization, exact scoring and reducer transitions, without React, I/O, time or randomness. `src/data/` validates unknown JSON with Ajv plus semantic checks, enforces puzzle identity/revision, and provides versioned localStorage with an injected clock and in-memory fallback. CSS Modules live beside the UI; globals are in `src/styles/`. No backend or routing framework is used.

`pipeline/matchbox_data/` is offline only; `pipeline/tests/` is credential-free. `tests/fixtures/` holds golden/tied/degenerate cases, portable progress examples, shared score vectors and original-content SHA-256 provenance. `public/demo/` serves the current v2 fixture index, eight-card tutorial and practice boards, retained historical v1 fixtures, and the same original SVG drawings. Never put restricted or local-only content there. No third-party photos, embeddings, mappings or derived weights are included. See [fixture documentation](tests/fixtures/README.md) and [schema contracts](schemas/README.md).

Git ignores `data/raw/`, `data/work/`, `data/private/`, `data/provenance/private/`, `docs/private/` and `public/generated/`, along with environments, caches and builds. **Git ignore is not a release boundary. Vite normally copies all public files, including ignored files; this project disables that behavior for builds.** Fixture staging now copies only checksummed original files from tests/fixtures/provenance.json. The final audit rejects unexpected files, symlinks, missing files and changed fixture/bundle hashes. Do not publish a local build. A public release requires a separate clean checkout, explicit allowlist staging of only reviewed approved assets/bundles, reference/rights validation and inspection of the final output. Unknown, rejected, local-only, missing-asset or unresolved derivative rights must block release. Milestone 4 implements minimal static bundle export/validation with explicit allowlists; Milestone 6 audits clean production staging; deployment remains a separately authorized future gate.

## Supplied local inputs and interchangeable embeddings

The owner supplied `data/object_images_CC0/` and confirmed image copyright permission for any use, including commercial. The current embedding is `data/wrangled_embeddings.csv`, replacing srf_things_35d.csv. Inspection found 1,854 unique concept IDs, 49 named dimensions, finite signed coordinates and exact image-filename ID matches. See [local inventory and implementation requirements](docs/local-data.md) for the checksum, rights distinctions and profile contract.

The offline importer selects an explicit profile containing source hash/version, ID and ordered dimension columns, expected rows/dimensions, signed/nonnegative policy, future metric configuration and image settings. It validates the exact image join, preserves coordinates unchanged and hashes the actual mapping. Replacement profiles can have different dimensions and column orders. Milestone 4 executes the provisional dot product/no normalization and signed half-away-from-zero quantization at scale 1000, preserving coordinates unchanged. Future metric changes require new puzzle/result identities.

The owner supplied CC BY 4.0 evidence for the embedding and its derivatives; see [license and attribution](data/provenance/THINGS-data-license.md) and [separate artifact rights](data/provenance/rights-v1.json). The restricted reference-image exception is separate from the owner-cleared CC0 collection. Exact upstream file URL, prior wrangling history and model interpretation are not supplied. Owner public-release approval remains false.

### Local import commands

Inputs must be an extracted image directory and a UTF-8 CSV. Archives are rejected without extraction. Create an explicit JSON profile matching [the packaged schema](pipeline/matchbox_data/schemas/embedding-profile-v1.schema.json), separate rights records and image-approval decisions. The self-authored example in tests/fixtures/import-contract-v1.json includes all three; do not reuse its test permissions for other sources. Missing reviews mean ineligible, not implicitly approved. Each explicit review binds the source-image SHA-256; replacing image bytes requires another review. Profile hash mismatches, unknown/duplicate IDs, nonfinite/zero vectors and image-join mismatches fail before publishing output.

The owner has approved all 1,854 supplied images for local inclusion pending later reconsideration of content-selection criteria in Milestone 5. This includes people/body parts, branding, identifying text and possible recognition ambiguities; individual visual inspection is not a prerequisite for this owner-approved local pool. The checksum-bound owner approval record is saved under ignored data/work/review/all-images-local-v1.json. Earlier restricted catalogs are retained as historical outputs. Reproduce the current supplied-data import from the repository root with the venv active:

```powershell
python -m matchbox_data import --embedding data/wrangled_embeddings.csv --images data/object_images_CC0 --embedding-profile data/work/profiles/wrangled-49d-v1.json --rights data/provenance/rights-v1.json --review data/work/review/all-images-local-v1.json --output data/work/catalogs/wrangled-49d-all-images-v1
python -m matchbox_data validate --catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json
```

The output directory must be new; for a repeat run choose another name, such as wrangled-49d-repeat. The importer stages and validates before publishing and refuses to overwrite existing catalogs. Outputs are catalog.json, provenance.json, unchanged float64 vectors.npy and content-addressed assets/*.webp. Provenance records source/processed/configuration/mapping hashes, tool versions, rights, review decisions and transformation notices. Images are oriented, color-managed, resized without enlargement to at most 512px and stripped of metadata. Corrupt or duplicate-content images are excluded with reasons. Validation checks schema, rights, hashes, vectors, eligibility, references, dimensions and the exact file allowlist.

These outputs contain raw embeddings and private provenance and must stay outside public and dist. `python -m matchbox_data validate --catalog <path> --release-profile public` deliberately fails for a local catalog, even if its rights record permits redistribution. The Milestone 4 public exporter takes a separate minimal-bundle path and an explicit approval allowlist; it never serves an import catalog. See [the Milestone 3 report](docs/milestone-3.md) for the actual import results, mapping audit, review decisions and verification.

## Offline generation and static bundle export (Milestone 4)

With the venv active, run from the repository root after the local import:

```powershell
python -m matchbox_data generate --catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json --config pipeline/configs/candidates-v1.json --output data/work/generation/wrangled-candidates-final-v1
python -m matchbox_data validate --generation data/work/generation/wrangled-candidates-final-v1 --source-catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json
python -m matchbox_data export --catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json --generation data/work/generation/wrangled-candidates-final-v1 --output data/work/bundles/wrangled-review-final-v1
python -m matchbox_data validate --bundle data/work/bundles/wrangled-review-final-v1
```

These named outputs already exist from verification; choose new directory names to repeat the workflow. Commands never overwrite an existing directory. No dataset downloads or runtime Python service are needed. Windows uses its built-in icacls utility after publishing a validated private stage to restore inherited workspace access for the owner/server; staged contents remain private until publication.

The tracked configuration requests 50 eight-card candidates per strategy, seed 20261127, neighborhood size 32 and a 24-board review shortlist. Uniform sampling supplies a baseline; the neighborhood strategy builds seed pairs with overlapping nearest-neighbor alternatives. Sampling and display use separate deterministic random streams. All 1,854 owner-approved images remain in the source pool. No people/body-part/branding/recognition filter is applied. The shortlist selects a range of observed normalized greedy regret from both strategies; all entries remain pending gameplay review, not an approved public library.

Generation writes private batch.json and weights.npy. The batch records source/catalog/profile/mapping/configuration/weight identities, metric/generator/tool versions, deterministic selection, rejected candidates and exact per-board diagnostics: greedy/optimal/minimum totals, chance expectation as a rational, best strictly lower total, optimal tie count and fraction within 5% of the adjusted optimum. NetworkX runs maximum-cardinality maximum-weight matching; independent enumeration checks the optimum and chooses the lexicographically first optimal matching. Raw-versus-quantized optimum comparisons are retained offline. Default generation is eight cards; explicit 12-card regression/export configurations are supported, with 10,395 matchings independently checked.

Export writes only index.json, a referenced-asset catalog, minimal attribution/provenance, a checksum/size manifest, per-puzzle JSON and referenced optimized images. There are no vectors, CSVs, full dimension lists, full similarity matrices, private evidence paths or full-catalog downloads in a browser bundle. Enriched bundle-index v3 exports include only the top three positive dimension products for each displayed optimal pair, in independently versioned, checksummed explanation sidecars. Legacy v2 bundles remain playable without explanations. All selected puzzles are schema v2 with signed fixed-point weights; historical fixture-v1 and progress-v1 payloads remain unchanged. The static repository adapter is connected in Milestone 5; Milestone 6A adds optional post-submit dimension bars without changing puzzle-v2 payloads or saved results. Once staged locally, the app opens the real-photo library; model weights/totals display to three decimal places while scoring continues to use exact integers.

Real export currently uses the local profile. Public export additionally requires `--release-profile public --approval <file>` matching [the public approval schema](pipeline/matchbox_data/schemas/public-approval-v1.schema.json), cleared independent rights, ownerPublicReleaseApproved true, exact candidate IDs and asset hashes tied to this catalog/batch. Current owner approval is false, so actual public export fails. `validate --bundle <directory> --release-profile public` also rejects a local bundle. Milestone 5 stages the validated minimal bundle under ignored public/generated for local play; nothing is deployed. Normal builds exclude it; only build:local includes the active validated bundle.

See [the Milestone 4 report](docs/milestone-4.md) for measured results, identities, test evidence and remaining gates. Regenerate self-authored cross-language score vectors with `python pipeline/tests/golden_cases.py`; pytest checks that the checked-in vectors match that generator.

## Play the real-photo puzzles (Milestone 5)

The existing app at **http://127.0.0.1:5173/** now opens the real library automatically. If you already have it open, refresh. You can also use **http://127.0.0.1:5173/?mode=real**. Click Play for the first real board, or open any of the 24 named puzzles. The eight-card drawing tutorial is optional. The Synthetic demo link (or ?mode=fixture) keeps the original standalone mechanics library available.

To install/reinstall a generated minimal bundle in another local checkout, with a supported Node version and the Python venv installed:

```powershell
npm run stage:local -- data/work/bundles/wrangled-review-final-v1
npm run dev
```

Staging validates the source and copied bundle with the offline CLI, copies only that immutable bundle to public/generated/<bundleId>, then atomically updates the small local.json reference. It does not copy embeddings, the full catalog/matrix or private evidence. Existing bundle directories and saved results are retained. Data source/model changes have new identities and separate progress. The full 1,854-image source pool remains eligible; no image/content filters were added.

Normal `npm run build` always creates a fixture-only dist, even if local real data is installed. This explicit allowlist replaces Vite's blind public-directory copying. To preview the actual local real-data build:

```powershell
npm run build:local
npm run preview -- --port 5174
```

The local build revalidates the active bundle and includes only that bundle plus the demo assets. It is for authorized local play, not public release. Public-release approval remains false. Python is needed for staging/build validation only; browser play uses static files and pure TypeScript scoring.

Verification: `npm run test:e2e` tests fixture-independent integration using self-authored prepared data. After `npm run build:local`, run the actual real-bundle suite with:

```powershell
$env:MATCHBOX_TEST_PORT = '5174'
$env:MATCHBOX_REAL_BUNDLE = 'data/work/bundles/wrangled-review-final-v1'
npm run test:e2e
```

On POSIX set the same variables before the command. The real run checks all 24 boards/images at desktop, 390px and 320px, exact real-score displays, first-result reload and replay protection. Omit MATCHBOX_REAL_BUNDLE for fixture-only CI. Stage data before the local build. Do not run another build while browser tests are reading dist.

The adjusted score still uses the documented integer formula and verified optimum. Only presentation divides fixed-point weights/totals by 1000, showing three decimals. Pre-submit numeric similarities remain hidden. Credits show the actual embedding/image notices, attribution, licenses, changes and version identities. Missing/corrupt local data fails closed; only an absent installation in automatic mode selects the clearly labeled synthetic demo.

The owner has confirmed the images are recognizable and scores feel reasonable. Perfect scores felt fairly easy, which the owner accepts at this stage. Keep the metric, scoring and images unchanged. All 24 candidates remain available without editorial image exclusions. This owner feedback is not a 5–10-person study or individual inspection of every image. See [Milestone 6 evidence](docs/milestone-6.md).

## Existing pairing, persistence and replay behavior

Run `npm run dev` and open `http://127.0.0.1:5173`. The real library offers 24 photo boards, an optional drawing tutorial, Rules and Credits. Play/Continue opens a real board or saved real draft. In the synthetic demo, Play starts the tutorial if incomplete; Skip tutorial opens practice without recording completion. Continue resumes the most recently edited nonempty draft. You can always open a specific board or revisit the tutorial from the library. Tutorial completion never counts toward the two practice completions.

Standard play now uses eight cards (four pairs) in a fixed two-row, four-column grid at phone and desktop widths. The synthetic practice fixtures are revision 2; their old 12-card records remain under revision 1 without conversion or deletion. Real puzzles retain their own content-hashed IDs and revision-1 identities from the verified export.

See the [eight-card adjustment verification](docs/eight-card-default.md) for this owner-requested change and actual check results.

Choose two available cards; use Remove, Undo last edit or confirmed Clear all pairs to rearrange. Clicking a paired card focuses its Remove button. Each pair shares a distinct background color, number and accessible partner name; color does not indicate quality. Enter/Space activate controls; Escape cancels selection. Undo reverses the last creation/removal, preserving pair order; reset clears history. Weights stay hidden until complete-only submission. Results show your pairs, one best arrangement, every weight, totals, baseline and exact floor-to-tenths score.

Draft pairs and immutable first results persist in `matchbox.progress.v1:<kind>:<puzzleId>:<revision>` on this browser and origin. Pending selection and undo history are transient. Completed boards open their saved first result; replay is explicitly unranked, starts empty and is discarded on leaving/refresh. Replaying cannot change the original completion. Next puzzle follows the fixed practice-library order.

All saved data is shape/identity validated; completed scores are recomputed before acceptance. Invalid/unsupported records are preserved and block play until you explicitly confirm a reset of only the affected record. No automatic migration or silent reset occurs. Other revisions remain separate. If storage fails, a visible warning explains the session-only fallback; durability is not claimed. Same-tab completion is idempotent; other tabs’ existing completions are re-read before writes, but simultaneous tabs have no atomic first-writer guarantee.

Missing images become labeled placeholders and play remains possible using names, with a content-repair notice. Missing/malformed puzzles or library data have recovery/navigation paths and never fabricate results. Static answers remain inspectable; no anti-cheat is claimed. Fixtures validate mechanics only. The owner has validated basic recognition and scoring for this local prototype; this does not establish broader replay interest or scientific validity.

Image copyright clearance for the supplied collection is owner-confirmed, including commercial use. The supplied embedding has owner-provided CC BY 4.0 evidence; source-code licensing, name clearance, full release-content review and public release approval remain unresolved matters. Read the [decision log](docs/decisions.md) and [Milestone 2 verification report](docs/milestone-2.md). No deployment, telemetry, backend or external runtime service is configured. Real-data app integration is now playable. Milestone 6 is complete for the authorized local MVP; public release remains unapproved; no datasets were downloaded, weights changed, telemetry added or deployment performed.

## Local release checks (Milestone 6)

Run the verification commands above, then audit the exact output. Use a new build after choosing a profile; do not rebuild while preview tests are running.

```powershell
npm run build
npm run release:check -- fixture
npm run test:e2e
# In the authorized owner checkout only:
npm run build:local
npm run release:check -- local
```

The audit emits a file/hash/size inventory and an artifact fingerprint. Both profiles report publicReleaseApproved false. The local audit also independently validates the built bundle with Python. These commands do not grant publication permission. Never upload dist from the local profile. See the [release checklist](docs/local-release.md) for source-only setup, real-data staging, rollback and remaining review gates.

The owner accepted the documented manual-review limits and authorized the source-only local commit/tag on 2026-11-28. The local v0.1.0 tag identifies the release source. No push, publication or Milestone 7 work is authorized. See docs/milestone-6.md for actual checks and deferred native screen-reader/physical-device/broader-playtest coverage.

## Optimal-pair explanations (Milestone 6A)

After submission, each pair in “One best arrangement” shows up to three supplied dimension labels with proportional horizontal bars. Each pair has its own scale: its strongest positive contribution fills the bar. No contribution numbers are displayed. Other dimensions, including negative contributions, still affect pair weights. These labels explain model similarity, not human perception or the whole matching decision. Two negative coordinates can yield a positive contribution; those entries are explicitly qualified.

The offline exporter computes raw coordinate products for the current dot/no-normalization metric, ranks positive products before rounding and breaks exact ties by profile column order. Labels retain their supplied wording. Browser bundles include only selected contributions for the representative optimal pairs. Older bundles and synthetic tutorial boards still work without explanations. Missing/corrupt sidecars leave scores and saved results usable with a non-blocking message; reopen results to retry.

To enrich the existing 24-board local library, activate the documented venv and use a new output directory:

```powershell
python -m matchbox_data export --catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json --generation data/work/generation/wrangled-candidates-final-v1 --output data/work/bundles/wrangled-explanations-v1
python -m matchbox_data validate --bundle data/work/bundles/wrangled-explanations-v1 --source-catalog data/work/catalogs/wrangled-49d-all-images-v1/catalog.json
npm run stage:local -- data/work/bundles/wrangled-explanations-v1
npm run build:local
npm run release:check -- local
```

`validate --bundle --source-catalog` additionally recomputes explanations from the source vectors. Export always performs this recomputation before publication. A bundle-only validation checks schemas, identities, semantic coverage, hashes, rights and exact file lists without requiring private inputs. Enriched bundles get new bundle identities; puzzle files, model/scoring identities and progress keys stay unchanged. Source attribution and public-release restrictions still apply. See [Milestone 6A evidence](docs/milestone-6a.md).
