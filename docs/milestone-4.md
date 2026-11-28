# Milestone 4 — Offline weights, optimizer and generator

Completed for owner review on 2026-11-28. Stop before Milestone 5.

## Delivered behavior and boundaries

The offline CLI now supports import → generate → validate → export into new explicit directories. Generation consumes the validated profile-bound local catalog, computes deterministic float64 dot products without normalization, symmetrically quantizes to signed integers at scale 1000 and records complete source/profile/mapping/vector/configuration/algorithm/tool identities. Self-pairs are forbidden and matrix diagonals are zero. No coordinates are clipped, shifted, padded or normalized. No shared model cache is reused; private weight files and batches are bound to the complete identity and checksum.

NetworkX 3.7 computes maximum-weight maximum-cardinality perfect matchings using integer weights. Independent recursive enumeration verifies every accepted board through 12 cards, chooses the lexicographically first tied optimum and supplies exact diagnostics. Degenerate or invalid boards are rejected, never repaired by changing weights. Python and TypeScript use the existing chance-adjusted floor-to-tenths formula, including negative totals/optima and exact perfect equality. A player total above the verified optimum is corruption.

Uniform and overlapping-neighborhood strategies have deterministic sampling streams, with separate per-board display streams. The private batch records seed/configuration and hashes, every accepted candidate, rejected candidate reasons, raw-versus-quantized audits and a pending review shortlist stratified across observed normalized greedy regret. This is not human difficulty calibration or editorial approval.

The minimal static exporter emits only referenced images, per-board weights/solution, small index/catalog, attribution/provenance and an exact checksum/size manifest. Validation rejects unsafe/missing/extra references, duplicates, corrupt totals, mismatched content identities, unknown/unapproved permissions and invalid release profiles. Public export additionally requires owner public approval and exact candidate/asset allowlists bound to one catalog/batch. Current actual owner public approval is false.

Separate packaged puzzle-v2/progress-v2 schemas and discriminated TS types support signed weights/results. Fixture-v1/progress-v1 schemas and saved keys/results remain unchanged. Progress v2 includes the full metric in its key and validates all identities and recomputed scores. The prepared static browser repository adapter is implemented and tested; the app still selects the existing fixture library. Real-data mode, model explanation/unit formatting, manual candidate review, image-criteria reconsideration and playtesting belong to Milestone 5.

All 1,854 images remain eligible under the owner's no-exclusions decision. No people/body-part/branding/recognition filter was introduced. Only the images referenced by the selected review boards are copied to a static export; this is payload minimization, not exclusion from the source pool. No datasets were downloaded, no additional infrastructure or service was introduced, and nothing was deployed, committed or pushed.

## Actual real-data run

Source: data/work/catalogs/wrangled-49d-all-images-v1/catalog.json, the owner-approved full pool. Embedding: 1,854 × 49 unchanged float64 vectors from wrangled_embeddings.csv, including 68 negative coordinates. Configuration: pipeline/configs/candidates-v1.json; seed 20261127, eight cards, 50 candidates per strategy, neighborhood size 32, 24 selected for review.

| Measurement | Actual result |
|---|---|
| Source eligible pool | 1,854; zero image exclusions |
| Unordered corpus edges | 1,717,731 |
| Raw negative / quantized negative / zero edges | 0 / 0 / 0 |
| Quantized edge range | 52 to 9,288 |
| Accepted candidates | 100: 50 uniform, 50 neighborhood |
| Rejected attempts | 0 |
| Review shortlist | 24 pending: 12 from each strategy |
| Matchings exhaustively checked per actual board | 105 |
| Smallest accepted score denominator | 1,311 (all positive) |
| Static bundle puzzles / referenced images | 24 / 181 |
| Static files / total bytes | 209 / 6,408,885 |
| Per-board puzzle JSON + referenced image payload | 197,403 to 428,989 bytes |
| Private weight matrix bytes | 27,498,656; never exported to browser |
| Final generation durations | 19.41 and 17.57 seconds, concurrent repeat runs |
| Final export durations | 22.36 and 23.79 seconds, concurrent repeat runs |
| Repeatability | Both generation files and all 209 bundle files byte-identical |

Negative coordinates do not imply negative dot products; actual edge signs were audited rather than assumed. Signed replacement models are supported and covered by explicit synthetic negative-weight/negative-optimum cases.

| Diagnostic | Uniform (50 boards) | Neighborhood (50 boards) |
|---|---|---|
| Greedy-suboptimal boards | 21 | 35 |
| Normalized greedy-regret minimum | 0 | 0 |
| Median | 0 | 0.179748 |
| Maximum | 0.385659 | 0.685643 |
| Boards with tied optimal solutions | 0 | 0 |
| Near-optimal arrangement fraction range | 1/105 to 7/105 | 1/105 to 3/105 |
| Raw optimum lost by quantization | 0 in this sample | 0 in this sample |

Normalized greedy regret is `(n-1)*(O-G)/((n-1)*O-T)`. Near-optimal means within 5% of the optimum's improvement over the chance baseline; the threshold is checked with integers. The runner-up is the best strictly lower total, not just the next matching when ties exist. The batch stores exact rational baselines/fractions and integer totals. On all 100 sampled boards, the raw-optimal matching's quantized total matched the quantized optimum and the representative quantized optimum had zero raw regret. This observation is limited to these samples and is not a general guarantee that quantization preserves optima.

## Final artifacts and identities

Private generation directories:

- data/work/generation/wrangled-candidates-final-v1
- data/work/generation/wrangled-candidates-final-repeat-v1

Each contains batch.json and weights.npy. `batch.json.candidates` contains IDs/display order, strategy/ordinal, diagnostics and raw audit. `batch.json.reviewSelection` is the candidate review manifest: 24 candidate IDs, selection reasons and pending status. None was manually accepted as a final gameplay board in this milestone.

Minimal local export directories:

- data/work/bundles/wrangled-review-final-v1
- data/work/bundles/wrangled-review-final-repeat-v1

Each contains index.json, catalog.json, provenance.json, manifest.json, 24 puzzle JSON files and 181 optimized images. There are no CSVs, embeddings, dimension labels, full matrices, full catalogs, reviewer identities or private evidence paths in these exports. The public allowlist file would be a separate required input/output for a public profile; none exists for the actual local export. Earlier ignored intermediate v1 outputs remain historical iterations and are superseded by the `final-v1` paths documented here.

| Identity | Value |
|---|---|
| Source catalog SHA-256 | cec1f9758be3c716bc1604a725eacaf412b4cff6aa1033f14e6bb88ac5271ea9 |
| Metric version | dot-44d52511be078cc2cd09661cc833872c84189c780558d1150f13f12cede227a8 |
| Generator configuration SHA-256 | fb11c17b181212ce3265f735fe012478e365f6351c702eb147f61e4500fd2129 |
| Batch ID | 52b7925fe195b4479b9afa2dc8a7954cd856e655126c3399a836bd6bb0c61d4c |
| Batch file SHA-256 | 2a64e9f9735bcfede9005f7e296cabbb1befe9626953a74b255aab4f45b614a8 |
| Weight file SHA-256 | 02646e03b6964e5dd65dc0fd48821d786a3c229fe7d8dbb5285faeff47e3ba98 |
| Bundle ID | bundle-95afc5d5f61d7667b73ef8b0ecd1f44c7d27bb02815ffadb437de0ccd196fad9 |
| Bundle manifest SHA-256 | 707db0b6abcc27b08a101eb3bf7e926bbb46e28ae6b90c15e02b69db46c0bd3f |

The metric algorithm is signed-dot-q1000-v1, quantizer signed-half-away-q1000-v1, generator candidate-v1, scoring chance-adjusted-v1, prepared puzzle/progress schema 2, private catalog/batch/config/manifest schemas independently versioned. Content-hashed puzzle IDs include the board, image/order, weights, solution, model/scoring/generator and provenance. Replacing a model/configuration produces separate identities and progress; it cannot rescore historical results.

## Commands and actual verification

Exact real-data import/generate/validate/export commands and prerequisites are in README. All npm commands used Node 24.22.3 and npm 10.7.0 through its documented bundled-Node invocation. Python commands used .venv/Scripts/python.exe, Python 3.12.6. Runtime packages are pinned, including NumPy 2.5.5, Pillow 13.0.0, NetworkX 3.7 and jsonschema 4.26.0. The installed CLI/package is matchbox-data 0.2.0. No new frontend dependency was added.

| Command/check | Actual final result |
|---|---|
| pip install networkx | Pass; 3.7 resolved and pinned |
| pip install --no-build-isolation --no-deps -e ./pipeline | Pass; package 0.2.0 |
| python -m pip check | Pass; no broken requirements |
| npm run lint | Pass; zero warnings |
| npm run typecheck | Pass |
| npm test | Pass; 111 tests in eight files |
| npm run build | Pass; real production build; app JS 386.41 kB, gzip 116.76 kB |
| npm run test:e2e with MATCHBOX_TEST_PORT=5174 | Pass; 42 production-preview Chromium tests; 21.7 seconds |
| python -m pytest pipeline/tests -q | Pass; 129 tests; 77.94 seconds on final full run |
| python pipeline/tests/golden_cases.py | Pass; regenerated shared self-authored signed vectors; pytest verifies currentness |
| python -m matchbox_data generate with README flags, twice | Pass; 100 candidates, 24 selected; counts/times above |
| python -m matchbox_data export with README flags, twice | Pass; local 24-board minimal bundles; counts/times above |
| validate --generation ... --source-catalog ... (final paths) | Pass; complete deterministic recomputation and input binding |
| validate --bundle data/work/bundles/wrangled-review-final-v1 | Pass; math, identities, rights, manifest and all references |
| Same bundle validation with --release-profile public | Expected rejection, CLI exit 2: local bundle is not approved for public use |
| Actual export --release-profile public | Expected rejection, CLI exit 2: owner public-release approval required; no output created |
| Full final-run byte comparisons | Pass; two generation files and all 209 export files |
| pip wheel --no-deps --no-build-isolation --wheel-dir data/work/package-check-m4 ./pipeline | Pass; all 14 authoritative schemas and new pipeline modules included, no source data/assets |
| git check-ignore actual sources, generation and export | Pass; all local data/output paths ignored |
| Final dist inspection | Pass; no generated, CSV, NPY, JPG, WebP, ZIP or private provenance artifacts; fixture-only build |
| git diff --check | Pass |

Python tests compare NetworkX against a separately implemented test oracle over eight seeds at every even size from four through twelve, with exact matching counts 3/15/105/945/10,395 and exact random expectation. All accepted/exported 12-card test boards are independently checked. Coverage includes greedy traps, optimal ties, all-equal degeneracy, negative weights/optima, complete matching validity, nonfinite and unsafe quantization, half-away boundaries, safe integer extremes, model/profile/dimensionality/source/seed isolation, immutable outputs, corrupt/missing/extra references, rights/public allowlists and staged cleanup/Windows permission inheritance.

Shared Python-generated signed goldens cover all four-card arrangements and samples plus the exact digest of every score across all 10,395 matchings of a signed 12-card case. TypeScript independently enumerates and matches those exact integer outputs. Storage tests cover v1 preservation and signed v2 reload, model-separated keys, identity/schema mismatch and immutable first completion. Existing reducer/replay/fixture tests remain green.

The prepared static adapter is exercised by TS against the actual Python-exported self-authored bundle. The production-browser test injects a signed prepared fixture and referenced self-authored WebPs through test-only response routes; it submits, reloads the v2 result and makes no external or embedding/matrix requests. It runs at desktop, 390px and 320px. The existing 39 production workflows still cover keyboard/touch, 200% text scaling, pairing/rearrangement, reload/replay, corruption and storage/image failures. No real-data app mode or new UI was introduced. The owner's development server was not stopped; preview used its separate test port.

Early verification runs failed on a mistaken legacy fixture-ID expectation, a missing HTMLImageElement type guard and Node JSON module loading. Those were corrected. Browser testing then exposed Windows protected temporary-directory ACLs: an exported fixture could not be read by the owner-account browser runner. Attempts to enable inheritance before publishing also could not rename nested trees under this restricted account. The final implementation validates/publishes a private sibling stage, then restores inherited workspace access using built-in icacls. Nested publication/failure cleanup/ACL regression tests and the final cross-account browser runs pass. Previously generated active outputs were repaired to inherit normal workspace access. A manual wheel check initially expected 15 schema files; the authoritative inventory contains 14, and exact filename/module equality was subsequently verified. No assertions were weakened to conceal a product failure and no tests were skipped.

Remote CI was not run. Fresh Linux install and new Safari/WebKit/native-zoom/screen-reader manual checks were not run here; fixture CI remains independent of supplied data. Current automated browser evidence uses Chromium. These limits do not imply a completed Milestone 6 release audit.

## Completion audit against Milestone 4

| Required deliverable/invariant | Current evidence |
|---|---|
| Profile-selected similarities, explicit normalization/quantization and actual edge-sign audit | compute_metric, pinned input identities and full 1,717,731-edge audit; no negative edges in actual supplied file |
| Signed support without changing historical fixture/result meanings | Separate v2 schemas/types/storage keys; signed/negative-optimum goldens; old v1 schemas/fixtures and all existing tests retained |
| Complete model/mapping/config identity and isolation | Metric/config/catalog/weight hashes; different-dimension replacement and changed source/seed tests; generation validation recomputes complete batch |
| Maintained perfect matcher plus independent exact oracle | NetworkX integer maxcardinality matching; independent enumeration through twelve, test oracle over seeded graphs and 12-card exports |
| Tie selection, independent score agreement and safety | Lexicographic representative, exact integer score/equality/bounds tests and cross-language all-matching digests |
| Deterministic uniform + neighborhood generation | Separate explicit seeded sampling/display streams; 50 accepted candidates per strategy, no rejected attempts |
| All required diagnostics and degeneracy handling | Batch records greedy/O/T/rational B, distinct runner-up, tie/near-optimal counts/fraction, minimum and raw audit; all denominators positive |
| Candidate review manifest and 20–30-board shortlist | 24 pending entries with reasons, 12 per strategy; no claim of human review |
| Local/public static index/catalog/puzzles/assets export | Minimal 209-file bundle; exact manifest and source/math/reference validation; public rights/owner/allowlist gates tested |
| Reproducibility with actual input/seed/config/toolchain | Two complete final generations and exports byte-identical |
| Raw-versus-quantized top-score audit | All 100 actual candidates independently enumerated for both objectives; zero raw regret in this sample |
| Browser-loadable prepared payload without runtime Python | Static repository/schema tests and actual production-browser signed submission/reload/image tests; no embeddings/full matrix/runtime service |
| Document actual runtimes/distribution, commands and limitations | Tables above, README workflow, PLAN status, architecture/contracts, decisions and local-data notes |
| No future milestone, image exclusion or infrastructure expansion | Full source pool retained; selected app remains fixture-only; no Milestone 5 review/playtest/integration, downloads, deployment, commit or push |

## Remaining gates

The 24 candidates are ready for owner review, not certified for recognition/fairness/fun. Image-selection criteria remain deferred under the owner's no-exclusions instruction. Milestone 5 must connect the prepared bundle through the existing adapter, update model copy/units, review actual boards with the owner and conduct the agreed informal playtesting. Public release still needs owner approval, final asset/candidate allowlists, release-content review, source-code licensing and name clearance. Exact upstream file/wrangling/model interpretation metadata remains unavailable and is not invented. Static answers remain inspectable; no anti-cheat, human-vote probability, difficulty calibration or research validation is claimed.

No required Milestone 4 work remains unresolved on the supplied local data and permissions. Stop for owner review before Milestone 5.
