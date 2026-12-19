# Matchbox design direction

**16 December 2026 · Creative reference for the next UI demos**

Matchbox should feel like a playable piece of mid-century illustration. Look straight down at a table. A player should be able to see what belongs together, change their mind and read the outcome from the arrangement of the objects.

Use the [owner feedback recorded in the decision log](decisions.md#2026-12-16--tabletop-redesign-direction) to interpret the first design review. This brief supersedes that review’s editorial layouts, duplicate pair tray, photo captions, simple scaled flames and realistic teak holder. The [product rules](../SPEC.md), [technical contracts](../ARCHITECTURE.md) and [milestone gates](../PLAN.md) still apply. This document describes a design target. The current app remains a local practice library.

## What is settled

- **The table is the interface.** Use the overhead scenes in “The table in six poses” as the primary composition reference. Keep the space around the objects quiet.
- **The packaging sets the visual language.** Keep the expressive printed designs, especially the bird and the trees. Carry that character into the controls, effects and finale.
- **Pair the actual photographs.** Keep one set of eight. Physical placement makes the four pairs legible. Remove the separate “Your pairs” list and its Remove buttons. Let players split a pair on the board.
- **Omit visible image names.** Preserve accessible names, partner descriptions, missing-image recovery and the model’s dimension labels in results.
- **Give scores distinct illustrated fires.** Animate the shape and internal detail. Size alone cannot carry the difference.
- **Save the sculptural holder for the finale.** Favour expressive mid-century shapes and painted surfaces over realistic furniture or metalwork.

Exact gestures, layout rules, score-to-flame curves, holder shape, rendering stack and daily aggregation remain open for review. Update this brief and the decision log as those choices settle.

## The table in six poses

![Six overhead scenes showing a box arriving, dealing cards, pairing, closing, striking and collecting matches](design-references/tabletop.png)

Follow the objects and open space inside the six scenes. The page heading, captions, borders and panel grid belong to the review document. The small diagram of the old holder establishes timing only.

| Moment | What the player sees and does |
| --- | --- |
| Arrive | A printed sleeve slides onto cream linoleum. In the three-round concept, three unlit matches rest in a small side tray. Nothing reveals the final holder. |
| Deal | The drawer slides out. Paper backs fan out, then eight upright photographs settle in their original two rows of four. The sleeve stays nearby. |
| Pair | Choose two photos. They draw together and snap into a double print. A paired board reads as four groups even with all lettering and colour cues removed. |
| Seal | Submit final pairs locks a valid arrangement. The four double prints gather into the drawer. The sleeve closes with a dry cardboard stop. |
| Strike | A match moves to a broad striker printed on the face of the closed sleeve. Swipe, drag or use an equivalent button. Sparks give way to the scored flame and a readable result. |
| Collect | When the player advances, lift the scored match offscreen and leave its tray slot empty. After the third result, lower the camera from overhead to a perspective view of Grove standing upright on the tabletop. Bring the lit matches back in round order and reveal their scores and total. Reduced motion goes directly to the settled view. |

On desktop, let the sleeve and match tray flank the photographs. On phones, try a shallow strip for the matches above the board and park the sleeve near an edge. Give the photos priority at 320 CSS pixels. Let controls wrap or scroll vertically at 200% text size. Keep the short path to rules, credits, sound, motion and practice. Avoid a permanent navigation bar, large page titles, explanatory panels or a dashboard around the game.

## Print, materials and controls

![Three vintage sleeve studies, an orange bird, a geometric pair and an olive grove](design-references/sleeves.png)

Use the bird’s sweeping cut shapes and the trees’ rhythm as anchors. Draw from vintage European packaging, Scandinavian printmaking and 1950s–60s commercial illustration. Give each round a different illustration within one family. Keep the wordmark, number placement and print proportions consistent. One candidate series follows the sun from a bird in the sky to a leaping fish to a grove at sunset. A small flame can hide between shapes. Keep motifs independent of puzzle answers.

| Starting colour | Role |
| --- | --- |
| Cream `#FBF6E9` | Quiet table and paper edges |
| Burnt orange `#C5401B` | Sleeve ink, small accents and outer flame |
| Mustard `#EAAE20` | Sun, painted details and fire interior |
| Olive `#505A2B` | Printed silhouettes and controls |
| Ink `#23231D` | High-contrast lettering, outlines and figures |

Try a close-set heavy grotesque for the wordmark, restrained sans lettering on controls and tabular score figures. Use paper fibres, exposed grey board, birch, printed grain and soft contact shadows sparingly. Let one light direction connect the objects. Keep the photographs free of grain, tint, lighting effects, clipping, rotation, perspective and overlays that obscure the subjects.

Try a printed Undo arrow on cardstock and an inked Submit final pairs tab. Preserve native buttons, clear accessible names, visible focus and generous targets around 44 × 44 CSS pixels or larger. Keep progress and lock warnings concise. Avoid glass effects, generic rounded panels, heavy gradients and decoration without a purpose.

## Pairing to test first

**Start with a structured table.** Four side-by-side double prints arranged in two rows should read clearly through narrow inner seams, shared paper edges and wider gaps between groups. Keep all eight equal in size and fully visible. Compare this with a looser arrangement only if the extra movement helps players follow their choices.

1. Tap, click or activate an available photo with Enter or Space. Lift the paper edge slightly and show selection. Repeat or press Escape to cancel.
2. Choose a second free photo. Bring the two prints together with a small magnetic finish, one short click and minimal movement of unrelated cards. Never convey pair quality before submission.
3. Try activating either joined photo to separate both. Make the action discoverable and reversible. Test accidental splits, rapid taps and how the player finds the freed cards. Pulling apart can be an additional gesture.
4. Preserve Undo for the latest pairing edit, confirmation for clearing a draft and explicit submission only when all eight objects occur once. Announce selection, partner, separation and progress. Keep focus on the relevant photo as positions change.

Decide through demos where new pairs settle, how displaced cards move and where freed cards return. Test the first pair across opposite corners and breaking a middle pair on a full board. Reconstruct groups consistently from the stable original order and saved pairs. Keep presentation coordinates out of scoring and preserve existing progress identities.

## Strike, motion and sound

Rest the match head at the left end of the face strip. Strike from left to right only, at any speed. Ignite at the release point. Slide the box aside as the same match lifts, straightens and settles in the centre. Fade the score into the same scene. Keep a forgiving threshold, pointer capture, cancellation, page scrolling and pinch zoom. A short stroke resets. Offer **Light match** for tap and keyboard and **Show result now** to bypass the ceremony. Gesture speed, retries and motion preferences never affect points.

Starting timing studies from the first review are adjustable. Overlap the entrance and deal within about 620 ms, join in 160–210 ms, split in 120–160 ms, gather and close within 540 ms, ignite within 320 ms after the gesture and assemble the finale within 850 ms. Let the player decide when to leave the comparison. Accept input during transitions, cancel stale effects and settle safely after resize or interruption.

Use a paper shuffle, wooden contact, short rasp, gentle ignition and a soft seating click. Start muted, provide a sound toggle and stop audio when hidden. Keep all information available in silence. With reduced motion, show fixed destination poses and distinct static flames, skip sparks and preserve text feedback.

## Fire as a score illustration

Use layered cel-like shapes with a bright core, mustard interior, vermilion edges and occasional embers. Let tongues curl, split and rejoin. Tie height, fullness, contour, core, flicker and illumination to the existing score. Keep animation restrained enough that a weaker flame cannot momentarily dominate a stronger one. Keep completed flames out of sight during the next puzzle.

These are **visual studies**. Interpolate continuously between them and keep identical scores visually equivalent across slots. Only the existing perfect flag warrants a perfect flourish.

| Round points | Character to explore |
| --- | --- |
| 0 to under 20 | Small living pilot with a delicate wavering tip, including at 0.0 |
| 20 to under 40 | Slender flame with a clear yellow core and a curling edge |
| 40 to under 60 | Fuller body with two independently moving tongues |
| 60 to under 80 | Broader flame with secondary tongues and occasional embers |
| 80 to under 100 | Layered silhouette with richer internal movement and curling tips |
| 100.0 | A distinctive golden catch and persistent perfect mark, including tied optima |

Compare stills and motion at 0.0, 0.1, 25.0, 50.0, 75.0, 99.9 and 100.0. Always display exact points. Test three equal flames and three zeros. Preserve the same scale across a group.

## Finale and collectible print

Explore three mid-century shapes from directly overhead. Prioritize the sunburst and branching designs, including a possible combination.

- **Sunburst.** Three matches complete a graphic sun whose illumination reflects the total.
- **Illustrated candelabrum.** Exaggerated branching curves, painted olive and orange, mustard details and simplified shading.
- **Atomic modern.** Asymmetric enamel forms, thin supports, cutouts and spare starbursts.

Preserve individual flame sizes, a readable baseline and round order. Set the date, Matchbox wordmark, three numerical scores and daily total alongside the sculpture. Try small imprints from the day’s sleeves. Compose a dedicated square print legible at message-preview size. Exclude object photos, names, weights, explanations and solutions. Provide a text alternative. No automatic sharing.

The three-round sequence is a design scenario. Summing three first-result scores out of 300, UTC scheduling and daily persistence are proposals requiring separate decisions. Demos can use clearly identified sample results. Keep the existing practice library independent.

## Scientific and technical boundaries

- Preserve blind play, exact chance-adjusted score arithmetic, ties, signed weights and first-result protection. Use the existing score in tenths. A valid zero still lights a match. Keep raw totals, chance expectation, optimum and one best arrangement available after submission.
- Use paired photos in the comparison. Keep up to three labelled contribution bars only on the displayed optimal pairs, scaled within each pair, with the existing signed-value caveat. Retain provenance. Describe model similarity accurately and avoid claims about human votes or unverified training history.
- Keep the pure reducer, React and strict TypeScript, native controls and repository boundaries. Resolve the authoritative first result before choosing the flame. Coordinate reveal with status announcements, focus and optional explanations. Refresh restores a validated draft or saved result. Replay remains unranked.
- Trial an orthographic Three.js scene for movable props with illustrated textures, bevelled edges, selective outlines and simplified lighting. Keep controls, focus and neutral photos in HTML. Compare SVG paths and small shader effects for flames. Use cancellable web animations for paper motion. Evaluate React Three Fiber only if scene complexity justifies it.
- Compare live geometry with layered pre-rendered poses. Keep a lightweight fallback for slow devices and unavailable WebGL. Load effects separately, render on demand and stop idle loops. Never let a missing effect block play or scoring.

## Demo review order

1. **Table and pairing.** Show an empty draft, a partial draft and four pairs on desktop and phone. Can someone identify and split a pair without instructions or a separate list?
2. **Strike and fire.** Compare touch, mouse, keyboard and instant reveal. Can someone rank different flames in a still image and understand that the gesture has no score impact?
3. **Holder and print.** Compare silhouettes with the same example scores. Does the finale feel like the sleeve art? Can all three results be read in a small preview?
4. **Complete sequence.** Check spatial continuity, interrupted motion, reload, focus, sound, reduced motion and lower-powered devices. Record decisions before integrating approved work into the existing game.

The two embedded images are local design references from the first creative review. Keep them in documentation, outside runtime assets and release staging.
