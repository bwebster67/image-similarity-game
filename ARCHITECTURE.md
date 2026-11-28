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

- Use UTF-8, integers for edge weights/totals and score tenths, strings for IDs, canonical pair endpoint order by concept ID. Edge list contains exactly `n(n-1)/2` entries sorted by endpoints; no self-loops, duplicate endpoints, negative weights, unknown IDs, NaN/Infinity or missing edges. A 12-card board has 66 edges, so no whole-catalog download is needed.
- `cards` array is the display order. Catalog contains only referenced eligible assets for a release. Validate each image path is relative and safe (no `..`, external URL or executable content). Use same-origin static fetch, no raw HTML from dataset labels.
- Solution is a perfect matching using exactly the board IDs; summing its edges equals stored optimum. Edge total and chance baseline derived from actual edge list. JSON Schema verifies shape; semantic validator verifies uniqueness, completeness, counts, totals, and nondegeneracy. Python also verifies optimality independently. TS need not run a solver in production.
- `schemaVersion` is a positive integer; reject unsupported major schema rather than guessing. Stable schema plus versioned contents permits future API adapters. Deterministic export: sorted keys, fixed separators/encoding/line endings, explicit array ordering, no wall-clock timestamps in hashed puzzle payloads. Build manifests may contain acquisition/build time separately.
- Use one static JSON file per board plus small index and catalog. Bundle validation resolves all references and detects duplicate puzzle/revision or asset IDs. Runtime validates the currently loaded content and saved progress; errors use safe recovery, never generate fake scores.

### Dependency rules

Domain functions accept plain data and return plain data; no DOM, React, fetch, localStorage, clocks, randomness or imports from UI. Inject clock at orchestration/storage boundary. Reducer is pure; changes are explicit actions (`select`, `createPair`, `removePair`, `undo`, `reset`, `submit`, etc.). Persist after successful transitions via effect/adapter. Domain scoring is the sole TS source for score computation. Components only render state and dispatch intent.

`PuzzleRepository`: list puzzles, load puzzle by identity, resolve catalog/assets. Async from day one because static fetch and future HTTP both asynchronous. `ProgressRepository`: load/save draft, complete idempotently, list completed, reset affected records. May be sync internally but expose consistent awaitable interface. Use in-memory versions for tests and blocked storage. Do not create generic repository frameworks or abstract every helper.

## 4. Similarity metric and exact mathematics

### 4.1 Source and baseline

SPoSE-66 is the proposed starting model from Hebart et al. (2023), not a new fit. The original model uses sparse nonnegative embeddings and pairwise dot products as logits for odd-one-out choices. Given a 66-dimensional vector `e_i`, raw similarity `s_ij = sum_k(e_ik * e_jk)`. This is a context-independent logit, not a probability. Do not use a triplet softmax or average over arbitrary third objects for the MVP. Dot products reward magnitude and shared dimensions; cosine removes magnitude, and may change rankings. The choice is motivated by fidelity to the trained model, not proof of superior game design. See sources §11.

Offline: parse actual released embedding and its official row mapping. Require 1,854 mapped source concepts for the complete release (or explicitly documented subset), 66 columns, finite nonnegative values, no zero vectors for eligible concepts, unique IDs, and exact row mapping provenance. Do not assume CSV ordering matches an image archive. Verify at least ten known concept mappings manually, including homonyms/special characters; fail closed if ordering cannot be proven. Do not silently substitute 49-dimensional or another representation.

Use float64 for dot products. Convert each raw score to fixed-point integer `w_ij = floor(1000*s_ij + 0.5)` for nonnegative values; no per-board min-max scaling, exponentiation or per-edge clipping. Quantize once offline, record `spose66-dot-q1000-v1` and scale in metadata. Compare float and quantized optimum quality on a sample of generated boards; report quantization ties or material ranking differences. Increase scale/version only via review if needed. Nonnegative score magnitudes must satisfy safe integer bounds for all JS operations (including `1000*(n-1)*O`); use explicit validator and a conservative per-edge cap of 1,000,000,000 (reject, never clamp). For n≤16 this is well within JS `Number.MAX_SAFE_INTEGER`. Synthetic fixtures may define integer units directly, marked `fixture-v1`.

Compute the eligible catalog's symmetric matrix offline with NumPy, optional `.npy` cache keyed by data/metric hash. 1,854×1,854 entries is manageable (~27.5 MB float64; ~13.7 MB int32), but exporting only per-board edges keeps browser payload small. If full matrix not needed, computing per candidate board is also acceptable. Do not distribute raw embeddings/matrix by default. Candidate alternatives for later controlled offline comparison: cosine SPoSE and image-level DreamSim; never blend scores invisibly. 

### 4.2 Solver

For even `n` construct complete undirected graph with edge `w_ij`. A perfect matching covers each vertex exactly once. Maximize `sum(w_ij for pairs)`. Use NetworkX `max_weight_matching` with `maxcardinality=True` and integer weights; assert size `n/2` and exact coverage. Integer weights avoid documented floating-point precision limitations. The solver is only in Python. Complexity O(n³) according to NetworkX documentation, trivial at board sizes.

At fixed n=12 there are 11!! = 10,395 perfect matchings, enabling exact independent enumeration for board diagnostics. Enumeration recursively chooses the smallest remaining ID and pairs it with each other ID, then recurses. Avoid repeated permutations; tests ensure 3, 15, 105, 945 and 10,395 matchings at n=4,6,8,10,12. Enumeration independently verifies optimum and supplies runner-up, number of optimal/near-optimal matchings, and minimum. Do not enumerate millions of 16-card matchings as a default; generator targets 12 and tutorial 8. NetworkX provides optimum; choose lexicographically smallest canonical matching among tied optima from enumeration for reproducibility at MVP board sizes. For other even sizes use fixed node/edge order and pinned solver, with a documented representative tie policy; score correctness never depends on representative.

### 4.3 Player score and chance baseline

Use exact same integer formula as SPEC §3.2 in Python golden vector tests and TypeScript. Each edge occurs in a uniformly random perfect matching with probability `1/(n-1)`, giving expected total `T/(n-1)`. Use integer numerator/denominator to avoid rounding this baseline. Score floor in tenths, clamp only below baseline, and assert player total ≤ optimal. Validity checks run before scoring. If denominator ≤ 0, board is invalid and excluded. Display baseline rounded for readability only. All optimal ties score exactly 100.0; do not compare pair identity to determine perfect. The scale is affine-invariant to common positive scaling/additive shifts before quantization, but not nonlinear weight transforms.

## 5. Generation and difficulty calibration

Use deterministic batch generation offline; no random board creation in browser. Separate experimental generator from published curated manifest.

1. Build eligible pool after license/quality review. Sort by stable IDs, hash catalog and weights. Use deterministic seeded Python random generator and pinned Python/dependencies; separate seed streams for candidate sampling and display shuffling. Inputs include seed, config hash, catalog hash, metric/generator versions and requested count.
2. Baseline candidate strategy: uniform sample without replacement of 12 eligible IDs. Improved strategy: sample six seed pairs from nearest-neighbor lists (exclude self, duplicates and very similar labels); select some plausible rival partners via overlapping neighborhoods. If overlap too high, retry. Start with 50–100 candidates per batch, compare both strategies. Do not build complicated search until diagnostics indicate a need. Candidate keys are sorted ID sets; dedupe exact sets and avoid near-identical boards in a curated batch.
3. Compute greedy matching by sorting remaining edges by descending weight and canonical endpoints for ties. Compute optimum with NetworkX. Reject degenerate boards and validate all references. Use greedy/optimum diagnostics only as difficulty proxies, not player models.
4. Enumerate finalists (or all at n=12 if inexpensive) for exact score distribution. Record `O`, `T`, `B`, greedy total `G`, `O-G`, chance-adjusted greedy fraction `(G-B)/(O-B)`, best strictly lower total (or null), number of optimal ties, fraction of matchings within 5% of the adjusted range from optimum, and minimum. Optionally measure number of plausible near-best partners per node and broad diversity using manually approved metadata. A best strictly lower total is distinct from the second matching when tied. Include diagnostics in private review report; export only necessary data to browser.
5. Initial thresholds are provisional: require positive denominator and nontrivial weight spread, prefer boards with at least some good alternatives, avoid excessive indistinguishable ties or one odd/unrecognizable image. Sample quantiles across generated batch; seek a mix of low, medium, high greedy regret normalized by `O-B`, not fixed arbitrary difficulty cutoffs. Human review can override a difficulty heuristic but never mathematical/rights validation. Compare a selection of greedy-optimal and greedy-suboptimal boards rather than assuming all greedy-optimal are boring.
6. Review 20–30 candidates manually; retain ≥10 for first library. Review photos for concept identity, cultural ambiguity, logos, sensitive content, confusing duplicates, and surprising yet plausible model solutions. Track rejection reason. Never auto-publish unreviewed boards. For playtest include at least one obvious board and one genuine greedy trap. Use human results to choose difficulty; report actual results separately from theoretical estimates.
7. Store immutable manifest, candidate seed/ordinal, IDs, hashes, config, tool versions and exact integer edges. Rebuilding with same inputs/environment yields byte-identical puzzle payload and IDs; golden reproducibility test. Explicitly changing generator inputs yields a new bundle/revision, not silent replacement. Published historical puzzle is immutable; archive by identity.

Future: generate batches weeks in advance, schedule by UTC date in manifest, validate no missing dates or duplicate IDs, retain previous boards. A cron job is unnecessary until editorial workflow requires it.

## 6. Data acquisition, licensing and preprocessing

### 6.1 Rights matrix (research checked 2026-11-27)

| Artifact | Evidence | MVP/public decision |
|---|---|---|
| Original THINGS images (`images_THINGS.zip`, 26,107) | THINGS site restricts academic use; THINGSplus paper discusses limitations | Never bundle in game or public repo. Do not use for entertainment prototype unless separate permission explicitly covers it. |
| THINGSplus `images_THINGSplus-CC0.zip` (1,854, ~1.18 GB) | Official site identifies alternative archive; paper describes selecting public domain/CC0 images | Preferred source; verify exact archive, per-asset provenance and noncopyright concerns. Public only from approved allowlist. |
| SPoSE-66 weights, row mapping, dimension labels and metadata | THINGS-data paper and OSF f5rn6 identify availability; OSF license could not be retrieved in this review | Unknown redistribution/commercial/derivative rights. Verify exact files and licenses; do not infer rights from article or code license. Local use subject to applicable terms. No publishing derived edge weights until permission scope is confirmed. |
| Synthetic fixtures and self-created demo assets | Project authorship; document rights | Always safe fallback if authored for project without third-party material. Use original simple drawings or plain text tokens; do not fetch images from search results. |
| App source/dependencies | Separate from dataset rights | Choose source license with owner before public repo; record dependency licenses, retain notices. A code license cannot grant rights to data. |

Official sources: [THINGS project](https://things-initiative.org/), [THINGS OSF](https://osf.io/jum2f/), [THINGSplus paper](https://doi.org/10.3758/s13428-023-02110-8), [THINGS-data paper](https://doi.org/10.7554/eLife.82580), [behavioral OSF](https://osf.io/f5rn6/). The paper supports the CC0/public-domain image claim, but the exact downloaded asset manifest was not inspected. CC0 does not waive third-party trademark, publicity/privacy or other rights ([CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/)). Exclude recognizable people, logos or rights-sensitive assets for initial launch when clearance is unclear. Public domain status may differ by jurisdiction. This is a release risk assessment, not legal advice.

### 6.2 Acquisition and import

- Owner obtains the precise 66-D numeric file, official mapping and CC0 archive via the repositories or lab-provided authorized copy. Do not script guesses at OSF filenames, bypass access restrictions, or download raw participant data; no need for 4.7 million judgments. Record URLs, versions, file names, retrieval date, SHA-256, license evidence and allowed use. Do not commit private lab files or research participant data. A source access failure is a blocker for real-data validation, not fixture development.
- Review exact terms of embedding, row map, metadata, and derivative distribution (quantized pair weights, board JSON, scores and optional labels). If unclear, contact rights holder: ask specifically about using and distributing these derivatives in an interactive publicly accessible puzzle, open-source repository and possible commercial/ad-supported use. Keep written permission. If denied, owner decides between private authorized prototype and separately licensed replacement model; do not assume server-side concealment solves rights restrictions.
- Extract only approved archive with safe paths, size limits and no arbitrary executable files. Build explicit ID join; audit missing/excess records and reject mismatches. Retain source mapping and review evidence. Metadata unavailable? Use owner-authored labels mapped to proven IDs rather than unlicensed copied metadata, subject to source constraints.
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

- Python pytest: ingestion shape/IDs/negative or zero/nonfinite embeddings, quantization ties, mapping mismatch, image/path safety, reproducibility, complete graph, known greedy trap and tied optimum. Compare NetworkX against independent enumeration for many seeded small graphs and every accepted 12-card board. Test degenerate boards and release profile rejection. Assert 12-card count 10,395. For random matching mean compare exhaustive distribution to `T/(n-1)` exactly using integer arithmetic.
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

External documentation establishes technical feasibility; no dataset was downloaded, embedding inspected, algorithm benchmarked, or permissions obtained as part of this specification. Verify actual inputs at milestone 3.
