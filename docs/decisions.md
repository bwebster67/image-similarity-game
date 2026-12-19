# Decision log

## 2026-11-27 — Milestone 0 scope

The owner authorized repository review and Milestone 0 only. Use the specified React/strict TypeScript/Vite/CSS Modules frontend, npm, Python 3.12 venv and fixture-only checks. No datasets, deployment, commits, source license selection or additional infrastructure are authorized.

Implementation choices within that scope:

- Node 24.22.3, npm 10.7.0 and Python 3.12.6 form the verified local toolchain. The system Node 20.15.1 is too old for current Vite; use Node 24. `package-lock.json` pins frontend dependencies; `pipeline/requirements-dev.txt` pins the Python test/build environment. TypeScript 5.9.3 provides the requested strict checks with the selected lint tools.
- Render a static foundation screen, with no fake Play action or game implementation. Domain and data directories, contracts and adapters arrive when used in Milestone 1. The CLI supports only help/version. Scientific libraries, schema validators and data commands are deferred until needed.
- Browser checks use the actual production build through preview on `127.0.0.1:5173`; occupied ports fail instead of silently changing origin. Both 320px and desktop Chromium smoke run in fixture CI.
- Separate tracked synthetic fixtures in `tests/fixtures/` (future served fixtures in `public/demo/`) from ignored local inputs, generated bundles and private evidence. Vite's public directory is copied regardless of Git ignore rules; see the README staging rule.

These tooling choices do not ratify provisional product decisions D1–D6. D7, the source license and name clearance remain unresolved. No public release is approved. Stop at the Milestone 0 review gate.

## 2026-11-27 — Milestone 1 authorized synthetic slice

The owner requested Milestone 1 based on the repository documents, authorizing progression from the foundation. Implement only the reversible synthetic matching → score → reveal flow. D1–D4 are used as provisional fixture defaults: 12 cards, blind feedback, exact chance-adjusted scoring and visible names. No product ratification or permission to use real datasets is inferred.

- Use original SVG line drawings and directly authored integer weights. Keep the SPEC four-card golden trap, a 12-card repetition with fixed cross-group weights, a tied fixture and an intentionally invalid degenerate fixture. No weights are changed based on solver outcomes. Record source/authorship, no transformations/randomness, file hashes and lack of public-release approval in the fixture provenance manifest.
- Deliver minimal draft-2020-12 puzzle/card/edge/solution schema with inline card asset paths and independent dataset/metric/scoring/generator versions. A catalog/index, storage and real-data export remain deferred until their milestones. `fixture-v1` weights have scale 1; displayed totals are explicitly synthetic units.
- Add Ajv 8.20.0 for the architecture's runtime schema boundary and jsonschema 4.26.0 with pinned transitive dependencies for shared Python validation. Test-only Python enumeration verifies all 10,395 matchings of the 12-card board; this does not introduce a production solver, generator or data CLI.
- Implement pure reducer transitions, exact integer scoring, immutable lock-on-submit for the active attempt, native buttons, pair markers, reset confirmation and result focus/status. Persisted first results, undo/tutorial/library and replay remain Milestone 2. The UI explicitly discloses refresh loss; no score semantics change or anti-cheat claim is made.

Owner play/review remains pending: assess blind feedback and whether the chance-adjusted score feels satisfying before expanding the UI. No public data use, source license, name clearance, commit/push or deployment is authorized by this slice. Stop before Milestone 2.

## 2026-11-27 — Milestone 2 authorized local experience

The owner played Milestone 1, reported “It works well,” and requested Milestone 2. Retain 12-card blind play, visible labels and the current score for fixture work. This accepts progression, not public data rights, release approval or future real-data decisions.

- Add a separate eight-card tutorial and second 12-card board with tied optima. Preserve the existing board's identity, revision, order, weights and checksum. New original fixtures reuse the drawings and are independently enumerated. Add a fixture index without the future catalog/export pipeline.
- Persist validated drafts and immutable first completions behind a narrow repository. Include puzzle/dataset/metric/scoring/generator identities and recompute saved results. Selection and undo stay transient; storage and clock are injected at the data boundary.
- Preserve invalid/unsupported records until confirmed reset of only the affected invalid record. Valid first results cannot be cleared by this recovery action. Denied access, quota or failed read-back produces an explicit session-only fallback. Re-read completions before writes; do not claim atomic multi-tab enforcement.
- Completed puzzles open saved results. Replay starts fresh and makes no persistence calls. Tutorial completion is separate from practice; skipping opens the first practice without marking the tutorial complete. Play offers an incomplete tutorial when no nonempty draft exists; Continue resumes the most recently edited nonempty draft, with index order breaking timestamp ties. Next follows practice-library order.
- Undo reverses creation/removal, not selection. Confirmed clear also clears history. Follow PLAN's pair-color requirement while retaining numbers, dashed paired boundaries and partner names. Never recolor artwork or encode similarity in these colors.
- Add Rules/Credits and recovery for malformed library/puzzle/progress, missing images and blocked storage. Keep native controls, focus/status, responsive Grid and no required motion or dragging. Reuse existing dependencies.
- Preserve the app running on dev port 5173. Permit an explicit test-preview port through MATCHBOX_TEST_PORT; default stays 5173, with strict occupied-port failure and no reuse of an unknown server. Verify on 5174 while the owner's app is running.

Record evidence and limits in the Milestone 2 report. Stop before Milestone 3. No datasets, deployment, commit/push, additional infrastructure or license changes are authorized by this milestone.

## 2026-11-27 — Eight-card default and two-row layout

The owner requested eight images instead of twelve, arranged in two rows of four, before proceeding to the next milestone. This supersedes the provisional 12-card default for local standard play. The tutorial remains eight cards. Keep four columns at phone and desktop widths; preserve keyboard/touch controls, text labels, pair colors and non-color markers.

Create revision-2 practice puzzles using the original eight-object subsets and unchanged integer edge weights. The default library now loads index-v2.json (bundle synthetic-library-v2) under the existing index schema. Keep revision-1 puzzle/index files and their checksums unchanged. Saved 12-card drafts/results remain at their original revision-1 keys; new eight-card boards start separately. Do not migrate or reinterpret old scores. The scoring algorithm/version is unchanged: the new greedy-trap board has optimum 330 and greedy total 240 (61.1 points); the tied board has optimum 400.

Update the current specifications, UI copy, provenance and regression tests. Retain historical 12-card oracle coverage and add exact 105-matching verification for each eight-card practice board. No data acquisition or next-milestone work is authorized.

## 2026-11-27 — Supplied images and interchangeable embeddings

The owner confirmed that images in data/object_images_CC0 are free for any purpose, including commercial use. Accept and record this image copyright clearance. The image confirmation is distinct from embedding/metadata/derived-weight permission and public-release approval.

The owner initially supplied data/srf_things_35d.csv, then explicitly replaced it with data/wrangled_embeddings.csv during this documentation update. Use the replacement as the current candidate; do not continue with a 35-D configuration or require SPoSE-66. Read-only inspection found 1,854 unique IDs in unique_id, 49 named dimension columns, 90,846 finite numeric coordinates including 68 negative values, no zero vectors, and exact filename-stem matches to the 1,854 JPGs. Source hash and inspection limits are recorded in docs/local-data.md. Model family/training method and separate embedding rights are not inferred.

Future implementation must support explicit, interchangeable offline embedding profiles: file/schema/dimensions, ID mapping, input hashes, numeric policy, similarity/normalization/quantization and independent rights. The supplied profile accepts signed coordinates. If derived weights are negative, use explicitly versioned signed integer puzzle/progress contracts and symmetric quantization; never silently clip/shift data to fit fixture-v1. Changing an embedding/configuration creates new metric and puzzle identities/revisions with separate saved results. Existing fixture contracts/results remain unchanged.

Update AGENTS, SPEC, ARCHITECTURE, PLAN and README accordingly. Keep supplied raw paths ignored, outside public/build staging. This request updates persistent requirements and data status only: no ingestion, weight generation, solver, real-data bundle, browser model selector, download or deployment was implemented or authorized by this update.

## 2026-11-27 — Milestone 3 authorized import/catalog and supplied license

The owner explicitly requested completion of Milestone 3 using the supplied images and replacement embedding, then supplied THINGS-data CC BY 4.0 license evidence in response to the file-specific provenance question. Record that evidence and its attribution/change obligations independently from the accepted image clearance. The reference-image and third-party MATLAB exceptions do not cover the separately cleared CC0 collection and no MATLAB code is used. Exact upstream download, prior wrangling history and model interpretation are not established. Owner public-release approval remains false.

- Implement a small offline import/validate CLI only. Use explicit profiles with expected hashes, ID/ordered dimension columns, shape, signed/nonnegative policy, image settings and provisional metric configuration. Preserve signed values unchanged in sorted float64 rows; record the actual filename join and its hash. New profiles are independently versioned; no fixed dimension count is built into the loader.
- Add NumPy 2.5.5 and Pillow 13.0.0 with pinned runtime/test dependencies. NetworkX belongs to Milestone 4 and is not added. Ship JSON Schemas with the Python package; maintain offline TS shapes and shared self-authored contract examples without introducing real catalogs into browser code.
- Accept extracted image directories only; reject archives and unsafe/ambiguous mappings. Hash/decode/color-manage/orient/resize/strip metadata and encode WebP without enlarging. Record corrupt images and exclude duplicate processed content. Only explicitly visually reviewed, source-checksum-bound images enter the local eligible pool.
- Review 47 initial images at tile scale; approve 40 for local candidate use and exclude seven with recorded reasons. Unreviewed content remains ineligible. Local catalogs retain all concepts plus rejection/review evidence; they are private intermediates, not future public asset catalogs.
- Stage and validate before publishing to a new output directory; refuse overwrites. Include source/configuration/mapping/output hashes, rights/review evidence and tool versions in immutable provenance. Public validation always rejects a local catalog, even when artifact rights are cleared; no public export exists yet.

Actual import counts, ten mapping checks, reproducibility and verification results are recorded in docs/milestone-3.md. Stop for owner review before Milestone 4. No weights, solver/generator, model selection UI, real-data gameplay, downloads, infrastructure, deployment or commit/push are authorized by this milestone.

## 2026-11-27 — Owner requests no local image exclusions

The owner challenged the initial conservative filter for people/body parts and requested: “Add to PLAN.md to reconsider this later. in the mean time, don’t exclude any images”. This supersedes all seven initial content exclusions and the restriction to 40 individually inspected images. Include all 1,854 supplied images in the local eligible pool now. Do not filter the current pool for people, body parts, branding, identifying text, recognition concerns or lack of individual inspection. Reconsider criteria with the owner during Milestone 5 using actual gameplay examples; do not restore content exclusions before agreement on concrete criteria.

Use the existing explicit approval contract: data/work/review/all-images-local-v1.json records owner authorization for every supplied source-image checksum, without claiming that all images were individually inspected. The importer contract and integrity checks do not need alteration; create a new immutable catalog at data/work/catalogs/wrangled-49d-all-images-v1. Retain earlier restricted catalogs and their reports as historical evidence. Public-release approval remains false. No new milestone, public export or browser real-data integration is authorized by this adjustment.

## 2026-11-27 — Milestone 4 authorized offline generation/export

The owner explicitly requested completion of Milestone 4. Use the all-images local catalog, retaining all 1,854 owner-approved images without content filtering. Dot product/no normalization and signed half-away-from-zero quantization at scale 1000 remain an explicitly versioned experiment; source-model interpretation is not inferred. Actual corpus edge signs and sampled raw-versus-quantized optima are audited. Public release approval remains false.

- Add pinned NetworkX 3.7 as the maintained integer solver, maximum-cardinality matching enabled. Independently enumerate through 12 cards, verify exact optima and use the lexicographically first optimal matching. Record greedy, optimum, baseline, distinct runner-up, ties, near-optimal fraction and minimum. Reject degenerate boards and unsafe values rather than altering weights.
- Introduce separate puzzle-v2/progress-v2 signed contracts. Preserve fixture-v1/progress-v1 schemas and historical results. Hash complete source/profile/mapping/vector/configuration/algorithm identities into the metric; independently version seed/configuration/generator and content-hashed puzzles/bundles. Progress v2 also separates keys by full metric identity and recomputes scores on read.
- Use deterministic uniform and overlapping-neighborhood generation with separate sampling/display streams. Generate 50 candidates per strategy and select 24 across the observed normalized greedy-regret range, 12 per strategy, for later owner review. Selection is not evidence of human difficulty, recognition quality or public approval.
- Export only selected puzzles, referenced optimized assets, minimal credits/provenance and an exact manifest. Public export additionally requires independent cleared rights, owner release approval and explicit candidate/asset allowlists bound to that catalog/batch. Real-data public export remains rejected; tests use only self-authored data for the approved-public success case.
- Prepare the static browser repository adapter without selecting a real-data app mode. Actual production-browser signed-flow tests use synthetic prepared data; real integration/model copy/unit formatting, owner candidate review and playtesting remain Milestone 5. No data download, infrastructure, deployment, commit or push is authorized.
- Fix Windows output staging: keep temporary contents private while validating/publishing, then restore inherited workspace access using built-in icacls. This prevents a sandbox-created validated bundle from remaining inaccessible to the owner/browser server. Regression tests cover inherited ACLs, nested publication and failure cleanup; production browser verification exercises cross-account readability.

See docs/milestone-4.md for actual outputs, identities, measurements, checks and limits. Stop for owner review before Milestone 5.

## 2026-11-28 — Milestone 5 playable real-data integration; owner validates afterward

The owner requested: “Work on milestone 5, Make the real puzzles playable. Once the real puzzles are fully playable with proper scoring based on real similarity I will validate it.” This explicitly sequences implementation and automated verification before the owner's gameplay validation. Keep all 24 M4 candidate boards available; do not invent subjective/manual playtest results or filter images. The full 1,854-image source pool remains eligible, and public release approval remains false.

Connect the existing prepared static adapter through a small real/fixture bootstrap. This checkout auto-opens the installed real library; explicit ?mode=real and ?mode=fixture remain available. Real Play/Continue opens actual photos directly, with the original drawing tutorial optional; synthetic demo behavior and progress remain separate. Preserve all puzzle IDs/revisions/weights/solutions and exact score arithmetic. Format scale-1000 weights/totals to three decimals and use actual model copy/provenance/credits.

Add local staging and an explicit local build command, using only existing Node/Python tools. Default builds now stage demo assets only, preventing ignored local data from entering fixture CI or accidental normal build output. Local builds validate and include only the active minimal bundle. No runtime Python, new dependency/infrastructure, deployment, data acquisition or telemetry is introduced. Existing localhost:5173 was verified to auto-open the real library without terminating it.

Document actual test results, browser screenshots and the independent Python/UI score comparison in docs/milestone-5.md. Stop for the owner's recognition/fairness/fun validation before Milestone 6 or metric changes.

## 2026-11-28 — Owner validation and Milestone 6 local hardening

The owner confirms that the images are recognizable and scores feel reasonable; perfect scores were relatively easy but acceptable for this stage. The owner requested completion of Milestone 6. Retain the embedding, metric, scoring, images and eight-card 2×4 layout. No content exclusion is restored; all 1,854 supplied images remain locally eligible. Feedback is owner-only, not a 5–10-person study or a claim that every board/photo was inspected. Public approval remains false.

Harden malformed-library recovery and focus, isolate an unavailable optional tutorial from real play, and enforce fixture/build file allowlists with checksums. Add desktop/mobile WebKit to the existing browser checks without new dependencies. Version the app release candidate 0.1.0 independently of the offline package 0.2.0 and existing immutable puzzle/metric identities. No new infrastructure, dataset, telemetry, deployment, metric or scoring change. Final test evidence and outstanding release gates are recorded in docs/milestone-6.md.

## 2026-11-28 — Milestone 6 limitations accepted; local source commit/tag authorized

The owner explicitly accepted the previously presented local-MVP limitations: owner-only gameplay feedback in place of recorded individual ten-board review/multi-person playtesting, and deferred native screen-reader speech and physical iPhone tests. Keep their not-run status explicit; automated keyboard/accessibility-state/Chromium/WebKit checks passed within their documented scope. The owner also authorized a reviewed source-only local commit and v0.1.0 tag. Include application/pipeline code, documentation, pinned dependencies and self-authored fixtures; exclude supplied images/embeddings, generated real data, private evidence, environments and build outputs. This authorization permits no push, public release or Milestone 7 work.

## 2026-12-01 — Support the owner's installed Node 26 toolchain

The owner reported npm ci failing with EBADENGINE on Node 26.14.0/npm 11.21.3. The application engine range unnecessarily admitted only Node 24 even though all locked dependency engine ranges accept the installed Node 26 version. Expand matching root manifest/lockfile ranges to >=24.22.3 <25 || >=26.14.0 <27; keep engine-strict=true, npm >=10 <13, pinned dependencies and .nvmrc's reproducible Node 24 default. Extend the existing fixture CI matrix to 24.22.3 and 26.14.0. Update README/local release setup instructions. No gameplay, data, dependency versions, release identities or future-milestone scope changed; no new commit/tag or public release was requested.

Local Node 26.14.0/npm 11.21.3 checks: npm ci --offline --no-audit --no-fund installed 232 locked packages successfully; npm run lint, npm run typecheck and npm test passed (125 tests in 10 files). npm run build and the fixture release audit passed (22 files; no installed real data). Manifest/lock engine ranges agree, accepting the verified Node 24/26 versions and rejecting Node 20/25/27. Remote CI is not claimed as run. Python implementation is unchanged and its full suite was not rerun for this toolchain-only fix.

Node 26 production verification also passed: fixture browser suite, 105 tests (1.3 minutes), and npm run build:local plus the local built-bundle audit (232 files, public approval false). The targeted actual real-bundle browser suite, npm run test:e2e -- tests/e2e/real.spec.ts with MATCHBOX_REAL_BUNDLE=data/work/bundles/wrangled-review-final-v1 and MATCHBOX_TEST_PORT=5174, passed all 10 tests (25.4 seconds), checking every real board/photo and exact scoring/reload/replay in five browser projects. Both browser commands exited 0; no tests were skipped. Only the existing NO_COLOR/FORCE_COLOR warning appeared. Changes remain uncommitted; the previously authorized v0.1.0 tag is unchanged.

## 2026-12-01 — Optimal-pair explanations authorized

The owner requested an explanation feature using labeled embedding dimensions and then requested implementation of the reviewed plan. Selected preferences: optimal pairs only; up to three labels with minimal horizontal bars and no visible contribution values; bars scaled independently within each pair.

Implementation uses the largest positive raw coordinate products for the current unnormalized dot product, with profile-order tie breaking, explicit negative-times-negative qualification and no inference about human perception. Explanations summarize pair similarity; the verified matching total establishes global optimality. Labels retain source wording and existing attribution; owner review of label quality remains a local follow-up.

Explanation sidecars and bundle-index v3/provenance v2 carry independent versions and hashes. Enrichment changes bundle identity but preserves puzzle-v2 bytes, metric/scoring identities, progress keys and first completions. Existing bundles remain supported; explanation failures leave valid results usable. This authorizes local feature integration and a new staged bundle, not hosting, public release, metric changes or commits/pushes.

## 2026-12-16 — Tabletop redesign direction

See the [illustrated design direction](design-direction.md) for the reference artwork, interaction proposals and demo review criteria.

The owner chose “The table in six poses” as the primary UI reference from the first design review. Keep the sleeve illustrations, especially the bird and trees. Carry their graphic style into the controls and table. Retire the editorial page treatment, separate “Your pairs” list, per-row Remove controls and visible photo captions for the redesign.

The photos themselves should come together so the arrangement shows which pairs exist. Players should be able to separate a pair directly on the board. Preserve accessible object and partner names, neutral photographs, blind play, Undo, scoring, model explanations and first results.

Explore richer animated, illustrated flames with score-dependent silhouettes and motion. Replace the realistic teak and brass rail with an expressive mid-century sculptural holder. Keep the holder for the finale.

These are creative decisions for the next mockups. The exact placement and separation interaction, flame mapping and holder shape still need visual review. No implementation, new daily scoring rule, release or migration is approved here.

## 2026-12-16 — Strike study interaction

The owner selected a left-to-right stroke starting at the left edge. The box moves away while the struck match travels from its release point to centre, with the flame and score appearing in the same scene. This applies to the isolated tabletop demo. Keyboard, instant reveal and reduced motion remain available.

## 2026-12-16 — Continuous tabletop demo

The owner selected a playable three-round study and preferred the simplified Grove holder, with Sunburst also a favourite. Use Grove for this demo and retain Sunburst in the separate holder study. Each match reflects its own locked round score. The sum out of 300 is provisional for visual review. The demo leaves practice records, scoring rules and daily scheduling unchanged. Advanced 3D rendering is the next exploration after review.

## 2026-12-16 — Advanced 3D study

The owner requested a separate exploration of physical motion, materials, lighting and shadows in the established mid-century style. The studio uses Three.js for the sleeves, drawer, matches and Grove. Its angles, lighting presets and illustrative flame levels are for visual review only. Renderer adoption in the game remains open.

## 2026-12-16 — Upright final reveal

The owner endorsed the 3D models and requested an upright centerpiece. Keep the overhead perspective for pairing. At the final reveal the camera descends toward the tabletop to show Grove standing on its foot. The 3D study demonstrates this with sample scores. The camera timing and scoring presentation remain under review.

## 2026-12-19 — Playable 3D matchboxes

The owner selected the studio matchboxes for the playable demo. Use one sleeve and drawer through opening, dealing, gathering, closing and striking. The drawer holds prints and the face carries the striker. Preserve accessible photo buttons, score locking, the illustrated fallback and the upright Grove finale. Daily challenges and web publication follow review of this demo. The public asset list and release approval remain open.

## 2026-12-19 — Match exits and desktop spacing

The owner wants scored matches to leave the scene when advancing. Leave each used slot empty and reveal the three flames together at Grove. Enlarge the box and matches and align both props with the photographic grid on desktop, including the open drawer in the box height.
