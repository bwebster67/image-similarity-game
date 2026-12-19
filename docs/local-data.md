# Owner-supplied local data — 2026-11-27

## Current inputs and rights status

- Images: `data/object_images_CC0/`. The owner confirmed that these images are free to use for any purpose, including commercial use. Accept this image copyright clearance as owner-verified; do not repeat the earlier blanket image-permission blocker. This records the owner's confirmation, not an independent legal review or public-release approval.
- Current embedding: `data/wrangled_embeddings.csv`, replacing the previously supplied `data/srf_things_35d.csv`. The replacement is the active input; the prior 35-dimensional file is superseded and is no longer present. Do not assume the replacement is SPoSE-66 or infer its training method from its filename or column labels.
- The owner subsequently supplied THINGS-data CC BY 4.0 evidence specifically in response to the provenance question about this CSV. The embedding, CSV mapping, dimension labels and permitted derivatives have independent recorded rights in data/provenance/rights-v1.json. Preserve attribution, license link and change notices; see data/provenance/THINGS-data-license.md. The reference-image exception is distinct from the cleared CC0 collection. Exact upstream download/version and prior wrangling/model metadata are not supplied. Source-code licensing, name clearance, full release-content review and owner public-release approval remain separate gates.

Keep these source inputs local and Git-ignored. Do not move them into public, publish them or download substitutes. The owner separately authorized Milestone 3 after this initial inventory; its explicit-path importer is now implemented. The running application and CI remain synthetic-fixture-only; local real-data validation is documented separately in docs/milestone-3.md.

## Initial read-only inventory (before Milestone 3)

The image folder contains 1,854 JPG files with concept-name stems. No license/readme/manifest sidecar was found; the copyright evidence currently recorded is the owner's confirmation in this conversation.

The replacement CSV has a header plus 1,854 data rows, each with 50 fields: `unique_id` plus 49 named dimensions. There are 90,846 numeric coordinate values, all finite, including 68 negative coordinates. Concept IDs are unique and match all 1,854 image filename stems exactly, with no unmatched names in either direction. This is a structural/name check, not a semantic image audit, full image decode, import or scientific validation.

CSV SHA-256: `b8ac5102b4fc18944092af4c30f5be8e698fa3c3f7e92646946cf69a86350837`.

At that initial inspection, no transformations or puzzles had been produced. Milestone 3 now adds per-image checksums, preprocessing, initial content review and a reproducible local catalog. Its actual results and output identities are recorded in docs/milestone-3.md. No pair weights, solver runs or real-data puzzles are produced in Milestone 3.

## Required interchangeable-embedding support

Import/profile support is implemented in Milestone 3 and metric execution, verified solver/generation and static export in Milestone 4. Real-data app integration remains Milestone 5. The following requirements now govern both the implemented pipeline and future replacements:

1. Select an explicit embedding profile/configuration instead of hard-coding a filename, dimension count or SPoSE-specific loader. The initial supplied profile refers to wrangled_embeddings.csv, ID column unique_id and the 49 dimension columns in their exact stored order. Treat dimension names as metadata, never as concept IDs.
2. Record profile ID, source/content version and SHA-256, expected dimensions/columns, ID mapping version/hash, numeric-value policy, similarity operation, normalization and quantization settings, and independent rights status. A replacement file must have a new content identity even when its filename or dimensions stay the same.
3. Parse to a common concept-ID → numeric-vector representation. Validate declared shape, unique IDs/headers, finite values, zero-vector policy and explicit image/concept join. Accept signed coordinates for this supplied profile; do not discard rows, clamp coordinates, take absolute values, pad/truncate vectors or silently normalize them to satisfy the former nonnegative SPoSE assumptions. Other profiles declare their own constraints.
4. Keep raw dot product as a provisional initial operation, with normalization explicitly none. Validate its suitability against source metadata; do not describe this file's dot products as human votes, probabilities or SPoSE logits without evidence. Changing model, mapping, similarity, normalization or quantization creates a new metric identity.
5. Signed coordinates may yield negative pair similarities. Audit this during weight generation. The real-data weight contract must explicitly support signed integer weights where needed, using symmetric half-away-from-zero quantization: sign(s) × floor(scale × abs(s) + 0.5). Keep scale/version explicit and bound absolute values and intermediate arithmetic. Do not clamp or shift negative similarities to fit existing fixture schemas. Introduce appropriately versioned puzzle/progress contracts if their current nonnegative fields are insufficient; preserve all historical fixture/result meanings. The existing chance-adjusted formula and exact optimum equality also apply to signed totals when the denominator is positive.
6. Bind each immutable metricVersion to the complete embedding/mapping/configuration identity in the bundle provenance. Changing embeddings creates new puzzle identities/revisions and metrics, regenerates weights/optima and uses separate saved progress. Never rescore or overwrite historical first results against a different embedding.
7. Export only minimal validated puzzle weights, solution and provenance references to the browser. Keep loading, comparisons and model selection offline. No browser embeddings, full matrix, inference service or player-facing model selector is required by this request. Keep synthetic fixture CI independent of all local inputs.

Milestone 4 implements versioned metric execution, signed puzzle/progress v2, deterministic generation and minimal export while preserving fixture-v1 payloads/results. The browser adapter is prepared but the selected app library remains fixture-only; real-data integration is Milestone 5. No player-facing model selector is implemented.

## Milestone 3 actual import result

Both full imports succeeded and all 1,857 output files were byte-identical. All 1,854 images decoded, with no processed duplicates; 40 are eligible for the local candidate pool, seven are explicitly excluded and 1,807 remain unreviewed/ineligible. The 1,854 × 49 saved vectors exactly preserve every source coordinate, including 68 negative values. Optimized images total 62,051,534 bytes. Outputs stay under ignored data/work/catalogs; the browser remains fixture-only. See [the Milestone 3 report](milestone-3.md) for identities, mapping/visual audit, actual verification and limitations. Stop for review before Milestone 4.

## Current owner-approved inclusion policy (supersedes the initial pool restriction)

The owner requested no image exclusions pending later reconsideration in Milestone 5. All 1,854 supplied images are now approved for the local eligible pool, including the seven initially excluded and all images not individually inspected. The checksum-bound owner approval record is data/work/review/all-images-local-v1.json; the current catalog is data/work/catalogs/wrangled-49d-all-images-v1. Approval records distinguish owner authorization from individual visual inspection. Prior 40-eligible/seven-excluded catalog counts above describe historical outputs, not the current policy. Public-release approval remains false. See PLAN.md and docs/decisions.md for the deferred criteria review.

Verification of the policy adjustment: `.venv/Scripts/python.exe -m pytest pipeline/tests -q` passed all 83 tests. The README import command using all-images-local-v1.json completed successfully and validated its staged catalog before publication: 1,854 decoded/eligible, zero excluded, zero unreviewed and zero duplicate images. Catalog identity: `catalog-8f5cf958db20670177bbf711ac7d8d29ecacdcf6d750f03afe6a82200e9e46e5`. Exact embedding metadata and all processed-image hashes match the prior catalog; the prior catalog retains its historical counts. `git diff --check` passed. Frontend checks were not rerun for this approval/documentation/test-only adjustment; application code and UI did not change.

## Milestone 4 output

The full 1,854-image local pool was used for weight computation and candidate sampling. All 1,717,731 unordered dot products are positive in this supplied file, despite its 68 negative coordinates. Quantized weights range from 52 to 9,288. The pipeline nevertheless supports signed replacements and tests negative weights/optima under separate v2 contracts.

Final private generations: data/work/generation/wrangled-candidates-final-v1 and wrangled-candidates-final-repeat-v1. Final minimal local review bundles: data/work/bundles/wrangled-review-final-v1 and wrangled-review-final-repeat-v1. There are 50 candidates per strategy, 24 selected for pending owner review and 181 referenced assets in the static export; this is a board shortlist, not an image exclusion policy. All 1,854 images remain eligible. The generation and all 209 exported bundle files are byte-identical across repeated runs. See docs/milestone-4.md and README for complete identities, commands, diagnostics and remaining gates. Stop before Milestone 5.

## Milestone 5 playable library

The unchanged minimal 24-board M4 bundle is staged under ignored public/generated/bundle-95afc5d5f61d7667b73ef8b0ecd1f44c7d27bb02815ffadb437de0ccd196fad9, with local.json selecting it. The app at http://127.0.0.1:5173/ now opens real photos automatically; ?mode=fixture retains the original demo. Model weights are displayed at scale 1000 to three decimals; score calculations and puzzle/progress identities are unchanged. Credits use the bundle's actual attribution/license/change records. No images or boards were excluded; owner gameplay validation remains pending. See docs/milestone-5.md and README for commands and actual verification.

## Selected dimension metadata in Milestone 6A

The current source labels and derivatives have recorded CC BY 4.0 evidence; retain the existing attribution, license link and change notices. Dimension names are supplied metadata, not verified causal explanations or guarantees of shared trait presence. Future profiles need their own rights and an explicitly supported explanation metric.

The offline exporter may now include up to three positive raw dimension products for each representative optimal pair, with selected labels and signed-coordinate qualifications, in versioned minimal sidecars. Complete dimension lists and source coordinates stay offline. This changes bundle identity only; it does not change model weights or reinterpret saved results. Public owner approval remains false. See README for the enriched export and source-recomputation commands.
