# Matchbox — Architecture and technical specification

**Status:** Review draft v0.1 · 2026-11-27  
**Scope:** Local MVP with a static-first path to public hosting. See [SPEC.md](SPEC.md) for product rules and open decisions, [PLAN.md](PLAN.md) for work order.

## 1. Architectural decision

Use a single Git repository with a React/TypeScript/Vite frontend and a separate offline Python pipeline. The pipeline validates assets, derives integer similarities, solves candidate boards and exports versioned JSON plus optimized images. The browser loads prepared puzzles and computes player totals with pure TypeScript functions. There is no Python service or inference at runtime, no database, and no network API for the local MVP.

Data flow: authorized raw files → Python ingestion/catalog → similarity computation → board generation/solver → validated release bundle → static puzzle repository → pure game domain → React UI. Browser storage is behind a separate progress repository. The same static bundle can be served from localhost or a hosted CDN without altering scoring or the UI.

### Alternatives considered

| Stack | Advantages | Disadvantages / decision |
|---|---|---|
| Vanilla TypeScript + Vite + Python | Tiny dependency surface, static host | More manual state/DOM management and UI tests. Viable, but React is preferable for interactive state and future screens. |
| React + TypeScript + Vite + Python (chosen) | Mature tooling, declarative UI, domain functions separately testable, works as static site, Python scientific ecosystem | Two languages and JSON contract; mitigate with shared schema/golden tests, keep Python offline only. |
| Next.js + TypeScript + Python | Integrated server routing, useful if authentication, server-only daily scoring, or SEO-heavy content is needed | Runtime/framework concepts unnecessary for a puzzle SPA. Migration possible later, not a precondition for hosting. |
| React + FastAPI + SQLite | Central scoring, hides answer until submission, natural Python API | Introduces service lifecycle, API/database deployment, persistence/security complexity before validating fun. Revisit for competitive play. |
| Python Streamlit | Very rapid data exploration | Less control over mobile interactions, accessibility, state and static deployment; useful as a research scratch tool only, not recommended for game. |

Use React state/reducer, plain CSS Modules and Grid/Flexbox. No Redux, router library, Tailwind, UI framework, ORMs, microservices, monorepo tooling or cloud SDKs by default. Single application, simple view state; URL navigation for archive/daily can be added when needed. Use explicit dependencies, not hand-rolled optimization algorithms where a maintained library exists.

### Toolchain and documentation

- Node.js 24 LTS recommended, npm, TypeScript strict mode, React, Vite; pin a compatible stable set during milestone 0, commit lockfile and document runtime. Do not pin guessed patch versions here; check current Vite Node requirements and installed environment. Use `npm ci` in CI.
- Python 3.12 recommended for offline compatibility; use venv, NumPy, NetworkX, Pillow, pytest, and JSON Schema validator. Pin exact resolved dependencies in a reproducible requirements lock (including transitive packages) and document platform. No PyTorch or model training required. `uv` is optional only if owner prefers it; default venv/pip to minimize tools.
- Vitest for pure TS and component tests, React Testing Library for interaction tests, Playwright for browser end-to-end. ESLint + TypeScript compiler; pytest for pipeline. Use JSON Schema draft 2020-12 for public artifacts, Ajv in TS (2020 support) and Python jsonschema. Avoid introducing a schema code generator; maintain concise TS interfaces plus runtime schema tests.

## 2. Proposed repository layout

| Path | Responsibility |
|---|---|
| `SPEC.md`, `ARCHITECTURE.md`, `PLAN.md`, `AGENTS.md` | Owner-approved source of project direction; root-level Codex guidance |
| `README.md` | Setup, commands, data prerequisites, current milestone, release restrictions |
| `src/domain/` | Types, reducer, matching invariants, scoring, progress/result derivation; no React or browser I/O |
| `src/data/` | PuzzleRepository, ProgressRepository, validation, static fetch, localStorage adapter |
| `src/app/` | App composition, view state, loading/error boundaries; hooks orchestrating domain and adapters |
| `src/components/` | Board, object card, pair tray, result panel, tutorial, library, credits |
| `src/styles/` | Tokens/global resets; per-component CSS Modules alongside components |
| `schemas/` | Versioned bundle, puzzle, catalog/asset and progress schemas; portable JSON contracts |
| `pipeline/matchbox_data/` | Ingestion, asset preprocessing, weights, solver, generator, validation, export CLI |
| `pipeline/tests/`, `pipeline/requirements*.txt` | Python tests and pinned environment |
| `tests/fixtures/` | Small hand-authored synthetic artifacts, golden vectors, self-created demo images if needed |
| `tests/e2e/` | Playwright workflows; UI unit/component tests colocated or in `src/**/__tests__/` |
| `public/demo/` | Only redistributable fixtures; always playable without restricted inputs |
| `public/generated/` | Local generated bundles, ignored by default; NEVER blindly publish this directory |
| `data/raw/`, `data/work/` | Local-only input and intermediate artifacts, ignored by Git |
| `data/provenance/` | Safe-to-share dataset notes and allowlist decisions; private evidence in ignored directory if needed |
| `docs/` | Decision log, playtest notes, notices, release checklist |
| `.github/workflows/` | Fixture-based CI; optional public release workflow only after sign-off |

Root npm project; no workspaces required. Include `.gitignore` exclusions before acquiring data. Fixture data and public-ready content are explicitly separate. `public/generated/` is visible to Vite builds even when Git-ignored: public release must use a clean checkout and an explicit approved bundle staging step, never upload a local `dist` without inspection.

## 3. Domain model and boundaries

Milestones 1–2 implement the synthetic puzzle contract plus fixture-library index and progress schemas, documented in `schemas/README.md`. Cards inline original fixture asset paths until a real catalog/bundle is needed; the fixture index does not implement the future real-data catalog/export bundle. Pure matching/scoring/reducer modules live in `src/domain/`; Ajv validation, async static loading and versioned localStorage/in-memory progress live in `src/data/`. `src/app/` orchestrates persistence and separates transient replay from recorded progress; components render state and dispatch intent. Python tests validate shared schemas and independently enumerate fixtures; Milestone 4 now provides the production offline solver/generator/exporter, with schema-v2 signed prepared puzzles and separate progress-v2, preserving fixture-v1/progress-v1. Milestone 3 adds offline profile-driven CSV/image import and local catalog validation, without changing browser repositories. Its packaged schemas live in pipeline/matchbox_data/schemas; shared offline TS interfaces and a Python-produced synthetic contract example test their agreement. Local catalogs contain vectors/provenance and are never browser/release catalogs. This fixture slice does not ratify provisional real-data decisions.

### Core objects

| Entity | Fields / rules |
|---|---|
| Concept | `conceptId` (stable upstream ID or explicit stable mapping), `label`, optional `description` and reviewed categories. Never identify by array offset or label alone. |
| Asset | `assetId`, `conceptId`, relative `imagePath`, width/height, safe `altDescription` if needed, `rightsId`, source checksum, processed checksum. IDs are stable and paths content/versioned. |
| Puzzle | `schemaVersion`, `puzzleId`, `revision`, `datasetVersion`, `metricVersion`, `scoringVersion`, `generatorVersion`, `kind` (tutorial/practice; daily later), `cards` (ordered concept+asset references), `edges` (unordered weights), `solution` (one representative optimal matching, optimum total), `edgeTotal`, optional `difficulty` diagnostics. |
| Index | `schemaVersion`, `bundleId`, `catalogPath`, ordered puzzle entries (`puzzleId`, `revision`, relative path, kind, optional title). Future dated manifest adds UTC date and publication metadata. |
| Progress | `schemaVersion`, puzzle ID/revision + bundle/metric/scoring identity as appropriate, status (`draft`/`completed`), canonical pairs in creation order, optional first result, `updatedAt` and `completedAt` ISO strings. Pending selection and undo history are transient. |
| Result | puzzle identity, canonical player pairs, raw integer total, scoreTenths, exact `perfect` flag, completion timestamp. Recompute against matching revision on read; do not trust saved score alone. |
| Rights record | `rightsId`, upstream file/asset identity, source URL, author/credit when available, exact license or permission, evidence location/date, redistribution and derivative scope, review status (`approved`, `local-only`, `unknown`, `rejected`), reviewer and notes. |

Puzzle identity is `(puzzleId, revision)`; never repurpose an ID to mean a different board. Change revision when weights, card imagery/order, scoring rules or solution-affecting metadata change. Include metric, scoring and schema versions separately. IDs and file paths are opaque to the domain. Do not leak personal data into artifacts.

### JSON contract

- Use UTF-8, integers for edge weights/totals and score tenths, strings for IDs, canonical pair endpoint order by concept ID. Edge list contains exactly `n(n-1)/2` entries sorted by endpoints; no self-loops, duplicate endpoints, unknown IDs, NaN/Infinity or missing edges. Current fixture-v1 rejects negative weights. Milestone 4 adds separate puzzle-v2/progress-v2 contracts for signed weights/totals; fixture/progress v1 remains unchanged. Never silently shift/clamp weights. An eight-card board has 28 edges; historical 12-card boards have 66 edges, so no whole-catalog download is needed.
- `cards` array is the display order. Catalog contains only referenced eligible assets for a release. Validate each image path is relative and safe (no `..`, external URL or executable content). Use same-origin static fetch, no raw HTML from dataset labels.
- Solution is a perfect matching using exactly the board IDs; summing its edges equals stored optimum. Edge total and chance baseline derived from actual edge list. JSON Schema verifies shape; semantic validator verifies uniqueness, completeness, counts, totals, and nondegeneracy. Python also verifies optimality independently. TS need not run a solver in production.
- `schemaVersion` is a positive integer; reject unsupported major schema rather than guessing. Stable schema plus versioned contents permits future API adapters. Deterministic export: sorted keys, fixed separators/encoding/line endings, explicit array ordering, no wall-clock timestamps in hashed puzzle payloads. Build manifests may contain acquisition/build time separately.
- Use one static JSON file per board plus small index and catalog. Bundle validation resolves all references and detects duplicate puzzle/revision or asset IDs. Runtime validates the currently loaded content and saved progress; errors use safe recovery, never generate fake scores.

### Dependency rules

Domain functions accept plain data and return plain data; no DOM, React, fetch, localStorage, clocks, randomness or imports from UI. Inject clock at orchestration/storage boundary. Reducer is pure; changes are explicit actions (`select`, `createPair`, `removePair`, `undo`, `reset`, `submit`, etc.). Persist after successful transitions via effect/adapter. Domain scoring is the sole TS source for score computation. Components only render state and dispatch intent.

`PuzzleRepository`: list puzzles, load puzzle by identity, resolve catalog/assets. Async from day one because static fetch and future HTTP both asynchronous. `ProgressRepository`: load/save draft, complete idempotently, list completed, reset affected records. May be sync internally but expose consistent awaitable interface. Use in-memory versions for tests and blocked storage. Do not create generic repository frameworks or abstract every helper.

## 4. Similarity metric and exact mathematics

### 4.1 Source and baseline

The current owner-supplied candidate is `data/wrangled_embeddings.csv`: 1,854 unique IDs in `unique_id` and 49 named numeric dimensions, matching `data/object_images_CC0` filename stems. It replaces the earlier srf_things_35d.csv. Do not assume it is SPoSE-66 or hard-code a dimension count/model family. The previous SPoSE references are background, not requirements for the new input. See [local data and profile requirements](docs/local-data.md) for observed shape, checksum and rights status.

Use an explicit offline embedding profile: source path/ID/content hash, dimension columns/order and expected count, ID mapping/version/hash, numeric policy, similarity operation, normalization, quantization and independent rights. Import into a common concept-ID/vector representation. Validate declared shape, unique IDs/columns, finite coordinates, zero vectors and the exact concept/image join. The supplied profile has signed coordinates and must not be rejected for that alone. Do not truncate/pad dimensions, alter coordinates or assume CSV row order matches images. Audit ten mappings manually during import. Future profiles may use different dimensions or valid-value policies.

Raw float64 dot product `s_ij = sum_k(e_ik * e_jk)` remains a provisional initial operation, normalization explicitly none. Its suitability and interpretation require source/model metadata; signed coordinates may yield negative pair weights. Quantize symmetrically as `sign(s) * floor(scale * abs(s) + 0.5)`, initially scale 1000, with a versioned quantizer/profile. Audit actual edge signs during weight generation; Milestone 4 implements separate signed puzzle/progress v2 contracts and scoring validation, including negative optimum tests. Preserve the existing nonnegative fixture-v1 contract. Never clamp, take absolute values or apply a hidden offset to force real data into that contract.

Use integer arithmetic and safe absolute bounds for weights, totals and all score intermediates. The SPEC score formula and chance expectation remain valid for signed totals when the denominator is positive. Retain the conservative absolute per-edge limit of 1,000,000,000 for n≤16 and reject unsafe values. Test signed edges/negative optima, quantization ties and safe bounds before real-data export. Compare float vs quantized optima without editing weights to force an answer.

Bind each metricVersion immutably to the embedding content identity, mapping and complete metric configuration. Selecting/replacing an embedding requires new metric and puzzle identities/revisions, regenerated optimum/provenance and separate progress; never reinterpret historical results. Cache only offline and key caches/exports by all input/configuration hashes. The browser receives minimal prepared puzzle weights and provenance references, never raw embeddings/full matrices or live inference. No player-facing model selector is required. Keep fixture CI independent of local inputs. Do not build a generic ML framework or a service.

### 4.2 Solver

For even `n` construct complete undirected graph with edge `w_ij`. A perfect matching covers each vertex exactly once. Maximize `sum(w_ij for pairs)`. Use NetworkX `max_weight_matching` with `maxcardinality=True` and integer weights; assert size `n/2` and exact coverage. Integer weights avoid documented floating-point precision limitations. The solver is only in Python. Complexity O(n³) according to NetworkX documentation, trivial at board sizes.

At fixed n=12 there are 11!! = 10,395 perfect matchings, enabling exact independent enumeration for board diagnostics. Enumeration recursively chooses the smallest remaining ID and pairs it with each other ID, then recurses. Avoid repeated permutations; tests ensure 3, 15, 105, 945 and 10,395 matchings at n=4,6,8,10,12. Enumeration independently verifies optimum and supplies runner-up, number of optimal/near-optimal matchings, and minimum. Do not enumerate millions of 16-card matchings as a default; generation defaults to eight cards and explicitly supports 12-card regression/export configurations. NetworkX provides optimum; choose lexicographically smallest canonical matching among tied optima from enumeration for reproducibility at MVP board sizes. For other even sizes use fixed node/edge order and pinned solver, with a documented representative tie policy; score correctness never depends on representative.

### 4.3 Player score and chance baseline

Use exact same integer formula as SPEC §3.2 in Python golden vector tests and TypeScript. Each edge occurs in a uniformly random perfect matching with probability `1/(n-1)`, giving expected total `T/(n-1)`. Use integer numerator/denominator to avoid rounding this baseline. Score floor in tenths, clamp only below baseline, and assert player total ≤ optimal. Validity checks run before scoring. If denominator ≤ 0, board is invalid and excluded. Display baseline rounded for readability only. All optimal ties score exactly 100.0; do not compare pair identity to determine perfect. The scale is affine-invariant to common positive scaling/additive shifts before quantization, but not nonlinear weight transforms.

## 5. Generation and difficulty calibration

Use deterministic batch generation offline; no random board creation in browser. Separate experimental generator from published curated manifest.

1. Build eligible pool after license/quality review. Sort by stable IDs, hash catalog and weights. Use deterministic seeded Python random generator and pinned Python/dependencies; separate seed streams for candidate sampling and display shuffling. Inputs include seed, config hash, catalog hash, metric/generator versions and requested count.
2. Baseline candidate strategy: uniform sample without replacement of eight eligible IDs. Improved strategy: sample four seed pairs from nearest-neighbor lists (exclude self, duplicates and very similar labels); select some plausible rival partners via overlapping neighborhoods. If overlap too high, retry. Start with 50–100 candidates per batch, compare both strategies. Do not build complicated search until diagnostics indicate a need. Candidate keys are sorted ID sets; dedupe exact sets and avoid near-identical boards in a curated batch.
3. Compute greedy matching by sorting remaining edges by descending weight and canonical endpoints for ties. Compute optimum with NetworkX. Reject degenerate boards and validate all references. Use greedy/optimum diagnostics only as difficulty proxies, not player models.
4. Enumerate finalists (or all at n=12 if inexpensive) for exact score distribution. Record `O`, `T`, `B`, greedy total `G`, `O-G`, chance-adjusted greedy fraction `(G-B)/(O-B)`, best strictly lower total (or null), number of optimal ties, fraction of matchings within 5% of the adjusted range from optimum, and minimum. Optionally measure number of plausible near-best partners per node and broad diversity using manually approved metadata. A best strictly lower total is distinct from the second matching when tied. Include diagnostics in private review report; export only necessary data to browser.
5. Initial thresholds are provisional: require positive denominator and nontrivial weight spread, prefer boards with at least some good alternatives, avoid excessive indistinguishable ties or one odd/unrecognizable image. Sample quantiles across generated batch; seek a mix of low, medium, high greedy regret normalized by `O-B`, not fixed arbitrary difficulty cutoffs. Human review can override a difficulty heuristic but never mathematical/rights validation. Compare a selection of greedy-optimal and greedy-suboptimal boards rather than assuming all greedy-optimal are boring.
6. Review 20–30 candidates manually; retain ≥10 for first library. Review photos for concept identity, cultural ambiguity, logos, sensitive content, confusing duplicates, and surprising yet plausible model solutions. Track rejection reason. Never auto-publish unreviewed boards. For playtest include at least one obvious board and one genuine greedy trap. Use human results to choose difficulty; report actual results separately from theoretical estimates.
7. Store immutable manifest, candidate seed/ordinal, IDs, hashes, config, tool versions and exact integer edges. Rebuilding with same inputs/environment yields byte-identical puzzle payload and IDs; golden reproducibility test. Explicitly changing generator inputs yields a new bundle/revision, not silent replacement. Published historical puzzle is immutable; archive by identity.

Future: generate batches weeks in advance, schedule by UTC date in manifest, validate no missing dates or duplicate IDs, retain previous boards. A cron job is unnecessary until editorial workflow requires it.

## 6. Data acquisition, licensing and preprocessing

**Current owner-approved local inclusion policy (2026-11-27):** All 1,854 supplied images are eligible for the local prototype. This supersedes the initial content exclusions and requirement to limit the pool to individually inspected images. Approval records bind source checksums and identify owner authorization rather than claiming individual visual inspection. People/body parts, logos, identifying text and recognition concerns do not currently trigger content exclusions. Reconsider selection criteria with the owner during Milestone 5; until then, use the full supplied pool. Integrity validation and public-release approval remain separate. The release-review recommendations below do not impose a content filter on this local pool.

### 6.1 Rights matrix (research checked 2026-11-27)

| Artifact | Evidence | MVP/public decision |
|---|---|---|
| Original THINGS images (`images_THINGS.zip`, 26,107) | THINGS site restricts academic use; THINGSplus paper discusses limitations | Never bundle in game or public repo. Do not use for entertainment prototype unless separate permission explicitly covers it. |
| Supplied images: data/object_images_CC0 (1,854 JPGs) | Owner confirmed on 2026-11-27 that these images are free for all purposes, including commercial | Image copyright clearance accepted from owner. Record asset provenance/checksums and review content during import; public-release approval remains separate. Do not assert an exact upstream archive without source evidence. |
| Supplied data/wrangled_embeddings.csv (49 dimensions) | Owner provided THINGS-data CC BY 4.0 license evidence associated with this CSV; source hash pinned | Local import/derivatives permitted on the recorded owner evidence, with attribution/license/change notices. Mapping and dimension labels covered by separate records. Public owner approval remains false; exact upstream file/wrangling/model metadata unavailable. See data/provenance/THINGS-data-license.md. |
| Optional/historical SPoSE-66 weights, row mapping, dimension labels and metadata | THINGS-data paper and OSF f5rn6 identify availability; OSF license could not be retrieved in this review | Unknown redistribution/commercial/derivative rights. Verify exact files and licenses; do not infer rights from article or code license. Local use subject to applicable terms. No publishing derived edge weights until permission scope is confirmed. |
| Synthetic fixtures and self-created demo assets | Project authorship; document rights | Always safe fallback if authored for project without third-party material. Use original simple drawings or plain text tokens; do not fetch images from search results. |
| App source/dependencies | Separate from dataset rights | Choose source license with owner before public repo; record dependency licenses, retain notices. A code license cannot grant rights to data. |

Official sources: [THINGS project](https://things-initiative.org/), [THINGS OSF](https://osf.io/jum2f/), [THINGSplus paper](https://doi.org/10.3758/s13428-023-02110-8), [THINGS-data paper](https://doi.org/10.7554/eLife.82580), [behavioral OSF](https://osf.io/f5rn6/). The paper supports the CC0/public-domain image claim, but the exact downloaded asset manifest was not inspected. CC0 does not waive third-party trademark, publicity/privacy or other rights ([CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/)). Exclude recognizable people, logos or rights-sensitive assets for initial launch when clearance is unclear. Public domain status may differ by jurisdiction. This is a release risk assessment, not legal advice.

### 6.2 Acquisition and import

- Use the owner-supplied image folder and current wrangled_embeddings.csv through explicit paths/profiles. No new download is required; accept the recorded image copyright confirmation. Record source/mapping and separate embedding rights during authorized import. Do not script guesses at OSF filenames, bypass access restrictions, or download raw participant data; no need for 4.7 million judgments. Record URLs, versions, file names, retrieval date, SHA-256, license evidence and allowed use. Do not commit private lab files or research participant data. A source access failure is a blocker for real-data validation, not fixture development.
- Review exact terms of embedding, row map, metadata, and derivative distribution (quantized pair weights, board JSON, scores and optional labels). If unclear, contact rights holder: ask specifically about using and distributing these derivatives in an interactive publicly accessible puzzle, open-source repository and possible commercial/ad-supported use. Keep written permission. If denied, owner decides between private authorized prototype and separately licensed replacement model; do not assume server-side concealment solves rights restrictions.
- The current importer accepts extracted directories only and rejects archives without extraction; any future archive support must require safe paths, size limits and no arbitrary executable files. Build explicit ID join; audit missing/excess records and reject mismatches. Retain source mapping and review evidence. Metadata unavailable? Use owner-authored labels mapped to proven IDs rather than unlicensed copied metadata, subject to source constraints.
- Use Pillow to decode, apply EXIF orientation, convert to RGB/sRGB as appropriate, resize without enlarging to max 512px long edge, preserve aspect ratio and original framing. Export WebP (quality around 80; JPEG fallback only if needed). Strip EXIF/metadata from served derivatives, retain provenance separately. No hue manipulation, background removal, generative edits or aggressive crop in baseline. Record transformation settings and source/processed hashes. Detect corruption, duplicates, excessive dimensions; manually review at tile scale.
- Keep raw assets in ignored `data/raw`; only stage approved optimized images and minimal required catalog metadata for a bundle. Target ≤100 KiB average per tile and ≤1.5 MiB initial board payload (soft budgets; preserve recognizability). Avoid 1.18 GB browser download. Local bundle may contain local-only material when authorized; distinct explicit local/public output profile.
- Credits view cites dataset papers, project URLs, exact artifact version, per-image credit/source where available, permission/license text where required, and no endorsement. Do not attribute arbitrary properties to creators. Use data release manifest separate from code license.

### 6.3 Release gate

Before any public Git push containing data, shared demo or deployment: owner verifies approved status for all served photos, IDs/labels and derivative edge weights; licenses cover intended use/monetization; retain notices and evidence. Build from clean checkout, stage only reviewed manifest/bundle, scan output for raw inputs, private files, unapproved derivatives and missing references. Fail closed for unknown/local-only/rejected status. No data in git history; if leaked, stop release and remediate rather than assuming deletion erases history. Confirm source-code and public-facing name independently. Matchbox is a working name (existing toy brand); run clearance search and choose an alternative if needed ([USPTO guidance](https://www.uspto.gov/trademarks/search/comprehensive-clearance-search-similar-trademarks)). No trademark conclusion is implied here.

## 7. Storage and hosted evolution

### Local MVP

Static files served by Vite dev server or production preview, not `file://`. Use versioned localStorage keys (e.g. `matchbox.progress.v1:<puzzleId>:<revision>`; separate tutorial/preferences). Store tiny JSON per puzzle and no image/embedding binary. Validate on read and after writes; storage can fail due to quota, privacy settings or origin changes. Prefer same origin/port. In-memory fallback; do not claim durability when storage unavailable. On completed result, keep first result immutable and isolate replay draft in memory. Avoid indexing duplicated state: derive library status from progress records. No accounts/PII/telemetry. Best-effort multi-tab sync via storage event if straightforward; no concurrency guarantee or shared truth. Schema change must migrate explicitly or present reset path; never reinterpret old weights.

### Phase A: public static daily site (after rights and playtest gates)

Use same Vite `dist` output on Cloudflare Pages or Vercel. Configure build `npm ci` then `npm run build`, output `dist`, base path consistent with hosting. Cloudflare Pages is recommended starting point; Vercel equally reasonable. Verify actual quotas/terms when choosing, especially if monetizing; no promise of permanent free tier. Use HTTPS and same-origin data. Choose UTC date from clock injected into date selector; schedule is a published date→immutable puzzle identity mapping. Rollover while game open does not replace the active board; new navigation gets new day. No local timezone mismatch. Future dates/answers should not be intentionally published before needed, but static clients can inspect all delivered weights/solutions. Ship just current/approved past boards if spoilers matter. Cache immutable versioned assets aggressively; revalidate date/index manifest on navigation; handle missing day without silently assigning wrong date. A client clock can be wrong; static mode is casual only.

Add local stats derived from first daily completions: games played, exact perfect count, average score, current and longest UTC streak (consecutive dates; no duplicate day), optional histogram. Define missed-day behavior explicitly; practice never counts. Share plain text with date, score and spoiler-free symbols, no object labels, weights or solution; copy API with manual select fallback. Accounts are not needed. Private input data and full precomputed matrix stay offline.

### Phase B: only if competitive/server features are justified

Introduce server-authoritative scoring and release calendar with small HTTP API; use server-side private puzzle weights and optimum. Public board response excludes weights/solutions, submit accepts puzzle identity + pairs, validates and returns score/reveal. Rate limit, idempotency key, server date, and stable anonymous identity or accounts if needed. Browser adapters change, domain contracts mostly remain. Use one service (e.g. FastAPI with PostgreSQL or hosted Postgres when multi-user; SQLite for private single-instance). Do not implement now. Server validation still cannot prevent collaboration or repeated anonymous accounts. Secure submission storage, auth/privacy/delete workflows, retention, monitoring and cost review are future product requirements, not MVP. Never trust localStorage as authoritative public competitive results. Keep any research use opt-in under appropriate review; don't convert casual play to a study without consent.

## 8. Test strategy and correctness

- Python pytest: ingestion profile shape/IDs, valid signed coordinates, zero/nonfinite vectors, declared numeric policies, quantization ties, mapping mismatch, image/path safety, reproducibility, complete graph, known greedy trap and tied optimum. Compare NetworkX against independent enumeration for many seeded small graphs and every accepted 12-card board. Test degenerate boards and release profile rejection. Assert 12-card count 10,395. For random matching mean compare exhaustive distribution to `T/(n-1)` exactly using integer arithmetic.
- Shared golden JSON: four-card fixture in SPEC §3.2 plus tied optimum, uniform invalid board, malformed edge list, negative weight, overflow and 12-card example. Verify Python-generated values equal TS results with no tolerance on integer quantities. Include all valid matching permutations and ensure same score. Reject W>O or invalid matching rather than masking corruption.
- Vitest: pure scoring and reducer; state invariants for action sequences, incomplete submission, invalid IDs, duplicate/self-pair, remove/undo/reset, double submit, replay isolation, exact floor/100 boundary, version mismatch, malformed progress. Use seeded randomized action sequence tests where useful, no flaky randomness. Component tests for keyboard/selection, disabled states and result copy.
- Playwright: tutorial skip/revisit, complete fixture puzzle, rearrange/undo, reload draft, submit, reload result, replay, mobile viewport, desktop, keyboard only, failure UI with mocked fetch/storage. Test Chromium in routine CI; WebKit/mobile smoke before release (real iOS Safari manual check if available). Use accessibility checks plus manual audit; automated checks alone do not prove WCAG compliance. Test no external service calls in fixture run.
- Quality gates: TypeScript `tsc --noEmit` independent of Vite transpile, ESLint, Vitest, pytest, Playwright, production build and static smoke, schema/semantic validation. No CI downloads of licensed datasets; real-data validation runs locally when authorized. Document skipped tests with reasons; never report unrun tests as passing.

## 9. Operational simplicity and security

No secrets for runtime. No direct external image URLs, user-provided uploads, untrusted HTML, API keys, or analytics. Limit paths and input sizes; use text rendering. Keep dependencies locked and review security/license notices. Serve CSP/headers when hosting, use HTTPS, and avoid putting private source data or licensing correspondence in client bundles. Static JSON necessarily exposes answer data: hide in UI until submit for fairness but explicitly accept inspectability for casual play. Don't add obfuscation or client-side encryption for fake security. In local app, prioritize reliable error messages and reproducible tests over service monitoring.

## 10. Decisions to revisit after playtests

Feedback visibility, board size, label visibility, scoring normalization and metric (see SPEC §8); whether to add daily mode before broader library; whether explanation dimensions improve enjoyment; rights-holder response and intended monetization. Record changes with reason, consequences, acceptance updates, versions and migration needs in `docs/decisions.md`. No future feature is implicitly authorized by this document.

## 11. Reference documentation (checked 2026-11-27)

- Hebart et al. 2020, [SPoSE method](https://doi.org/10.1038/s41562-020-00951-3); [open article](https://pmc.ncbi.nlm.nih.gov/articles/PMC7666026/). Dot-product choice model and interpretable representation.
- Hebart et al. 2023, [THINGS-data](https://doi.org/10.7554/eLife.82580); [open article](https://pmc.ncbi.nlm.nih.gov/articles/PMC10038662/); [behavioral OSF](https://osf.io/f5rn6/); [SPoSE code](https://github.com/ViCCo-Group/SPoSE). 66-D release; availability is not a confirmed redistribution license.
- Stoinski et al. 2024, [THINGSplus](https://doi.org/10.3758/s13428-023-02110-8); [THINGS initiative](https://things-initiative.org/); [image OSF](https://osf.io/jum2f/). CC0/public-domain alternative archive and original-image restrictions.
- [NetworkX maximum weight matching](https://networkx.org/documentation/stable/reference/algorithms/generated/networkx.algorithms.matching.max_weight_matching.html): cardinality, integer exactness, complexity.
- [Vite setup](https://vite.dev/guide/), [static deployment](https://vite.dev/guide/static-deploy.html), [React useReducer](https://react.dev/reference/react/useReducer), [Node releases](https://nodejs.org/en/about/previous-releases).
- [Vitest guide](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro), [MDN localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage), [WCAG 2.2](https://www.w3.org/TR/WCAG22/).
- [Cloudflare Pages React guide](https://developers.cloudflare.com/pages/framework-guides/deploy-a-react-site/), [Vercel Vite](https://vercel.com/docs/frameworks/frontend/vite), [Codex AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md).

The original literature review did not acquire data. The owner subsequently supplied images/embeddings, image clearance and embedding CC BY 4.0 evidence. Milestone 3 performs local import, preprocessing, catalog validation and initial pool review; actual results are in docs/milestone-3.md. Milestone 4 completes versioned weights/solver/generation/minimal export and tests a prepared static browser adapter. Milestone 5 now connects real-data app integration; owner gameplay/content validation and public approval remain pending. See docs/milestone-5.md.

## 12. Implemented Milestone 4 contracts

The packaged schemas under pipeline/matchbox_data/schemas are authoritative for prepared puzzle-v2/progress-v2, generator config, candidate batch, static bundle index/catalog/provenance/manifest and public approval. Browser Puzzle types are a discriminated union with immutable fixture-v1; Ajv validates each version before semantic checks. Prepared progress has signed totals, exact model identity validation and keys `matchbox.progress.v2:<metricVersion>:<kind>:<puzzleId>:<revision>`, preserving all old keys and first results.

Offline dot products use deterministic float64 einsum reduction without normalization; forbidden diagonal entries are zeroed. Signed quantization is half-away-from-zero at scale 1000 with absolute edge bounds. Metric identity hashes the complete embedding/profile/mapping/vector/configuration declarations plus metric algorithm and numeric tool versions. There is no shared/reused metric cache; private generated weights bind to that full identity and their checksum. A batch separately versions generator/configuration/seed and source catalog. Generation validation recomputes weights, sampling, display order, all diagnostics and selection from the declared inputs; source/profile changes cannot silently reuse another batch.

Every accepted board is checked with NetworkX maxcardinality=True and independent exhaustive enumeration through 12 cards. Representative ties use lexicographic order; score equality depends on integer totals, not representative pair identity. A content-hashed puzzle ID covers cards/order/weights/solution/metric/scoring/generator/provenance. Bundle identity covers minimal provenance, selected candidate and puzzle hashes, asset hashes, input/configuration/tool versions and release profile. Exact manifests and semantic validation reject duplicates, unsafe paths, missing/extra files, unapproved rights and corrupt totals.

Uniform and overlapping-neighborhood strategies use separate seeded sampling streams and separate per-board display streams. Review selection is stratified across normalized greedy regret within each strategy and remains pending human review. Public export additionally requires exact owner-approved candidate and asset allowlists tied to the source catalog and batch; current actual owner approval remains false. Browser bundles include only referenced images and per-board weights, with no embeddings/full matrix/private evidence. Milestone 5 connects createBundleRepository through an explicit real/fixture bootstrap; the owner validation build auto-selects installed real data.

## 13. Milestone 5 local playable integration

Root selects an explicitly requested real/fixture mode at the browser boundary. Automatic mode discovers a small validated public/generated/local.json reference and opens the installed immutable real bundle; an absent installation selects the labeled standalone demo. Invalid installed data or explicitly requested missing real data produces a recovery screen, never synthetic scores presented as real. loadLocalLibrary validates the reference, bundle index and provenance/permissions, composes the optional existing tutorial and checks loaded puzzle model/dataset/source identity. Each bundle repository instance shares small validated index/catalog reads; raw embeddings and matrices remain offline.

The real library contains all 24 M4 shortlisted candidates, titled Real puzzle 1–24 in the UI, with eight photos in two rows of four. No real puzzle bytes/IDs/weights/solutions/revisions were altered. Existing reducer/scoring/progress-v2 handles real play; Results uses a pure display formatter for fixed-point values. Scores/equality remain integer-derived and no new scoring exists in React. Model-specific copy and provenance-based credits replace synthetic claims for real play, while the drawing tutorial and synthetic demo retain their own disclosures/identities.

stage:local validates and copies only a minimal static bundle to ignored public/generated/<bundleId>, then atomically updates local.json. Normal builds disable blind public copying and explicitly copy only public/demo. build:local explicitly validates and includes the active local bundle plus demo assets. Browser play has no Python dependency, backend, account, routing framework, telemetry or external runtime requests. The active development server can discover staged data without an environment-file restart. Owner recognition/fairness/fun validation and content-policy reconsideration remain pending; no Milestone 6 release audit is claimed.

## Milestone 6 production boundary

Production builds disable Vite public-directory copying. scripts/staticAssets.ts stages only original fixture files whose paths/hashes are declared in tests/fixtures/provenance.json. An ordinary build excludes installed real data. The explicit local build validates and copies only the active immutable minimal bundle. A final exact file-set/hash audit rejects unknown artifacts, symlinks, missing assets and checksum changes. npm run release:check emits an inventory/fingerprint; local checks revalidate the built bundle offline. Both profiles remain unapproved for public release. Domain/scoring/model contracts and runtime dependencies are unchanged.

## Milestone 6A explanation boundary

`explanations.py` computes `positive-dot-top3-v1` offline from validated profile-ordered vectors. Each optimal pair receives up to three strictly positive raw products ordered by descending contribution then dimension index, with original labels and a both-negative flag. No per-dimension quantization, normalization or absolute-value ranking is allowed. Other metric operations require an explicitly supported algorithm.

Bundle-index v3 declares per-puzzle explanation paths and SHA-256 checksums; provenance v2 binds algorithm version and ordered explanation hashes into a new bundle identity. The manifest includes the exact sidecar files. Pair-explanations v1 binds puzzle/revision, metric and source-catalog identities plus canonical optimal-pair coverage. Puzzle-v2 and progress-v2 contracts do not change. Existing index-v2/provenance-v1 bundles remain valid.

The optional `PuzzleRepository.loadExplanations(puzzle)` returns a validated sidecar or null for legacy/tutorial content. The bundle adapter checks SHA-256 of response bytes, schemas, identities, coverage, unique dimension IDs, positive finite values and deterministic ordering. GameSession requests it only once results are visible, separately from progress persistence and game state. Failures render a non-blocking results message. Python export recomputes before publication; `validate --bundle ... --source-catalog ...` independently reproduces selected contributions. Bundle-only validation cannot prove rankings from absent source vectors.

Results renders three labeled bars with no visible contribution numbers. Lengths divide by the largest contribution within that pair; ordered text and relative-strength descriptions accompany decorative bars. Supplied labels are model metadata. Positive products from two negative coordinates receive an explicit qualification. Scoring, representative solutions, identities and saved first results remain unchanged. Staging/audits permit only declared, checksummed sidecars; no full dimension lists, vectors or matrices are exported.
