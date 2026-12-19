# Matchbox — Implementation plan

**Status:** Review draft v0.1 · 2026-11-27  
**Read first:** [SPEC.md](SPEC.md), [ARCHITECTURE.md](ARCHITECTURE.md), [AGENTS.md](AGENTS.md).

This is a sequential implementation plan for Codex, not a request to implement everything at once. Deliver one independently testable milestone at a time. Stop at each review gate and report evidence. The first playable vertical slice deliberately precedes dataset acquisition; the owner can change the interaction before building a large pipeline. Milestone evidence below and in docs records implementation; future milestones remain separately gated.

**Implementation status (2026-11-28):** Milestones 0–5 are implemented. The owner confirms recognizable images and reasonable scores, accepting relatively easy perfect scores for this stage. Milestone 6 is complete for the local MVP, with owner-accepted manual-test limitations and an authorized source-only local v0.1.0 commit/tag; see docs/milestone-6.md for evidence and deferred checks. Keep the current metric, scoring, eight-card layout and all 1,854 locally eligible images unchanged. Owner feedback does not constitute a multi-person study or individual review of all 24 boards. Public-release approval remains false. Do not start Milestone 7.

**Milestone 6A implementation (2026-12-01):** Local optimal-pair explanations are implemented and an enriched 24-board bundle is staged. Automated verification and known limitations are recorded in [docs/milestone-6a.md](docs/milestone-6a.md). Owner review of label quality/presentation remains pending; do not start Milestone 7.

**Post-Milestone 2 owner adjustment:** Default standard boards now have eight cards in two rows of four. Historical 12-card fixtures/results retain their original identities; current practice boards use revision 2. See docs/decisions.md. Milestone 3 was subsequently authorized separately; this adjustment did not itself authorize pipeline work.

**Owner image-policy adjustment (2026-11-27):** Include all 1,854 supplied images in the local eligible pool for now. This supersedes the initial seven content exclusions and the 40-image reviewed-pool restriction. Do not exclude images because they contain people, body parts, branding, identifying text or possible recognition ambiguity. Record this as owner approval for local inclusion, not individual visual inspection. Reconsider image-selection criteria with the owner in Milestone 5, using actual gameplay examples before applying any content exclusions. Public-release approval remains a separate gate; existing file-integrity validation still applies.

## Milestone overview

| # | Milestone | Depends on | Exit artifact |
|---|---|---|---|
| 0 | Repository foundation | Owner review of provisional defaults | Runnable scaffold, checks and documented commands |
| 1 | Playable fixture vertical slice | 0 | Complete match → score → reveal flow |
| 2 | Reliable local player experience | 1 | Tutorial, accessible responsive UI, persistence and replay |
| 3 | Authorized dataset import and catalog | 0; can follow 1 or 2; data access | Validated local asset/embedding catalog or explicit blocker |
| 4 | Exact offline solver and generator | 3 for real boards; fixture work can start after 0 | Reproducible verified puzzle bundles |
| 5 | Real-data integration and playtesting | 2, 3, 4 | At least 10 reviewed playable boards, playtest notes |
| 6 | MVP hardening and local release | 5 | Tested static build and release checklist |
| 6A | Local optimal-pair explanations | 6; owner feature request | Versioned explanations, post-submit bars, compatibility tests and owner review |
| 7 | Hosted daily site (future, separate authorization) | 6, permissions, owner decision | Public daily puzzle, local stats, share |

Stages 0–6 constitute the local MVP. A data rights/access blocker does not block the fixture slice, but prevents claiming completion of a real-data MVP. Milestone 7 is not a task for initial implementation. Do not implement server scoring, accounts or research collection under any current milestone.

## Milestone 0 — Repository foundation

**Goal:** Establish reproducible setup and clean boundaries with minimal tooling.

**Deliverables**

- Initialize npm React/TypeScript/Vite app at root, strict TS, ESLint and CSS Modules. Use documented compatible versions and lockfile; record Node/Python versions. Create directories only as used, with clear domain/data/UI separation.
- Create Python offline package scaffold, virtual-environment instructions, pinned requirements, pytest configuration. Set up Vitest and Playwright. No dataset download, cloud setup, database or backend.
- Add ignore rules for raw data, generated data, private rights evidence, caches, environments, build outputs. Make explicitly redistributable fixture location distinct from local-only assets. Confirm that ignored public/generated content can still enter Vite build and document release staging rule.
- Write README with exact setup/commands, current milestone and working-name/licensing caveat. Add a small decision log and fixture-only CI workflow.

**Dependencies:** Owner confirms or accepts provisional development defaults, and local development environment is available. Use npm and Python venv; no Docker required.

**Tests:** Smoke test renders app; one TS unit test, one Python test, one browser smoke; lint/typecheck/build; fixture CI does not access restricted data or require credentials.

**Completion:** Fresh checkout with documented tools can install dependencies and run development server on fixed port (proposed 5173); all available checks pass. No empty architecture framework or cloud account required.

## Milestone 1 — Playable fixture vertical slice

**Goal:** Get the core mechanic into the owner's hands immediately.

**Deliverables**

- Create a small, clearly marked synthetic fixture with self-authored images or simple original drawings/text tokens. Use a 4-card mathematical golden case and one full 12-card fixture; include fixed weights, known optimum and rights/provenance fixture marker. The user sees a playable board, not only a solver.
- Define minimal schema for puzzle/cards/edges/solution and TS types. Implement runtime validation and pure domain scoring, matching validation, canonicalization and state transitions.
- Build board grid, pair selection, creation, removal, clear/reset, progress, complete-only submit, final score and solution reveal. Start with visual simplicity. Show no live numerical feedback. Synthetic data must not be labeled human-derived.
- Use static fixture adapter from first slice. Persisted progress, full undo/tutorial, and real data are next milestones; no need to implement a generator yet.

**Dependencies:** Milestone 0. No SPoSE or image archive dependency. Design defaults D1–D4 are provisional; fixture can be replaced easily after owner review.

**Tests:** Golden example 28.9/100.0/0.0; tied optimum; malformed or incomplete pairing; no self/duplicate pairing; incomplete submit disabled; exact score and reveal match expected fixture. End-to-end select → remove → select → submit. Verify fixture 12-card optimum with independent exhaustive enumeration in test or a checked oracle; do not assume manually assigned optimum is correct.

**Completion:** Owner can complete a 12-card board in browser, understand global matching goal, and see valid score/reveal. All checks pass. Ask owner to play this before expanding UI. Record decisions on blind vs live feedback and whether the score is satisfying; adjust docs before changing contract.

## Milestone 2 — Reliable local player experience

**Goal:** Make the game usable across sessions and devices without requiring a backend.

**Deliverables**

- Complete reducer actions for undo, cancel selection, reset confirmation, lock-on-submit, replay separation. Add tutorial (8-card) and fixture practice library (at least two standard boards, including a greedy trap). Add rules and credits screens/sections.
- Implement `ProgressRepository` with validated versioned localStorage and in-memory fallback; stable identity and revision checks; draft resume, first result persistence, idempotent submission, reset confirmation for invalid progress. Keep pending selection and undo transient. Test fixture-only flow without network except localhost.
- Refine mobile/desktop layout, clear pair markers, explicit pair tray, focus and status messages. Add error states for missing image, malformed bundle and blocked storage. Keep UI minimal and touch-friendly. Use a distinct color to represent each pair when it has been selected for visual clarity.

**Dependencies:** Milestone 1 accepted. D1/D2/D4 may be revised based on feedback; any scoring change gets new scoring version and fixtures.

**Tests:** Reducer action sequences and invalid actions; undo remove/create; reset and duplicate submission; persisted draft and result; unranked replay cannot overwrite; invalid JSON/schema, quota/blocked storage; keyboard-only completion; mobile 320/390px and desktop; 200% zoom and contrast manual checks; no horizontal overflow. Playwright browser smoke plus component tests.

**Completion:** Fixture library works end-to-end with refresh, replay, keyboard and mobile; no fatal crashes on failure cases; owner can play several rounds without data pipeline. A1–A5, A7–A9 are satisfied for fixture scope (real-image check still pending).

## Milestone 3 — Authorized dataset import and catalog

**Goal:** Make real object data usable without accidentally distributing restricted content.

**Deliverables**

- Start from the supplied data/object_images_CC0 and data/wrangled_embeddings.csv, not a new download or mandatory SPoSE-66 source. Accept owner-confirmed image copyright clearance, record evidence/provenance and separately establish embedding/mapping/label/derivative rights. The current CSV has unique_id plus 49 signed dimension columns; details/checksum are in docs/local-data.md.
- Implement a small explicit embedding-profile configuration/adapter for file paths, ID and ordered dimension columns, expected dimensionality, content/mapping hashes, numeric policy and source rights. Load each supported profile into the same concept-ID/vector representation so later embeddings can replace this candidate without rewriting the importer, UI or matching solver. Never silently normalize, clip, pad/truncate or reinterpret a profile.
- Implement small explicit import CLI with paths supplied by user. Validate profile-declared shape/columns, IDs, finite signed entries for this supplied profile, zero vectors and eligible rows; audit exact join and ten known concept mappings. Record skipped/ambiguous concepts, fail on unknown row mapping. No raw triplet download needed.
- Optimize photos per architecture and maintain stable catalog and source/derivative hashes. Under the subsequent owner adjustment above, include all supplied images in the local eligible pool; defer content/recognizability exclusions and review-gated pool restrictions until reconsideration in Milestone 5. Keep decoding/integrity checks and separate public approval.
- Create credits/provenance documentation; draft request for rights holder if embedding/derivatives permission is unclear. Embedding/derivative public status stays unknown until evidence is supplied; retain the already accepted owner image copyright clearance separately.

**Dependencies:** Milestone 0 tooling; user provides accessible authorized files and rights evidence. May start after milestone 1 in parallel with UI refinement, but avoid broad simultaneous changes. OSF access failure or ambiguous rights is a blocker for real-data use, not for fixture tests.

**Tests:** Synthetic input ingestion, mismatched/duplicate IDs, nonfinite/zero vectors, valid signed coordinates and profile-specific invalid values, missing/extra rows, wrong dimensions, unsafe archive path, corrupt image, repeat preprocessing, rights profile enforcement, output references. Local authorized real-data run audits counts, shape, manual mapping spot checks and sampled asset display.

**Completion:** Reproducible local catalog with stable verified IDs and suitable images, no restricted originals or raw data tracked. Record exact numbers eligible/excluded and any unresolved rights. If permission/data unavailable, deliver validated fixture ingestion and explicitly mark real-data portion blocked. Do not automatically download substitutes or silently invent data.

## Milestone 4 — Offline weights, optimizer and generator

**Goal:** Generate mathematically valid puzzles that are promising for human play.

**Deliverables**

- Compute similarities from the explicitly selected embedding profile (provisional raw dot product, normalization none), using versioned signed quantization and appropriate signed-weight puzzle/progress contracts if needed. Test actual weight signs; do not silently clamp/shift. Switching embedding/configuration must create a new metric identity and puzzle revision/ID, preserving historical results. Cache only by complete embedding/mapping/configuration hashes; record them in provenance. Implement NetworkX maximum-weight perfect matching, exact exhaustive oracle at n≤12, deterministic tie selection and independent score validation. Generate shared golden JSON for cross-language scoring.
- Implement deterministic candidate generation with seed/config, uniform baseline and neighborhood-based strategy. Diagnostics: greedy total, optimal total, random baseline, runner-up distinct total, tie count, near-optimal fraction and minimum. Reject degenerate/invalid boards; store candidate review manifest.
- Export validated versioned index, catalog, per-puzzle JSON and assets. Separate local/public profiles; public rejects any unapproved input/derivative. Provide CLI entry points for import, generate, validate and export, with explicit output directories. Local generation should not overwrite previous bundles without intentional request.
- Generate 50–100 initial candidates per strategy or reduce based on measured runtime; select 20–30 candidates for review. Start at eight-card standard boards, not arbitrary size optimization; retain the existing 12-card oracle regression coverage. Document actual computation time and observed distribution, do not invent calibration results.

**Dependencies:** 3 for actual corpus; 0 for synthetic mathematical work. D3 approved or remains an explicitly versioned experiment. Does not require UI updates to test independently.

**Tests:** Compare NetworkX against exhaustive matching over seeded graphs and all accepted boards at n=12. Counts 3/15/105/945/10,395; tied solutions; invalid graph; all-equal weights; exact random expectation across exhaustive distribution; quantization boundaries and JS-safe integer checks. Golden Python/TS score agreement. Byte-identical export with same seed/config/input hashes and pinned environment; different seed does not promise different unique result but changes provenance. Validate paths/refs, duplicate IDs, content revisions and public allowlist rejection. Audit raw vs quantized top scores on sampled real boards. Test two profiles with different dimensions/signed coordinates, profile mismatch, changed source hash and model isolation of caches/bundles/results; include signed weights and negative optima in any new real-data contract.

**Completion:** One CLI workflow creates a deterministic, verified bundle loadable by browser without Python at runtime. Diagnostics are understandable, and all accepted boards have positive score denominator and verified optimum. No need for GPU, VLM or paid service.

## Milestone 5 — Real-data integration and gameplay validation

**Goal:** Play Matchbox with the actual intended representations and images.

**Owner sequencing instruction (2026-11-28, followed by positive owner validation):** Make the real puzzles fully playable with actual similarity scoring first; the owner will validate afterward. Deliver the playable integration and automated mathematical/browser verification now. Keep all 24 candidates available without content exclusions. Do not invent manual playtest findings or declare the subjective validation gate complete.

**Deliverables**

- Reconsider image-selection criteria with the owner after inspecting actual gameplay examples. People, body parts, branding or identifying text are not automatic reasons for exclusion. Evaluate whether any specific image creates a recognition or gameplay problem, propose concrete criteria and obtain owner agreement before restoring content exclusions. Until then, retain all supplied images in the local eligible pool, including the seven initially excluded and those not individually inspected.
- Manually review 20–30 candidate boards from milestone 4 and select at least 10 with adequate photo recognition and plausible model relationships. Include easier and more ambiguous boards, at least one verified greedy trap. Record why rejected/retained; avoid harmful or rights-uncertain imagery.
- Integrate generated local bundle through same repository adapter (explicit local data mode); retain standalone fixture mode. Display accurate data version/credits. Implement no new scoring in React.
- Run small informal playtest per SPEC §7. Gather comprehension, time, perceived fairness, rearrangement and replay interest manually with consent to feedback. No participant IDs, tracking, or formal research claims. If a player reports an odd score, inspect actual edges and mapping rather than hand-editing an answer.
- Compare dot vs cosine on representative boards offline if score dissatisfaction indicates need; compare alternative normalization on same totals. Owner decides whether metric, labels, board size or feedback should change. If changed, update SPEC, versions, golden fixtures and regenerate; avoid expanding to another game mode.

**Dependencies:** 2, 3, 4; local intended use allowed. Public release is not required for private authorized test; only share assets/data if permission covers sharing with testers. Otherwise test fixtures or invite owner-only testing.

**Tests:** Validate every exported board; compare displayed score to oracle for sample complete arrangements; load each board and ensure image paths resolve, no missing image in reviewed library. E2E real-bundle smoke locally, no external runtime requests. Verify fixture CI still independent. Manual test phone/tablet/desktop and low network/no internet after local server starts.

**Completion:** ≥10 reviewed, playable real-data boards with documented metrics and rights status; user can launch local game, finish, replay and see output from the explicitly selected embedding/metric profile. Playtest notes and owner decision on whether core game is compelling. If insufficient access or permission, mark real-data MVP blocked and keep fixture prototype ready; no claim of validated gameplay.

## Milestone 6 — Hardening and local release

**Goal:** Produce a stable local MVP suitable for owner review and future static deployment.

**Deliverables**

- Close outstanding functional and accessibility defects, optimize board image sizes, ensure stable layout and meaningful errors. No unrequested product scope.
- Verify fresh checkout fixture setup, document real-data setup/generation commands and private rights constraints, pin dependencies and tool versions. Add release checklist and safe clean-build procedure; validate production build with localhost preview.
- Inspect build artifacts for accidentally included raw archives, private metadata or unapproved derivatives. Fixture-only clean CI production build contains only redistributable content. Local real build is explicitly local-only unless full public approval; don't upload it.
- Document known limitations: static solution inspectability, local-only storage, model versus photograph distinction, playtest caveats, rights status and working title. Document next decision gates.

**Dependencies:** Milestone 5 complete (or explicitly accepted fixture-only interim milestone). No hosting credentials needed.

**Tests:** All automated checks; production smoke; keyboard and screen reader spot-check, mobile Safari/WebKit, storage failure, corrupted index and broken image; all acceptance criteria A1–A10 recorded with pass/fail/not-run and evidence. Run authorized real bundle checks separately. Ensure missing/unknown rights fail public export.

**Completion:** Owner can play locally without external services; all applicable requirements pass or have explicit owner-accepted limitations; no automatic public deployment. Tag a local MVP code revision only after checking data is excluded. Provide owner a short handoff and recommendation based on playtest, not speculation.

## Milestone 6A — Local optimal-pair explanations

**Authorization:** Owner requested planning on 2026-12-01, selected optimal pairs only and three labeled bars without visible numbers, selected within-pair scaling, then explicitly requested implementation. This feature does not authorize hosting or metric changes.

**Deliverables:** Offline top-three positive raw coordinate products for each representative optimal pair; stable ranking and signed-product qualifications. Versioned explanation sidecars, bundle-index v3/provenance v2, hash/identity validation and optional source-vector recomputation. Preserve puzzle-v2 bytes, model/scoring identities, progress keys and legacy bundles. Load explanations through the repository only after results are visible; provide accessible bars and non-blocking errors. Re-export the same 24 candidates into a new local bundle and stage it without overwriting prior bundles. Update relevant contracts, instructions and decision log.

**Tests:** Self-authored Python/TS goldens; signed and negative-times-negative products, exact ties, fewer/no positive products, changed dimension order/count, unsupported metrics, corrupt/missing/mismatched sidecars, deterministic exports and source recomputation. Browser submit/reload/replay isolation, no draft fetch/reveal, keyboard, narrow layout and text zoom. Run lint/typecheck/Vitest/pytest/build/Playwright and local build/release audit; record actual results in docs/milestone-6a.md. Fixture CI needs no supplied data.

**Completion:** A11–A13 demonstrated automatically where applicable; owner reviews real label quality and presentation. No deployment, metric change, new content filtering, commit or push. Stop before Milestone 7.

## Milestone 7 — Future: hosted daily puzzle (not MVP)

**Entry gate:** Owner approves after MVP, public rights for all artifacts confirmed, name clearance reviewed, source license chosen, deployment/monetization terms reviewed. Otherwise do not start.

**Deliverables:** UTC date manifest, fixed daily board across browsers, local daily stats and streaks, spoiler-free share text, optional approved archive. Deploy static dist to one provider (Cloudflare Pages preferred, Vercel alternative), with safe approved bundle staging, HTTPS, correct cache strategy and stable domain. Keep practice mode separate. Server-authoritative scoring/account storage is a later independent decision, not part of this milestone.

**Tests:** Inject clock, test UTC boundary, missing date, active puzzle across rollover, repeated day/completion, streak gaps, score history across revision, share text without spoilers, deployment smoke and public rights gate. Confirm no future solutions intentionally served unnecessarily; acknowledge current client answer is inspectable. Verify hosting terms and budget at time of deployment.

**Completion:** Authorized public site works on mobile/desktop with daily puzzle, persistent local statistics, shareable result and credits; no misleading leaderboard claims. No private datasets deployed.

## Standard development commands (to implement at milestone 0)

| Command | Purpose |
|---|---|
| `npm ci` | Install locked frontend dependencies |
| `npm run dev` | Fixed-port local development, fixture mode default |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Non-watch Vitest suite |
| `npm run test:e2e` | Playwright fixture workflows |
| `npm run build` / `npm run preview` | Static production build and local smoke |
| `python -m pytest pipeline/tests` | Python pipeline tests in documented venv |
| `python -m matchbox_data ...` | Offline CLI; exact subcommands/flags documented when delivered; package installed via documented editable install |

Milestone 0 implements the npm commands and offline Python package setup; see README for exact prerequisites and invocations. Build before `npm run test:e2e`, which tests production preview. The Python CLI now supports `import`, `generate`, `validate` and `export` as documented in README, plus help/version. Real public export remains blocked by owner approval; fixture checks need no licensed inputs. Keep pipeline tests runnable with no licensed inputs. CI should run applicable fixture checks; real-data tests and browser installation instructions are explicit. Avoid claiming a command works until run.

## Completion report for every milestone

Report: milestone ID and scope; changed files; commands and results (including skipped/failed tests); screenshot or steps to reproduce if UI changed; unresolved blockers and assumptions; docs/decision log updates; next milestone suggestion. Stop and request owner review before entering the next milestone. Keep commits small and reviewable; do not commit/push without owner authorization, especially any data. No automatic scope expansion.

## Suggested initial Codex instruction

Read AGENTS.md, SPEC.md, ARCHITECTURE.md and PLAN.md in full. Review the existing repository before editing. Implement Milestone 0 only, using fixture-safe defaults. Do not download datasets or implement future features. Run and report the milestone's verification commands, document the setup and remaining decisions, and stop for review. Once approved, implement Milestone 1 as the smallest playable fixture vertical slice.
