# Synthetic puzzle contract v1

All schemas use JSON Schema draft 2020-12. `puzzle-v1.schema.json` corresponds to the readonly TS puzzle interfaces; `src/data/puzzleRepository.ts` validates unknown JSON with Ajv before pure semantic validation. Python fixture tests use the same schemas through jsonschema. There is no Python exporter in Milestone 2.

The root versions schema, puzzle revision, dataset, metric, scoring and hand-authored generator separately. `fixture-v1` weights are nonnegative integer synthetic units with scale 1, not SPoSE scores or percentages. This reader supports only `chance-adjusted-v1` and hand-authored synthetic practice/tutorial puzzles. Milestone 2 expands the reader's allowed `kind` values to include tutorial without changing existing practice payloads or their identities. Reject unsupported versions instead of guessing. Puzzle identity is `(puzzleId, revision)`; altering cards, order, weights or scoring requires deliberate revision/version changes.

The minimal fixture contract embeds each card's stable `conceptId`, visible `label` and safe relative `imagePath`. Milestone 2 adds a small fixture index; a separate asset catalog/real-data bundle remains deferred. A provenance marker records original fixture authorship; per-file hashes live in `tests/fixtures/provenance.json` and are verified by pytest. Served SVGs have intrinsic dimensions; missing-image placeholders reserve the card image area and permit name-based play.

Shape checks reject extra properties, unsafe asset paths, unsupported versions, weights outside 0..1,000,000,000, non-integers, excessive sizes and unsafe totals. Semantic checks enforce even board size 4..16, unique stable IDs, every canonical unordered edge exactly once in sorted endpoint order, correct edge totals, complete representative solution and positive scoring denominator. Player matching validation enforces exact coverage, no self-pairs/duplicates/unknown IDs. Exact scoring rejects totals above the declared verified optimum and checks arithmetic bounds. Browser runtime does not solve a board; test-only Python enumeration independently verifies fixture optima.

## Fixture index v1

`index-v1.schema.json` defines a versioned `bundleId` and ordered entries with puzzle ID/revision, kind, title and safe relative JSON path. Reject extra properties, duplicate IDs/paths and anything other than exactly one tutorial. Each loaded puzzle must match its requested identity and declared kind. The current index-v2.json bundle uses the same index schema and lists one eight-card tutorial plus two eight-card practice puzzles at revision 2. Historical index-v1.json and revision-1 puzzles remain unchanged. Display order comes from the index and each immutable puzzle, never browser randomness. Paths stay inline; this fixture index is not the future real-data catalog/export format.

## Progress v1

`progress-v1.schema.json` matches `ProgressRecord`. Records store schema/puzzle/revision/dataset/metric/scoring/generator/kind identity, canonical pairs in creation order, draft/completed status and a validated UTC ISO timestamp. Draft firstResult is null. Completion requires a full matching and a first result containing total, score tenths, exact perfect flag and completion time; values are recomputed and compared before acceptance. Completion and updated timestamps are identical in an immutable completed record.

Keys are `matchbox.progress.v1:<kind>:<puzzleId>:<revision>`. Tutorial records are distinct and excluded from practice counts. Selection, undo and all replay state are transient and never serialized. The repository exposes awaitable load/saveDraft/complete/listCompleted/resetInvalid methods, with injected storage and clock. Outcomes carry an explicit memory-only warning when durability is unavailable.

Unknown schemas, identity/version mismatch, malformed records and inconsistent scores are preserved and returned as invalid; writes cannot overwrite them. Confirmed resetInvalid removes only that invalid record; a record that has meanwhile become valid is preserved. There is no automatic migration, global clear or reset of valid first results. Writes are read back; denied access, quota and silent write failures switch the repository instance to its in-memory fallback. Existing completions are re-read before writes and returned unchanged. Multi-tab behavior remains best-effort because localStorage is not atomic.

## Versioned real-data profiles

The owner-supplied candidate is now data/wrangled_embeddings.csv (49 dimensions, including signed coordinates), superseding the earlier 35-D file and the original mandatory SPoSE-66 assumption. See docs/local-data.md. Fixture-v1 contracts remain unchanged; Milestone 4 adds separate signed puzzle/progress v2 and static bundle schemas. Metric identity is bound to complete embedding/mapping/configuration provenance. Signed totals use the same chance-adjusted score with positive denominator and exact equality, preserving historical fixture-v1 meanings. Model replacements require new puzzle identities/revisions and preserve historical results.

## Offline import/catalog v1 (Milestone 3)

For the current supplied collection, the owner has explicitly approved all 1,854 images for local inclusion pending later reconsideration in Milestone 5. The existing review contract can record this owner approval without implying individual visual inspection. Use data/work/review/all-images-local-v1.json and data/work/catalogs/wrangled-49d-all-images-v1 for the current pool; the initial 40-image restriction and seven content exclusions are historical. Source-checksum binding and separate public-release approval still apply.

The five authoritative JSON Schemas are packaged under `pipeline/matchbox_data/schemas/` so the installed CLI can validate without depending on its working directory. They describe embedding profiles, independent rights, visual reviews, local catalog and provenance. `schemas/import-catalog-v1.ts` mirrors these shapes for contract checks; `tests/fixtures/import-contract-v1.json` is produced from self-authored two-dimensional vectors and solid-color images. Python and Ajv tests both validate it. Browser application code does not import these catalogs or schemas.

Profiles declare exact CSV shape/columns, source hash/version, signed/nonnegative policy, image settings and future metric configuration. Python validates dimension consistency, finite nonzero vectors, sorted unique stable IDs, exact joins, mapping/config/source/asset hashes and eligibility. Only explicitly approved source-checksum-bound images are eligible; corrupt, ambiguous/duplicate-content and unreviewed images remain excluded. The local catalog records all imported concepts to explain exclusions; the Milestone 4 static bundle catalog includes only referenced approved assets. Output version and profile/source/mapping identities cannot silently be reused for another model.

The import directory is a local intermediate containing vectors and private provenance, always releaseProfile local/publicReleaseApproved false. Public validation fails even if artifact rights are approved. It is distinct from the Milestone 4 minimal prepared-puzzle bundle. Historical fixture/progress v1 stays unchanged; new signed contracts, metric execution and generation are implemented separately.

## Prepared puzzle/progress v2 and static export (Milestone 4)

The authoritative new JSON Schemas are packaged under pipeline/matchbox_data/schemas:

| Contract | Purpose |
|---|---|
| puzzle-v2 | Minimal per-board signed fixed-point weights, canonical solution, content/model identity and referenced image paths |
| progress-v2 | Signed saved totals with the existing chance-adjusted scoring rules and exact identity validation |
| generator-config-v1 | Explicit seed, per-strategy count, eight-/12-card board size, neighborhood size and review count |
| candidate-batch-v1 | Private input/metric/configuration/tool/weight identities, deterministic candidates, diagnostics, raw audit, rejections and pending review shortlist |
| bundle-index-v2 / bundle-catalog-v2 | Small versioned browser index and only referenced asset metadata |
| bundle-provenance-v1 / bundle-manifest-v1 | Minimal attribution/transformation/input hashes and exact exported file checksums/sizes |
| public-approval-v1 | Exact owner-approved candidate IDs and asset hashes bound to one source catalog and batch |

Puzzle and ProgressRecord TS types discriminate v1/v2; parsePuzzle/parseProgress validate each version before semantic checks. The fixture-v1 schema still rejects negative weights. Prepared v2 accepts signed weights bounded by absolute value 1,000,000,000 and signed safe totals. Canonical complete edges, matching coverage, exact totals, positive score denominator, safe intermediates and W <= O remain mandatory. Python verifies the optimum against NetworkX and independent enumeration, and checks content-hashed puzzle IDs. Browser scoring uses no solver.

Prepared progress keys include schema and full metric identity. No v1 migration or rescore occurs. The self-authored signed golden JSON and digest of every score across all 10,395 matchings of its 12-card example are checked in both languages. Source/profile/configuration changes produce separate metric/batch/puzzle/bundle identities; generation validation recomputes the entire deterministic batch rather than accepting a mismatched private weight file.

createBundleRepository loads validated static index/catalog/puzzle files at a safe app-relative path, checks model/identity/asset references and resolves image paths at the I/O boundary. The selected app repository remains fixture-only until Milestone 5. Prepared public exports require independent rights, owner public approval and exact candidate/asset allowlists. Current real-data approval remains false. Local catalogs and private candidate matrices are never browser exports.

## Local-library reference v1 (Milestone 5)

Root schemas/local-library-v1.schema.json describes the tiny Node-staged local.json reference: schemaVersion 1 and an exact bundle-<SHA-256> ID. Browser validation uses that same schema, derives a safe immutable generated/<bundleId>/ path and validates index/provenance permissions and model identities. The Node stage command validates both full source and destination bundles with the existing Python CLI before publishing the reference. This reference contains no vectors, catalog rows or weights. The selected app can now use the real repository; standalone fixture mode remains available.

## Optional optimal-pair explanations (Milestone 6A)

Packaged `bundle-index-v3.schema.json` and `bundle-provenance-v2.schema.json` add required explanation references/checksums and algorithm/hash provenance. `pair-explanations-v1.schema.json` carries puzzle/revision, metric/source identity and canonical optimal pairs with up to three positive raw contributions each (`dimensionId` is the profile column index, original `label`, finite positive `contribution`, `bothNegative`). Semantic validation checks coverage, uniqueness and ranking; source-aware Python validation recomputes products. Empty dimension lists are valid when no positive products exist. Browser fetch verifies sidecar bytes before parsing.

Legacy bundle-index v2/provenance v1, puzzle-v2, catalog-v2, manifest-v1 and progress-v2 retain their contracts. An enriched bundle has a new bundle ID, while unchanged puzzle bytes keep existing saved results usable.
