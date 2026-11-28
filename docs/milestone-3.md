# Milestone 3 — Authorized local import and catalog

Completed 2026-11-27 for owner review. Stop before Milestone 4.

**Subsequent owner adjustment:** The initial counts and exclusions below describe the original import. The owner subsequently requested no local image exclusions: all 1,854 supplied images are approved for local inclusion, with criteria reconsideration deferred to Milestone 5. The current approval record is data/work/review/all-images-local-v1.json and the new immutable catalog is data/work/catalogs/wrangled-49d-all-images-v1. See docs/decisions.md and PLAN.md. This is owner authorization, not a claim that all images were individually inspected.

## Scope and implementation

Implemented explicit offline `import` and `validate` commands in pipeline/matchbox_data. Profiles select CSV ID/dimension columns and order, dimensions/rows, pinned source identity, numeric policy, image settings and future metric configuration. Different dimensions/column orders use the same importer. The supplied signed coordinates are retained unchanged, with no normalization, clipping, padding or inference. The actual concept-to-filename join, source/configuration/output hashes, tool versions, rights, reviews and change notices are recorded.

The importer requires an exact unique-ID/image join and an extracted directory. Archives, unsafe paths, ambiguous mappings and invalid vectors fail closed. Pillow verifies images, applies EXIF orientation and ICC-to-sRGB conversion where provided, converts RGB/white-composites transparency, preserves framing/aspect, downsizes without enlargement, writes quality-80 WebP and strips metadata. Corrupt images and duplicate processed content remain excluded with reasons. Reviews bind source-image checksums, so changed bytes need new review. Unreviewed images cannot become eligible.

Each output is a new immutable directory. Import stages, validates all references/hashes/eligibility and publishes only on success. Catalog validation covers exact file allowlist, schemas, source/configuration identities, safe references, vector shape/policy, counts, reviews, checksums and optimized image metadata. The five JSON Schemas ship with the Python package; offline TS interfaces and a shared Python-produced synthetic example are checked in both languages. No real catalog is imported by application code.

NumPy 2.5.5 and Pillow 13.0.0 are the only added scientific/image dependencies, pinned with runtime/transitive dependencies. NetworkX, weights, matching solver, generator, signed puzzle contracts, public exporter and real-data browser integration remain unimplemented, as scheduled. No datasets were downloaded, no infrastructure added and no commit/push/deployment performed. Existing fixture gameplay and the eight-card two-row/four-column layout are unchanged.

## Actual local run

Inputs: owner-supplied data/wrangled_embeddings.csv and data/object_images_CC0. Configuration: ignored data/work/profiles/wrangled-49d-v1.json; review: ignored data/work/review/initial-v1.json; rights: data/provenance/rights-v1.json. See README for exact import/validate commands.

| Check | Actual result |
|---|---|
| CSV concepts / image files | 1,854 / 1,854; exact join, zero missing/excess/duplicate IDs |
| Imported vector shape | 1,854 × 49 float64 |
| Coordinates | 90,846 finite; 68 negative; zero zero-vectors |
| Coordinate preservation | Every parsed coordinate exactly equals its saved vector value after sorting by stable ID |
| Decoded / corrupt images | 1,854 / 0 |
| Duplicate processed images | 0 |
| Initial pool reviewed | 47 |
| Eligible for local candidates | 40 |
| Explicitly excluded | 7 |
| Unreviewed and ineligible | 1,807 |
| Source image bytes | 1,180,870,414 |
| Optimized image bytes | 62,051,534; mean 33,469 bytes, largest 137,166 bytes |
| Eligible pool image bytes | 1,284,544 |
| Output file count | 1,857 (1,854 assets, catalog, provenance and vectors) |
| Tool versions | Python 3.12.6, NumPy 2.5.5, Pillow 13.0.0, libwebp 1.6.0 |
| Full import run durations | 301.23 and 298.69 seconds, run concurrently into separate new directories |
| Repeatability | All 1,857 output files byte-identical, including catalog/provenance/vectors/assets |
| Release | Local only; owner public-release approval false |

Outputs: ignored data/work/catalogs/wrangled-49d-v1 and data/work/catalogs/wrangled-49d-repeat. The second directory is a reproducibility comparison, not another model. These directories contain raw vectors/private provenance and must never be staged into public or dist.

| Identity | SHA-256 |
|---|---|
| Source CSV | b8ac5102b4fc18944092af4c30f5be8e698fa3c3f7e92646946cf69a86350837 |
| Catalog file | d41c592913188bd2919f8c70a08b629bce197d7ca445feeac0b0fd1a65c43d31 |
| Provenance (catalog identity) | 3921bca31e03a66c9ae1db513d00b738323812716a191341d86ddbfdd237877a |
| Profile | 8e95e99f273f3050f8a58cb11aa234a49fed3878c7a8befb3a8d5d01986f2077 |
| Actual image join | 9f09c75bb7961693c466aa8f83d13b7493828a9a2c3d2f5149da59ce11e5cacc |
| Image source inventory | e665ad5b3cf6145f23b7e465e884194bedce70f950e22d0f6afa6bd3d4143f07 |
| Vectors | 99ceeff5e44bc0c74102903230e0daa3a95c8424371980ec268348a301294b8e |

Catalog ID: `catalog-3921bca31e03a66c9ae1db513d00b738323812716a191341d86ddbfdd237877a`.

## Visual review and ten mapping checks

Inspected three labeled contact sheets under ignored data/work/review at approximately 210px tile scale. Then inspected an eight-object contact sheet made from the actual optimized catalog assets (processed-sample.jpg); objects remained recognizable with preserved framing/colors. This is an initial local-pool review, not a claim of a complete corpus or legal audit. The 1,807 unreviewed images remain unavailable to candidate generation.

For these ten checks, the CSV unique_id matched exactly one filename and the pictured content matched the concept. CSV line numbers are one-based including the header; source hash prefixes identify the inspected bytes. Full source hashes are retained in provenance/review.

| Concept/content verified | CSV line | Image filename | SHA-256 prefix |
|---|---|---|---|
| aardvark | 2 | aardvark.jpg | 8fb376faad91 |
| abacus | 3 | abacus.jpg | acb7c286fac4 |
| acorn | 5 | acorn.jpg | 66388c815823 |
| anchor | 23 | anchor.jpg | 410dae983ebb |
| apple | 32 | apple.jpg | ec9bb35cc77a |
| artichoke | 41 | artichoke.jpg | ae4146b6b6cb |
| asparagus | 44 | asparagus.jpg | 98b078b875d1 |
| avocado | 45 | avocado.jpg | b3abc86f9645 |
| banana | 65 | banana.jpg | 46cc39d7850c |
| carrot | 279 | carrot.jpg | d023151b52bb |

Approved local pool: aardvark, abacus, acorn, anchor, apple, artichoke, asparagus, avocado, backpack, balloon, banana, bandage, banjo, barrel, basket, bathtub, beachball, bell, belt, blender, book, bottle, bowl, broccoli, broom, bucket, butterfly, cactus, candle, carrot, cauliflower, celery, chair, cherry, chessboard, coconut, glass, lemon, mug, pear.

| Excluded concept | Reason |
|---|---|
| accordion | Visible performer and instrument branding; defer rights-sensitive content. |
| airplane | Visible airline livery/branding; defer. |
| bagel | Small hard bread rings ambiguous at tile scale; defer recognition review. |
| beaker | Photograph shows conical flasks and a graduated cylinder, not an unambiguous beaker. |
| binoculars | Visible manufacturer branding; defer. |
| boat | Visible identifying text on hull; conservative initial-pool exclusion. |
| clock | Visible manufacturer text on clock face; defer. |

The beaker finding illustrates why filename equality alone does not establish visual mapping quality. Exclusions preserve the underlying source and weights are never altered to favor an answer.

## Rights and attribution

The owner's image copyright clearance covers all uses, including commercial. The owner separately supplied THINGS-data CC BY 4.0 evidence in response to the specific question about this embedding. Separate rights entries record images, embedding, CSV mapping, dimension labels and derivatives. The evidence, authors/title, license link, exceptions and transformation notice are retained in [THINGS-data-license.md](../data/provenance/THINGS-data-license.md) and [rights-v1.json](../data/provenance/rights-v1.json).

The restricted reference-image previews are distinct from the supplied CC0 collection. No original restricted THINGS images were acquired, and no excepted MATLAB code is used. Public owner approval remains false. Even if it were true, the validator rejects local catalogs as public bundles because they contain raw vectors/private provenance; a future minimal exporter must enforce separate release allowlists.

## Verification actually run

All npm commands used Node 24.22.3 with npm 10.7.0 through the README's bundled-Node workaround. Python commands used .venv/Scripts/python.exe, Python 3.12.6.

| Command/check | Actual result |
|---|---|
| pip install --no-build-isolation --no-deps -e ./pipeline | Pass; matchbox-data 0.1.0 installed |
| python -m pip check | Pass; no broken requirements |
| pip wheel --no-deps --no-build-isolation --wheel-dir data/work/package-check ./pipeline | Pass; wheel contains all five packaged schemas and no source data/assets |
| npm run lint | Pass; zero warnings |
| npm run typecheck | Pass |
| npm test | Pass; 101 tests in six files |
| npm run build | Pass; actual production output built |
| npm run test:e2e, MATCHBOX_TEST_PORT=5174 | Pass; 39 Chromium tests, desktop/390px/320px, production preview; 23.3 seconds |
| python -m pytest pipeline/tests -q | Pass; 82 tests; 11.73 seconds on final run |
| python -m matchbox_data --help / --version | Pass; import/validate help and version 0.1.0 |
| Actual import, twice, with README flags/new directories | Pass; counts and byte equality above |
| python -m matchbox_data validate --catalog data/work/catalogs/wrangled-49d-v1/catalog.json | Pass; local schema/rights/vector/provenance/asset checks |
| Same validate command with --release-profile public | Expected rejection; CLI exit 2, “Owner public-release approval is required.” |
| Exact CSV-to-saved-vector comparison | Pass for every coordinate |
| Full-repeat byte comparison | Pass for all 1,857 files |
| git check-ignore supplied CSV/images/profile/catalog | Pass; all remain ignored |
| Production artifact inspection | Pass; no CSV, NPY, JPG, WebP, ZIP, generated or provenance files in dist; fixture-only content |

Importer tests cover replacement profiles/dimensions/column order, signed preservation, invalid/malformed/duplicate/missing/extra inputs, wrong hashes/policies, zero/nonfinite vectors, exact joins, review identity/checksum binding, immutable/atomic outputs, corrupt/duplicate photos, EXIF/ICC/transparency/size bounds/no enlargement/metadata stripping, repeatability, all independent rights categories, local/public gates, unsafe archive/reference paths and corrupted/missing/extra output files. Schema shapes are checked with Python and TS/Ajv using self-authored inputs only; fixture CI needs no licensed data or credentials. Existing browser tests cover pairing/reload/replay/errors/keyboard/touch/200% text scaling and the two-row/four-column layout. Playwright emitted only the existing NO_COLOR/FORCE_COLOR environment warning.

An initial full import failed at final validation because I changed the review schema to require source-image checksums while that run was in progress. Its temporary output was discarded. Both final runs used the completed contract and succeeded. No failed output was published, and no tests were skipped or weakened. Remote CI was not run. New manual Safari/WebKit, native zoom and screen-reader checks were not run for this offline-only change; earlier UI evidence remains in the Milestone 2 report.

## Completion audit and remaining work

| Milestone 3 requirement | Evidence/status |
|---|---|
| Use provided data, no new download | Complete; source paths and hashes above |
| Record independent permissions/provenance/credits | Complete on owner-supplied evidence; separate records and notices |
| Interchangeable profile, strict signed CSV and exact join | Complete; production loader plus synthetic alternate-profile tests |
| Audit ten concept mappings | Complete; table and visual inspection above |
| Optimize/hash/validate catalog assets | Complete; all 1,854 decoded and checked |
| Review initial pool, exclude unclear/unapproved/corrupt | Complete; 40 eligible, seven excluded, 1,807 unreviewed/ineligible |
| Local allowlist separate from public approval | Complete; eligible flags checked against checksum-bound review; public rejection tested |
| Reproducible local catalog | Complete; all output files byte-identical across two full runs |
| Tests and documented commands | Complete; actual results above and README |

The exact upstream archive/download URL, earlier CSV-wrangling procedure and model/training interpretation remain unavailable; provenance explicitly records owner-provided files/evidence rather than inventing those details. The initial pool is deliberately conservative and does not certify the entire corpus. Similarity suitability, actual signed edge distribution, optimizer/generator, real-data puzzles and gameplay validation belong to Milestones 4–5. A6 (ten real playable boards) remains pending those milestones. Source-code licensing, name clearance and full approved release-content staging also remain unresolved public-release gates. There is no blocker to completion of the authorized local-import milestone on the supplied evidence.

The browser remains the existing eight-card fixture experience. Review this local catalog/report before authorizing Milestone 4; no next-milestone work has started.
