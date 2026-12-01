# Local release checklist — 0.1.0

This checklist covers Milestone 6 only. The local real-data build is not approved for publication. Do not deploy, upload dist or enter Milestone 7 automatically.

## Reproduce a fixture build

Use Node 24.22.3/npm 10.7.0 or Node 26.14.0/npm 11.21.3, and Python 3.12.6; see README for platform-specific environment commands. In a clean source checkout:

```powershell
npm ci
npx playwright install chromium webkit
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r pipeline/requirements-dev.txt
.venv/Scripts/python.exe -m pip install --no-build-isolation --no-deps -e ./pipeline
npm run lint
npm run typecheck
npm test
.venv/Scripts/python.exe -m pytest pipeline/tests
npm run build
npm run release:check -- fixture
$env:MATCHBOX_TEST_PORT = '5174'
npm run test:e2e
```

On Linux use .venv/bin/python and install Playwright prerequisites with `npx playwright install --with-deps chromium webkit`. Initial package/browser installation may require network; fixture execution needs no credentials, supplied datasets or external services. Preview tests start/stop their own server and refuse an occupied port. Keep the dev server on 5173 if desired. Never rebuild dist while preview/tests are reading it.

The build disables automatic public copying. Only checked fixture paths/hashes and the generated application entry/JS/CSS are allowed. release:check inventories every output file, verifies hashes, rejects unknown/missing files and symlinks, and emits an artifact SHA-256. No generated real data, CSV, NPY, archive, private review/profile/evidence or full matrix belongs in this build. A fingerprint identifies exact output bytes; it is not a Git revision or public approval.

## Reproduce the authorized local real build

Keep supplied inputs, explicit embedding profile and checksum-bound local image approvals under the ignored paths in README/docs/local-data.md. Follow README's separate import → generate → validate → export commands; use new output directories rather than overwriting immutable artifacts. Replacement embeddings need their own profile/hash/rights evidence and new metric/puzzle identities. Never reuse fixture permissions.

```powershell
npm run stage:local -- data/work/bundles/wrangled-review-final-v1
npm run build:local
npm run release:check -- local
$env:MATCHBOX_TEST_PORT = '5174'
$env:MATCHBOX_REAL_BUNDLE = 'data/work/bundles/wrangled-review-final-v1'
npm run test:e2e
```

The current output directories already exist; reuse their validated bundles for staging, choose new names for regeneration. The local build validates the active minimal bundle; release:check revalidates the built copy. Both audit profiles intentionally report publicReleaseApproved false. The owner has cleared the images and supplied embedding license evidence; preserve CC BY 4.0 attribution/link/change notices. Public content approval, code license and name clearance remain separate unresolved gates.

For manual production play after tests, run `npm run preview -- --port 5174`. For normal local play, `npm run dev` at localhost:5173 uses the installed real library. ?mode=fixture selects drawings; ?mode=real requires the installed real library. Browser play uses static files and exact TypeScript scoring, without Python at runtime.

## Before a local source tag

- Review the candidate source diff and docs; verify fixture authorship/checksums and lockfiles.
- Verify the intended Git file list excludes all supplied sources, generated real data, private evidence, environments, caches and dist. Use explicit source paths rather than git add .
- Run every applicable check above and record actual results and limitations in milestone-6.md.
- Obtain explicit owner acceptance of outstanding manual-test limitations.
- Obtain commit authorization under AGENTS.md; create a source-only local commit and tag only after data-exclusion inspection. Do not tag the existing documentation-only baseline as the implemented MVP. No push is authorized.

## Recovery and limits

A failed fixture audit is a build failure: inspect the unexpected/missing path and rebuild cleanly; do not weaken the allowlist. Keep the last verified bundle; stage that bundle again to restore its pointer. Immutable IDs keep historical puzzle/results separate. Never edit weights to repair a score or reinterpret saved results. Browser storage is per origin/profile and may be denied/cleared; visible session fallback is not durable backup. Do not clear owner progress during release checks.

Static answers remain inspectable; no anti-cheat or leaderboard claim. Scores measure the selected embedding, not human vote percentages or the exact depicted scene. Photo labels can wrap heavily at 320px in the required four-column layout. Owner-only feedback supports recognition/scoring for this prototype, not population fairness, retention or difficulty targets. Desktop/mobile WebKit tests do not establish physical iOS Safari/VoiceOver support. Native screen-reader speech, broader playtesting and public release gates remain recorded explicitly in milestone-6.md.

Next work is an owner decision, not automatic development: keep local play available, gather concrete feedback if useful, and only consider Milestone 7 after explicit authorization and its rights/name/license gates.

## Owner sign-off for this release

On 2026-11-28 the owner accepted the documented deferred manual checks and authorized a source-only local commit/tag v0.1.0. This satisfies the two owner gates for this local release only; it does not authorize pushing, public hosting or Milestone 7. Repeat the source/data audit for any later revision.

Git checkout preserves checksummed demo/fixture bytes using .gitattributes. Do not normalize those assets' line endings independently of their provenance; a changed byte requires regenerated hashes and validation. Other text sources use LF.
