# Matchbox — Product specification

**Status:** Review draft v0.1 · 2026-11-27  
**Audience:** Product owner and Codex  
**Companion documents:** [ARCHITECTURE.md](ARCHITECTURE.md), [PLAN.md](PLAN.md), [AGENTS.md](AGENTS.md)

This is a specification, not an implementation. Decisions labeled **provisional** are recommended defaults, not owner-approved requirements. The first milestones can proceed with synthetic fixtures without committing to these choices for release. Do not treat Matchbox as a cleared commercial name.

## 1. Product intent

A short, replayable visual puzzle in the spirit of daily word games. Players see a set of object photographs and pair every object with another object to maximize their combined similarity. Pairing the most obvious two objects is not always optimal: using a strong partner early can leave a poor pair later. The fun is in discovering connections and balancing competing matches, not guessing a single hidden answer.

The first version uses human-derived SPoSE representations of objects from the THINGS project. This measures broad perceived object similarity (including conceptual and functional relationships), not exclusively pixel-level resemblance. The exact CC0 photographs shown in the game are replacement exemplars of the concepts used to fit the embeddings. Do not describe scores as direct votes on these particular photographs or as a universal measure of human perception.

**Player promise:** Match everything once. Think about all the pairs, not just each pair. See how close you came to the model's best arrangement.

**Primary objective:** establish that the puzzle is understandable, fair-feeling, and worth replaying. Validate that before investing in accounts, social features, or hosting.

## 2. Requirements and decision status

| ID | Status | Decision |
|---|---|---|
| R1 | Confirmed | Fully playable local browser MVP, designed for later public hosting. |
| R2 | Confirmed | Core mechanic is pairing a closed set of objects and maximizing total similarity; solve the optimum mathematically. |
| R3 | Confirmed | Investigate SPoSE as the first scoring basis; respect image and dataset rights. |
| R4 | Confirmed | Simple, maintainable architecture; no unnecessary infrastructure or paid inference. |
| D1 | Provisional | 12 objects / 6 pairs for standard play; 8 objects for tutorial. |
| D2 | Provisional | Blind play: no numeric similarity or correctness feedback until submission. Unlimited rearrangement, one scored submission per puzzle per browser. |
| D3 | Provisional | SPoSE-66 raw dot product, quantized to integer weights; random-baseline-adjusted score, clipped at zero. |
| D4 | Provisional | Always display short object names alongside photos, including accessible names; image-first design. |
| D5 | Provisional | Local practice library: sequential puzzles, resume, replay explicitly as unranked; no calendar gating in MVP. |
| D6 | Provisional | Future daily schedule: same published puzzle globally, rollover 00:00 UTC, no accounts initially. |
| D7 | Unresolved | Verify release rights for exact embedding, labels and derived weights; review public-facing name and images before publication. |

Only R1–R4 are interpreted as committed product direction. D1–D6 are implementation defaults to be validated and ratified by the owner; D7 is a hard public-release gate.

## 3. Rules and scoring

### 3.1 Rules

- A standard puzzle contains 12 distinct concepts in a fixed, shuffled arrangement. The tutorial uses eight. The domain supports any even count from 4 to 16, but do not expose a board-size setting in MVP.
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

- Landing screen shows title, one-sentence objective, "Play"/"Continue", and a short "How to play" disclosure. Start a tutorial if no tutorial completion is recorded; allow skip and revisit. Use one clear worked example of a locally strongest pair being globally worse; label illustrative data.
- Tutorial is an independent puzzle; it does not count toward practice completion. Its instructions and results use the same game logic as standard play.
- For the first milestone, a clearly labeled fixture board is enough; real concept boards arrive after data ingestion. Do not mistake a fixture demo for scientific validation.

### 4.2 Board interaction

- All cards are visible in a responsive grid where feasible. Each card has an image, short label, and button semantics. Initial order is stable for the puzzle version; never reshuffle on reload.
- Selecting an unpaired card highlights it. Selecting a second unpaired card creates a pair; selecting the same card again or pressing Escape cancels selection. Paired cards stay in their original positions with a shared numbered marker and accessible partner information. Activating a paired card focuses/highlights its pair in the pair tray, without silently changing it.
- Pair tray lists paired images/names in creation order with explicit Remove buttons. Removing returns both objects to the available set; clears pending selection. Undo reverses the most recent successful pairing edit (pair creation/removal), not merely card selection. Reset clears all draft pairs and undo history after confirmation if there is progress.
- Display progress (e.g. 4 of 6 pairs). Submit disabled until every object is paired; explicit confirmation is not required because the button states "Submit final pairs" and rules explain locking. Prevent double submission. No live numeric scores, optimum, or highlighted correct pairs.
- Do not require dragging, typing, or hover. Drag-and-drop is deferred. On mobile keep the board above the tray, with a compact accessible progress area; scrolling is preferable to tiny cards or horizontal overflow.

### 4.3 Results and replay

- Lock edits and announce final score. Show a comparison of the player's six pairs and one model-optimal arrangement, pair-level weights, total weights, and the adjusted score. Display an explicit perfect badge based on exact total equality, not matching the same pairs as the representative optimum.
- Copy: "One best arrangement" rather than "the only correct answer." Explain that the model is trained on human similarity judgments and other associations can be reasonable.
- Use a side-by-side layout on wide displays and stacked panels on small displays. Optionally highlight shared edges; never imply that every differing pair is individually wrong. Explain the trade-off using a specific comparison of total weights rather than causal claims about perception.
- Top SPoSE dimension contributions are a future enhancement, contingent on verified labels, permissions and quality. The MVP does not require them.
- Buttons: next puzzle, return to library, replay in practice mode. Practice replay results are transient or stored separately; never replace a recorded first result. A completed puzzle opens results by default.

### 4.4 Persistence and failure behavior

- Preserve draft pairs and the first completed result across refresh and browser restart on the same origin, unless storage is unavailable or cleared. Pending selection and undo history may reset after reload. Use a stable local dev port.
- If storage fails, continue in memory with a visible non-blocking warning. If data is invalid or from an unsupported version, do not silently overwrite it; offer a clear reset of affected progress with confirmation. Do not score a mismatched puzzle version.
- Missing or malformed puzzle: show a recoverable error and library link; do not fabricate a result. Missing image: show a labeled placeholder, allow completing the puzzle with names, and flag it for content repair. Public release validation rejects missing images.
- Completion should be idempotent: a refresh, double click or repeated submission in the same tab must not create another first result. Simultaneous tabs are best-effort local behavior; future server enforcement is out of scope.

## 5. Visual design and accessibility

Design a calm, minimal puzzle experience, not an academic dashboard. Use typography, spacing and visible pair markers to communicate state. Use neutral backgrounds, consistent photo sizes and object-fit contain; do not alter colors in ways that change visual associations. Avoid decorative animation that delays play. Respect reduced-motion preferences.

- Responsive at 320 CSS px through desktop; aim for three columns on narrow phones, four on wider layouts, fewer as needed with text zoom. Preserve logical tab order and allow natural vertical scrolling.
- Native buttons for cards, Enter/Space activation, Escape deselection, visible focus, semantic headings, status messages via a polite live region, and sensible focus movement after remove/submit. No focus trap or color-only distinction.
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
| Data provenance, credits and documented release blockers | Dimension explanations, public data collection/research studies |
| Responsive and keyboard-accessible web UI; automated tests | PWA, app store, monetization, social graph |

If SPoSE use is not cleared even for the intended local activity, use only synthetic or explicitly authorized fixtures and mark the real-data MVP blocked; do not quietly substitute a different metric. A local prototype is not permission to publish a repository, assets or derivatives.

## 7. Validation and acceptance criteria

| ID | Acceptance check |
|---|---|
| A1 | A new user can read the rules, pair all 12 objects, and submit without external help or network services beyond localhost. |
| A2 | UI prevents duplicate/self pairs and incomplete submission. Remove, undo, reset, and keyboard controls preserve invariants. |
| A3 | First result survives reload; completed board is locked; unranked replay cannot change original result. |
| A4 | Known fixture returns exactly 28.9, 100.0 and 0.0 for the three matchings; non-optimal scores never display 100.0; tied optima all earn 100.0. |
| A5 | Result compares the player and model arrangement, displays baseline and weights, and avoids claiming a unique answer or actual human vote percentages. |
| A6 | At least ten reviewed SPoSE boards are independently validated, nondegenerate, and playable if source use is permitted; fixture demo remains independent of external data. |
| A7 | At 320px and desktop widths, keyboard/touch flows work, focus is visible, text zoom does not hide controls, and images do not cause layout shifts. |
| A8 | Storage errors, malformed JSON, missing image and invalid saved state are handled without a crash or invalid score. |
| A9 | Fresh checkout can run fixture UI and automated tests with documented setup; private inputs are not required for fixture CI. Production build works with static serving. |
| A10 | Credits/provenance exist and public release checks reject unapproved data or missing assets. No public deployment until D7 is resolved. |

**Playtest gate:** after real boards are ready, ask 5–10 willing informal testers to play 2–3 boards each. Observe time to understand rules, completion, whether scores and model solutions feel fair, whether players rearrange pairs, and willingness to play again. Proposed targets (not scientific results): at least 80% understand after tutorial, median standard play under 5 minutes, at least 60% want another board. Record aggregate notes manually; no telemetry or research data collection by default. Ask owner to review results before expanding scope. If no real data permission, fixture playtests can validate interaction only.

## 8. Owner decisions before finalizing

1. **Feedback:** Is blind, single-submission play the intended challenge, or should it offer live similarity feedback or limited iterative guesses? This changes the actual game and results policy.
2. **Board/labels:** Start with 12 cards (8 tutorial) and visible names, or prefer a different size or photos without visible labels? Accessible names remain mandatory. This affects difficulty and mobile layout.
3. **Similarity/score:** Approve SPoSE-66 raw dot product as the baseline and chance-adjusted scoring as an experimental default, or prioritize visual-only resemblance / a more forgiving score? Do not switch metrics without a versioned comparison.
4. **Release intent:** Is future monetization plausible (ads, paid modes), or strictly noncommercial? This determines what permission must cover. Regardless, public redistribution needs explicit evidence; noncommercial alone is not a license.

Other defaults (local practice first, UTC daily rollover later, working name) are reversible and need not block early fixture development. The architecture deliberately keeps them configurable without introducing a settings framework.
