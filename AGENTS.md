# AGENTS.md — Matchbox repository instructions

## Project context

Matchbox is a local-first image-pairing puzzle. The player creates a perfect matching to maximize total object similarity; the current owner-supplied real-data candidate is data/wrangled_embeddings.csv (49 dimensions). Embeddings must be interchangeable through explicit offline profiles; SPoSE-66 is background/optional, not a required input. See docs/local-data.md. The initial goal is validating fun, not shipping a large platform. This is a working name, not a cleared trademark.

Read `SPEC.md` for product rules, `ARCHITECTURE.md` for technical contracts, and `PLAN.md` for milestone order and completion gates. These are review drafts until the owner ratifies the provisional decisions; do not treat future features as authorized work. If instructions conflict or a consequential product/rights decision is unresolved, flag it and proceed only with independent, reversible fixture work. Record approved changes in docs/decisions.md and update affected specifications.

## Workflow

- Work on the requested milestone only. Inspect existing files and tests first; preserve unrelated changes. Prefer the smallest complete, testable change over scaffolding for hypothetical features.
- Implement vertical slices and tests together. Do not download data, deploy, purchase services, change licenses, or commit/push unless authorized. Never claim tests passed if not run.
- At the end, report changes, verification commands and actual results, limitations, and what remains. Stop for owner review before starting the next milestone. Update README and relevant docs when contracts/commands change.

## Architecture constraints

- React + strict TypeScript + Vite, CSS Modules/Grid; native buttons. Use a pure reducer for game transitions. No global state library, backend, DB, accounts, cloud SDK, paid inference or routing framework for MVP without explicit approval.
- Domain code has no UI/browser/I/O/time/random dependencies. Components render state and dispatch intent. Static puzzle access and localStorage access go through narrow repositories; validate external inputs. Inject clocks and randomness at boundaries where needed.
- Python is offline only: NumPy, NetworkX, Pillow and small CLI. Use integer weights and maintained matching solver; do not reimplement Blossom. Browser gets versioned, minimal puzzle data; no embedding or full catalog matrix at runtime.
- Load embeddings through explicit offline profiles with declared ID/dimension columns, expected shape, source hashes, mapping, similarity/normalization/quantization and rights. Accept finite signed coordinates for the supplied 49-D file; do not hard-code 35/49/66 dimensions or silently clamp/normalize inputs. Model changes require new metric and puzzle/result identities; see docs/local-data.md for signed-weight versioning requirements.
- Keep JSON Schema contracts, TS types and Python export consistent. Use canonical unordered pairs and stable concept IDs. Version dataset, metric, scoring, puzzle revision, schema and generator separately. Never silently reinterpret an existing puzzle or result.

## Gameplay correctness

- Every object occurs in exactly one pair on submission; no self-pairs, duplicates, unknown IDs or incomplete submissions. Reject invalid state/data rather than fabricating results.
- Use SPEC §3.2 for exact score arithmetic, fixed-point integers, chance baseline, floor-to-tenths and perfect equality. Check safe integer bounds. Never clamp a player score above the verified optimum; treat it as corruption. Tied optimal solutions all score 100.0.
- Verify solver against independent enumeration for small boards and 12-card exports. Include greedy-trap, tie and degenerate fixtures; reproducible generation with seed/config/input hashes and pinned dependencies. Don't edit weights to force a desired answer.
- Default blind play until submit; one recorded first result, editable draft, unranked replay cannot overwrite completion. Keep UI and accessible state consistent. Static answers are inspectable; no fake anti-cheat.

## Data and release safety

- The owner has verified the copyright of data/object_images_CC0 for all uses, including commercial. Record and accept that image clearance; retain asset provenance/quality review and public-release approval as separate tasks. Do not confuse these supplied images with restricted original THINGS photos, which still require specific permission.
- The owner supplied THINGS-data CC BY 4.0 evidence for data/wrangled_embeddings.csv, its CSV mapping/labels and derivatives; see data/provenance/THINGS-data-license.md and rights-v1.json. Retain attribution, license link and change notices. Public-release approval is still false. Replacement files require their own evidence.
- Embedding files, mappings, metadata and derived weights have separate rights; the image clearance does not establish these permissions. Do not assume open access, paper/code license or noncommercial purpose grants permission. If unknown, stop public export; local use also requires applicable permission. Do not bypass access restrictions or copy lab/participant data.
- Keep `data/raw`, `data/work`, supplied image/embedding source paths, private evidence and `public/generated` ignored. Fixtures must be self-authored or clearly redistributable. Use explicit public allowlist and clean build staging; remember Vite includes files under `public` even if gitignored. Never publish local builds blindly.
- Maintain source URLs, licenses/evidence, checksums, transformations, credits, review statuses. Public release must fail on unknown/rejected/local-only artifacts, missing assets, unresolved derivative rights or no owner approval. Never add telemetry or research collection by default.

## Testing and code quality

- Use readable descriptive names, focused modules, no `any`/unchecked casts to bypass validation, no mutable global state. Comment rationale for non-obvious math and boundaries, not obvious syntax. Keep dependency lockfiles updated; justify new dependencies.
- Run applicable `npm run lint`, `npm run typecheck`, `npm test`, `npm run test:e2e`, `npm run build`, and `python -m pytest pipeline/tests`. Commands are established in milestone 0; document prerequisites and actual invocation. Fixture CI must not need credentials or licensed data.
- Test pure domain/reducer/score, cross-language golden vectors, Python import/solver/generator/export, and browser pairing/reload/replay/errors. Test mobile 320px and desktop, keyboard, focus, status announcements, zoom and non-color state cues. Avoid drag-only interactions and hover-only controls.
- New behavior requires regression tests; use deterministic fixtures, not random/flaky tests or live network. For failures, investigate and report; never skip silently or weaken assertions to pass. Validate actual production build and relevant license checks before declaring a release ready.

## Optimal-pair explanations (Milestone 6A)

- Explain only the displayed representative optimal pairs after submission. Use up to three supplied dimension labels and proportional bars scaled within each pair, without visible contribution values. Keep blind drafts, scoring and first-result persistence unchanged.
- For the explicitly supported dot/no-normalization metric, rank finite positive coordinate products before rounding; exact ties follow declared profile column order. Do not use absolute values or individually quantized terms. Qualify positive products from two negative coordinates; never infer shared presence of a trait or human causal explanations.
- Export only selected contributions in versioned, hash-bound sidecars; never browser vectors or complete dimension lists. Keep old puzzle bytes/progress identities intact, with a new bundle identity for enrichment. Missing/corrupt explanations are recoverable independently of valid scoring. Preserve separate label/derivative rights and all public-release gates.
