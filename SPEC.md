# Matchbox — Product specification

**Status:** Review draft v0.1 · 2026-11-27  
**Audience:** Product owner and Codex  
**Companion documents:** [ARCHITECTURE.md](ARCHITECTURE.md), [PLAN.md](PLAN.md), [AGENTS.md](AGENTS.md)

This is a specification, not an implementation. Decisions labeled **provisional** are recommended defaults, not owner-approved requirements. The first milestones can proceed with synthetic fixtures without committing to these choices for release. Do not treat Matchbox as a cleared commercial name.

## 1. Product intent

A short, replayable visual puzzle in the spirit of daily word games. Players see a set of object photographs and pair every object with another object to maximize their combined similarity. Pairing the most obvious two objects is not always optimal: using a strong partner early can leave a poor pair later. The fun is in discovering connections and balancing competing matches, not guessing a single hidden answer.

The initial supplied real-data candidate is data/wrangled_embeddings.csv, with 49 dimensions and concept IDs matching the owner-supplied images in data/object_images_CC0. The owner confirmed image copyright clearance for any purpose, including commercial use. Future implementation must support replacing embeddings through explicit versioned profiles. Do not infer the replacement file’s model family/training method or describe its scores as human votes, probabilities or SPoSE logits without source evidence. Milestone 5 connects the validated static real-data bundle to browser play, retaining the standalone synthetic demo. Model scoring remains the versioned Milestone 4 output; owner gameplay validation is pending. See docs/milestone-5.md.

The owner has approved all 1,854 supplied images for the local eligible pool for now, including the seven initially excluded and images not individually inspected. Do not filter this pool for people/body parts, branding, identifying text or recognition concerns. Reconsider content-selection criteria with the owner in Milestone 5, as recorded in PLAN.md. This local inclusion decision does not grant public-release approval.

**Player promise:** Match everything once. Think about all the pairs, not just each pair. See how close you came to the model's best arrangement.

**Primary objective:** establish that the puzzle is understandable, fair-feeling, and worth replaying. Validate that before investing in accounts, social features, or hosting.

## 2. Requirements and decision status

| ID | Status | Decision |
|---|---|---|
| R1 | Confirmed | Fully playable local browser MVP, designed for later public hosting. |
| R2 | Confirmed | Core mechanic is pairing a closed set of objects and maximizing total similarity; solve the optimum mathematically. |
| R3 | Confirmed | Use owner-supplied embeddings with interchangeable versioned profiles; respect image and embedding rights separately. |
| R4 | Confirmed | Simple, maintainable architecture; no unnecessary infrastructure or paid inference. |
| D1 | Owner-approved local default | 8 objects / 4 pairs for standard play and tutorial; two rows of four cards. |
| D2 | Provisional | Blind play: no numeric similarity or correctness feedback until submission. Unlimited rearrangement, one scored submission per puzzle per browser. |
| D3 | Provisional | Initial supplied 49-D embedding with explicit model profile; provisional raw dot product quantized to versioned integer weights, with signed values handled explicitly. Keep the random-baseline-adjusted score, clipped below chance at zero. |
| D4 | Owner direction for redesign | Omit visible object captions. Keep accessible names, partner information and missing-image recovery. The current local build still shows captions. |
| D5 | Provisional | Local practice library: sequential puzzles, resume, replay explicitly as unranked; no calendar gating in MVP. |
| D6 | Provisional | Future daily schedule: same published puzzle globally, rollover 00:00 UTC, no accounts initially. |
| D7 | Partly resolved | Owner verified supplied image copyright for all uses, including commercial. Owner supplied CC BY 4.0 evidence for the embedding/labels/mapping/derivatives. Initial image-pool review and provenance are recorded; full release-content review, name clearance and public-release approval remain separate gates. |

R1–R4 are committed product direction. D1 is approved for the local prototype and D4 for design exploration. D2, D3, D5 and D6 remain provisional. D7 is a hard public-release gate.

## 3. Rules and scoring

### 3.1 Rules

- A standard puzzle contains eight distinct concepts in a fixed arrangement of two rows of four. The tutorial also uses eight. The domain supports any even count from 4 to 16, but do not expose a board-size setting in MVP.
- Each concept must belong to exactly one unordered pair. Self-pairs, duplicated objects, and incomplete submissions are invalid. Pair order and endpoint order have no scoring effect.
- Players can create, remove and rearrange pairs freely before submission. No timer, guess limit, streak pressure, hints, or time bonus in MVP.
- The objective is the maximum sum of pair weights, not the most individually strong pairs. Every valid arrangement receives a score. Multiple distinct arrangements may be equally optimal; all are perfect.
- Submission locks the first scored result. A later replay is clearly labeled practice and never overwrites that result. Local-only enforcement is for UX, not anti-cheat.

### 3.2 Score definition (D3)

Let `n` be the number of objects; `W` the sum of integer edge weights of a complete valid player matching; `O` the maximum possible matching sum; and `T` the sum of all unordered pair weights on the board. A uniformly random perfect matching has expected total `B = T/(n-1)`. The chance baseline is an expectation, not a percentile or measure of actual player performance.

For a nondegenerate board (`(n-1)*O > T`), compute:

- `numerator = (n-1)*W - T`
- `denominator = (n-1)*O - T`
- `scoreTenths = floor(1000 * max(0, numerator) / denominator)`
- display `scoreTenths / 10` as points out of 100, with one decimal; use integer equality `W == O` for a perfect result.

A valid board cannot yield `W > O`; treat that as a corrupt artifact, not as a score to clamp. Values below chance display 0.0, while the raw total still distinguishes those solutions. Floor instead of rounding ensures that a non-optimal arrangement never displays 100.0. At random expectation the score is zero; the owner may prefer min-to-max normalization or a percentile if playtesting shows this feels punitive. The chosen scale is versioned; never silently change historical scores.

Pair totals are raw model units (fixed-point integer weights), not percentages of humans who would agree. Show them in a readable decimal format after submission (three decimal places for scale 1000), alongside the raw total, the random expectation and the optimum. In the primary view emphasize the adjusted score and plain-language interpretation. No fabricated percentile or ranking.

**Illustrative test vector:** n=4; weights AB=95, AC=85, AD=10, BC=10, BD=80, CD=25 (synthetic integer units). T=305, O=165; AB/CD gives W=120, score=28.9; AC/BD gives 100.0; AD/BC gives 0.0. The optimum is not the greedy solution.

## 4. Player flow and UX

### 4.1 Entry and tutorial

- Landing screen shows title, one-sentence objective, "Play"/"Continue", and a short "How to play" disclosure. For the owner validation build, real-photo Play/Continue goes directly to a real puzzle/draft, with the illustrative tutorial optional. The standalone synthetic demo starts an incomplete tutorial first; allow skip and revisit. Use one clear worked example of a locally strongest pair being globally worse; label illustrative data.
- Tutorial is an independent puzzle; it does not count toward practice completion. Its instructions and results use the same game logic as standard play.
- For the first milestone, a clearly labeled fixture board is enough; real concept boards arrive after data ingestion. Do not mistake a fixture demo for scientific validation.

### 4.2 Board interaction

**Redesign direction for mockups, 2026-12-16.** Start with the same ordered two rows of four. Bring the actual photos together in clearly separated pairs on the board. All eight images should remain visible at equal size. Use spacing and shared paper edges to distinguish joined cards even without color. Let the player break a pair directly, with equivalent touch, pointer and keyboard access. Omit visible photo captions and the separate pair list. Keep the round-match tray distinct from the removed pair list. Preserve editing, focus, accessible names, submission and scoring rules. The exact movement and unpairing gesture are open for review.

**Current local build.** The behavior below documents the existing implementation for comparison.

- All cards are visible in a responsive grid where feasible. Each card has an image, short label, and button semantics. Initial order is stable for the puzzle version; never reshuffle on reload.
- Selecting an unpaired card highlights it. Selecting a second unpaired card creates a pair; selecting the same card again or pressing Escape cancels selection. Paired cards stay in their original positions with a shared numbered marker and accessible partner information. Activating a paired card focuses/highlights its pair in the pair tray, without silently changing it.
- Pair tray lists paired images/names in creation order with explicit Remove buttons. Removing returns both objects to the available set; clears pending selection. Undo reverses the most recent successful pairing edit (pair creation/removal), not merely card selection. Reset clears all draft pairs and undo history after confirmation if there is progress.
- Display progress (e.g. 2 of 4 pairs). Submit disabled until every object is paired; explicit confirmation is not required because the button states "Submit final pairs" and rules explain locking. Prevent double submission. No live numeric scores, optimum, or highlighted correct pairs.
- Do not require dragging, typing, or hover. Drag-and-drop is deferred. On mobile keep the board above the tray, with a compact accessible progress area; scrolling is preferable to tiny cards or horizontal overflow.

### 4.3 Results and replay

- Lock edits and announce final score. Show a comparison of the player's four pairs and one model-optimal arrangement, pair-level weights, total weights, and the adjusted score. Display an explicit perfect badge based on exact total equality, not matching the same pairs as the representative optimum.
- Copy: "One best arrangement" rather than "the only correct answer." Explain the selected model using verified source metadata; mention training on human similarity judgments only if established for that profile. Other associations can be reasonable.
- Use a side-by-side layout on wide displays and stacked panels on small displays. Optionally highlight shared edges; never imply that every differing pair is individually wrong. Explain the trade-off using a specific comparison of total weights rather than causal claims about perception.
- Milestone 6A adds post-submit dimension explanations for each pair in the displayed representative optimal arrangement. Show up to three positive raw dot-product contributions, ranked descending with profile column order as the exact-tie breaker. Bars have no visible values and scale within each pair; disclose that scales differ across pairs and omitted dimensions still affect the scored total.
- A contribution is the product of the objects’ coordinates in that dimension, not the similarity of coordinate magnitudes. Preserve signed values: include positive negative-times-negative products with a qualification that they do not establish shared presence of the trait. Show fewer labels when fewer positive products exist, and a clear empty-state message when none exist. Use supplied labels as metadata, without invented scientific interpretations.
- Explanations appear for first results, reopened completions and practice replay results; never before submission or on the player-pair panel. They describe pair similarity; optimality still follows the total across the entire matching. Missing/corrupt explanations cannot invalidate a valid score or first result. Legacy bundles remain supported without explanations.
- Buttons: next puzzle, return to library, replay in practice mode. Practice replay results are transient or stored separately; never replace a recorded first result. A completed puzzle opens results by default.

### 4.4 Persistence and failure behavior

- Preserve draft pairs and the first completed result across refresh and browser restart on the same origin, unless storage is unavailable or cleared. Pending selection and undo history may reset after reload. Use a stable local dev port.
- If storage fails, continue in memory with a visible non-blocking warning. If data is invalid or from an unsupported version, do not silently overwrite it; offer a clear reset of affected progress with confirmation. Do not score a mismatched puzzle version.
- Missing or malformed puzzle: show a recoverable error and library link; do not fabricate a result. Missing image: show a labeled placeholder, allow completing the puzzle with names, and flag it for content repair. Public release validation rejects missing images.
- Completion should be idempotent: a refresh, double click or repeated submission in the same tab must not create another first result. Simultaneous tabs are best-effort local behavior; future server enforcement is out of scope.

## 5. Visual design and accessibility

For the redesign, use “The table in six poses” as the reference for overhead composition. Borrow the bird and tree sleeves’ flat printed forms for the controls. Keep the photographs neutral. Explore illustrated flames whose silhouette, interior detail and movement vary with the actual score. Differences should remain legible in stills and reduced motion. Reserve a stylized mid-century holder for the finale. See the [design decision](docs/decisions.md#2026-12-16--tabletop-redesign-direction). The current build’s colored tray and numbered markers below are historical choices for that build.

Design a calm, minimal puzzle experience, not an academic dashboard. Use typography, spacing and visible pair markers to communicate state. Use neutral backgrounds, consistent photo sizes and object-fit contain; do not alter colors in ways that change visual associations. Avoid decorative animation that delays play. Respect reduced-motion preferences.

- Responsive at 320 CSS px through desktop; keep the eight-card board in four columns and two rows on phone and desktop layouts, including text zoom. Preserve logical tab order and allow natural vertical scrolling.
- Native buttons for cards, Enter/Space activation, Escape deselection, visible focus, semantic headings, status messages via a polite live region, and sensible focus movement after remove/submit. No focus trap or color-only distinction.
- As specified for Milestone 2 in PLAN.md, each created pair shares a distinct background color across its cards and tray entry. Keep numbered markers, partner names and non-color state cues; these colors indicate pairing membership, never similarity or correctness.
- Aim for WCAG 2.2 AA where applicable: minimum 4.5:1 for regular text, 3:1 for relevant UI boundaries, at least 44×44 CSS px touch target as a product goal, keyboard-only completion, no required motion. Check 200% zoom and narrow reflow.
- Each card exposes concept name, selected/paired state and partner. Avoid duplicate image/label speech (decorative img alt when button label already conveys it; meaningful image description for details where needed). Text-based matching is a useful accessible alternative but not perceptually identical to viewing photographs; do not claim complete equivalence for blind players without testing.

## 6. Scope

| Required for local MVP | Explicitly deferred |
|---|---|
| Tutorial and standard matching | Daily calendar and archive restrictions |
| Fixture board plus at least 10 reviewed real-data boards (if permitted) | Accounts, login, global leaderboards, multiplayer |
| Pair creation/removal, undo, reset, submit, results | Drag/drop, hints, timers, difficulty settings |
| Versioned local practice library, draft and first-result persistence | Server/database, background jobs, analytics trackers |
| Exact optimum, chance-adjusted scoring and tie handling | Other similarity modes, live model inference, model training |
| Data provenance, credits and documented release blockers | Public data collection/research studies |
| Responsive and keyboard-accessible web UI; automated tests | PWA, app store, monetization, social graph |

If the selected embedding is not cleared for the intended local activity, use only synthetic or explicitly authorized fixtures and mark the real-data MVP blocked; do not quietly substitute a different metric. A local prototype is not permission to publish a repository, assets or derivatives.

## 7. Validation and acceptance criteria

| ID | Acceptance check |
|---|---|
| A1 | A new user can read the rules, pair all eight objects, and submit without external help or network services beyond localhost. |
| A2 | UI prevents duplicate/self pairs and incomplete submission. Remove, undo, reset, and keyboard controls preserve invariants. |
| A3 | First result survives reload; completed board is locked; unranked replay cannot change original result. |
| A4 | Known fixture returns exactly 28.9, 100.0 and 0.0 for the three matchings; non-optimal scores never display 100.0; tied optima all earn 100.0. |
| A5 | Result compares the player and model arrangement, displays baseline and weights, and avoids claiming a unique answer or actual human vote percentages. |
| A6 | At least ten reviewed boards from the selected versioned embedding are independently validated, nondegenerate, and playable if source use is permitted; fixture demo remains independent of external data. |
| A7 | At 320px and desktop widths, keyboard/touch flows work, focus is visible, text zoom does not hide controls, and images do not cause layout shifts. |
| A8 | Storage errors, malformed JSON, missing image and invalid saved state are handled without a crash or invalid score. |
| A9 | Fresh checkout can run fixture UI and automated tests with documented setup; private inputs are not required for fixture CI. Production build works with static serving. |
| A10 | Credits/provenance exist and public release checks reject unapproved data or missing assets. No public deployment until D7 is resolved. |
| A11 (6A) | Optimal-pair labels rank actual raw positive products, with deterministic ties and explicit signed interpretation; bars are proportional within each pair and have no visible contribution numbers. |
| A12 (6A) | Explanations stay hidden during drafts, return on saved results and replay, preserve first completions, and fail independently from scoring. Legacy bundles work unchanged. |
| A13 (6A) | Labels wrap at 320px and 200% text scaling; accessible labels and relative-strength descriptions convey the decorative bars. Minimal explanation exports retain provenance and release checks. |

**Playtest gate:** after real boards are ready, ask 5–10 willing informal testers to play 2–3 boards each. Observe time to understand rules, completion, whether scores and model solutions feel fair, whether players rearrange pairs, and willingness to play again. Proposed targets (not scientific results): at least 80% understand after tutorial, median standard play under 5 minutes, at least 60% want another board. Record aggregate notes manually; no telemetry or research data collection by default. Ask owner to review results before expanding scope. If no real data permission, fixture playtests can validate interaction only.

## 8. Owner decisions before finalizing

1. **Feedback:** Is blind, single-submission play the intended challenge, or should it offer live similarity feedback or limited iterative guesses? This changes the actual game and results policy.
2. **Board layout:** The owner selected eight cards in two rows of four and requested caption-free photos in the redesign. Review how cards move together and separate, especially at 320 px. Accessible names remain mandatory.
3. **Similarity/score:** Assess the supplied embedding’s raw dot product as the provisional baseline and chance-adjusted scoring as an experimental default, or prioritize visual-only resemblance / a more forgiving score? Do not switch metrics without a versioned comparison.
4. **Release intent:** Is future monetization plausible (ads, paid modes), or strictly noncommercial? This determines what permission must cover. Regardless, public redistribution needs explicit evidence; noncommercial alone is not a license.

Other defaults (local practice first, UTC daily rollover later, working name) are reversible and need not block early fixture development. The architecture deliberately keeps them configurable without introducing a settings framework.

## 2026-11-28 local MVP validation update

The owner reports recognizable images and reasonable scores. Getting 100 felt fairly easy, which is acceptable at this stage. Preserve the current images, eight-card two-row layout, selected embedding/metric and exact scoring. This feedback permits local MVP hardening; it does not establish the proposed multi-person playtest targets or approve public release. Further difficulty calibration is deferred until concrete owner feedback warrants a separately versioned change.

For Milestone 6 local-MVP closure, the owner subsequently accepted deferred individual ten-board/multi-person playtesting, native screen-reader speech and physical iPhone checks, and authorized a source-only local commit/tag. The proposed broader validation targets remain unmeasured; this does not approve public release or future milestones.
