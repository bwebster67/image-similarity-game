# Milestone 6 — Local MVP release candidate

2026-11-28. App candidate 0.1.0; offline package remains 0.2.0. Complete for the authorized local MVP. The owner explicitly accepted the documented manual-review limitations and authorized a reviewed source-only local commit and v0.1.0 tag on 2026-11-28. The tag identifies the implemented release; resolve it with git rev-parse v0.1.0^{commit}. No M7 work, deployment, dataset download, infrastructure, telemetry or metric/scoring/image change.

## Owner feedback and preserved behavior

The owner reports recognizable images and reasonable scores. Getting 100 felt relatively easy, but is acceptable at this stage. Keep the current 49D signed embedding profile, dot product/no normalization, scale-1000 quantization, exact score arithmetic and eight-card two-row/four-column layout. All 24 real boards remain playable; all 1,854 supplied images stay in the locally eligible pool, without people/body-part/branding/recognition exclusions. This is owner feedback, not a recorded inspection of ten individual boards or a 5–10-person study.

## Changes

- Malformed local-library JSON now gives a useful recovery message and focuses the error heading. A damaged optional tutorial index no longer prevents real boards loading; an unavailable tutorial reports its own error.
- Images decode asynchronously within the existing reserved layout. Existing optimized WebPs remain unchanged: at most 512px, orientation/color managed and metadata stripped. No re-encoding, weight changes or puzzle/result identity changes.
- Fixture builds copy only original files declared by path/hash in fixture provenance. Final production audits reject extra/missing files, symlinks, checksum changes and unexpected bundle paths. Local builds still require explicit selection and validate the active minimal bundle. Added npm run release:check with exact file/hash/size inventory/fingerprint. No new dependencies.
- Added regression tests for optional-index isolation, malformed JSON recovery/focus and release allowlist/hash failures. Browser coverage now includes desktop/mobile WebKit, real-mode keyboard/accessible states, 200% text scaling, broken photos and blocked storage.
- Updated README, architecture, specification, plan, decisions and the local release checklist with setup, owner feedback and remaining gates.

## Commands and actual results

Node 24.22.3/npm 10.7.0 and Python 3.12.6; the README documents the bundled-Node Windows workaround. Dependencies remain exactly locked/pinned. Tests use the existing Playwright 1.65.1 Chromium and WebKit installation; no browser/data download was needed here.

| Command/check | Actual result |
|---|---|
| npm run lint | Pass, zero warnings; final owner-checkout run exited 0 |
| npm run typecheck | Pass; also run by both builds |
| npm test | Pass: 125 tests, 10 files in both owner checkout (27.38s) and isolated source (4.18s) |
| python -m pytest pipeline/tests | Pass: 129 tests, 53.55s in owner checkout; 129 tests, 55.01s in isolated source copy |
| npm run build | Pass; fixture allowlist build, no installed real data |
| npm run release:check -- fixture | Pass: 22 files, 442,962 bytes; artifact cddde2990553b3ad5a58cc05b1e9e38bd29d1f1c382d2ba86937b8a99bab6aa7 |
| npm run build:local | Pass; active bundle independently validated, local-only |
| npm run release:check -- local | Pass: 232 files, 6,851,961 bytes; artifact 93e63e07a3aa95e86b473a18fc9c4ba7930fd42c7bda52f48d5a61527ccf1aa7 |
| Actual production browser suite, MATCHBOX_TEST_PORT=5174, MATCHBOX_REAL_BUNDLE=data/work/bundles/wrangled-review-final-v1 | Pass: 105 tests, 1.6 minutes, exit 0 |
| Isolated fixture production browser suite, MATCHBOX_TEST_PORT=5175, no supplied data | Pass: 105 tests, 1.4 minutes, exit 0 |
| Actual local bundle public validation | Expected rejection: Local bundle is not approved for public use |
| Public export missing/unknown rights/approval/assets | Pass in full Python suite; test_public_requires_independent_rights_owner_and_exact_allowlist and bundle validation tests |
| Production visual/layout spot-check | Inspected real board at 320px and 1280px; no overflow; eight photos in 2×4; smallest 320px card width 64.80px, above 44px |
| Delayed actual photo loading | Identical card bounds before/after WebP loads at 320px and 1280px; image loading caused no card movement |
| Accessible state/keyboard spot-check | Pass in five browser projects: native Tab/Enter/Space, visible focus, partner/pair-number names, hidden numeric weights until submit, focused result/error, status text and 200% text reflow |
| Native screen-reader speech | NOT RUN: supported Windows automation helper failed before initialization; see limitations |
| Physical iOS Safari/VoiceOver | NOT RUN; desktop/mobile WebKit coverage passed, no physical-device claim |
| Git/source safety | Pass: diff --check; 163 candidate source/fixture/docs files; largest is 128,031-byte lockfile. Only two declared rights/attribution documents under data/. Supplied sources, generated data, private work and dist confirmed ignored; no staging/commit/tag |
| Remote CI | NOT RUN; workflow updated to install Chromium and WebKit, remains fixture-only |

The first sandboxed browser run reported all 105 cases passing but hung during Windows preview cleanup; interrupted with exit 1, not counted as a successful invocation. Both final browser runs outside that sandbox restriction exited 0. Fresh Python installation initially failed because the sandbox blocked package-index sockets; an approved network-enabled retry installed only the existing pinned requirements and editable package successfully. A standalone screenshot attempt reached preview just after its test server had stopped and got connection refused; restarting an isolated preview produced the successful visual/layout evidence. No assertions were skipped or weakened.

## Fresh setup evidence

The repository currently tracks only the original four instruction documents in baseline c1aeb08; implemented application files are untracked. Therefore a Git clone would not represent this candidate. Instead, copied an explicit reviewed source/fixture file list into ignored data/work/m6-fresh-source, excluding .git, node_modules, .venv, dist, generated data and supplied image/embedding inputs. Installed 232 locked npm packages with npm ci --offline --no-audit --no-fund, created a new venv, installed pinned Python requirements and the editable pipeline. Lint, 125 unit tests, typechecked build, 129 Python tests and 105 production browser tests passed there. This verifies source-only setup, not a committed/tagged checkout. Documentation-only edits after that copy do not affect those execution results.

## Production artifacts and safety

The real bundle is unchanged: bundle-95afc5d5f61d7667b73ef8b0ecd1f44c7d27bb02815ffadb437de0ccd196fad9, 24 puzzles, 181 WebPs, 209 bundle files / 6,408,885 bytes. Maximum puzzle JSON plus its eight referenced WebPs is 428,989 bytes. Application JS is 400.21kB (gzip 120.23kB), CSS 4.40kB (gzip 1.43kB). Existing image optimization is adequate for local play; avoid content/hash churn without measured need.

Fixture output has only the entry page, built JS/CSS and 19 allowlisted drawing/demo files. Local output adds only the active minimal bundle and pointer. Exact inventories/hashes are saved under ignored data/work/m6-*-audit files. No source CSV, vectors, full matrix, raw archives, private reviews/profiles/evidence, package caches or environments enter either build. Both audits report publicReleaseApproved false. Local dist remains suitable only for authorized local use. Owner dev server on 5173 and saved progress were preserved.

Screenshots, ARIA snapshots and delayed-image bounds are under ignored data/work/milestone-6. The initial whole-startup layout-shift probe measured 0.1861 at 320px / 0.0679 at desktop, including loading-screen/library transitions; it is not zero-CLS certification. The isolated delayed-photo check showed unchanged card bounds. Screenshots confirm wrapped long labels at 320px in the owner-required four columns.

## Acceptance criteria A1–A10

| ID | Status | Evidence / limit |
|---|---|---|
| A1 | PASS for owner/local flow | Owner played successfully; rules/tutorial and complete eight-card production flows; all actual-board requests restricted to localhost |
| A2 | PASS | Domain/reducer validation plus keyboard/remove/undo/reset/incomplete-submit browser regressions |
| A3 | PASS | Saved draft/first result reload, locked completion, optimal unranked replay cannot overwrite first result; five projects |
| A4 | PASS | Exact 28.9/100.0/0.0 vectors, tied optima, non-optimal floor, signed/negative cases and independent Python enumeration |
| A5 | PASS | Production comparison, baseline/model-unit weights and exact totals; accurate model attribution/copy; no unique-answer or vote-percentage claim |
| A6 | PASS with owner-accepted review limitation | All 24 boards independently validated and loaded with all photos in five projects; 13 verified greedy traps. Owner recognition/scoring feedback positive. No recorded individual review of ten boards; no claim of full subjective board review |
| A7 | PASS with owner-accepted speech/device limitation | 320/390px/desktop, keyboard/touch, focus/non-color partner markers, 200% text reflow and delayed-image bounds. Native speech and physical iOS not run |
| A8 | PASS | Real/fixture malformed data, broken photo, storage denied/quota/corrupt saved state, explicit reset and recoverable error focus |
| A9 | PASS | Isolated source setup/install and all fixture checks pass without supplied inputs. The authorized local source commit is identified by v0.1.0; no supplied/generated/private data is included |
| A10 | PASS local release gate | Credits/rights/change notices; exact build allowlists; Python public rights/missing assets tests and actual local-public rejection; no deployment |

## Owner acceptance and local release handoff

On 2026-11-28 the owner explicitly accepted these limitations for the local MVP: owner-only gameplay feedback without a recorded individual ten-board review or multi-person study, and deferred native screen-reader speech and physical iPhone testing. Automated semantic/keyboard/WebKit checks are evidence for their stated scope only. The Windows helper failed before initialization with “failed to write kernel assets: The system cannot find the path specified. (os error 3)”; a reset/retry did not resolve it. These tests are deferred, not claimed as passed.

The owner also explicitly authorized a reviewed source-only local commit and v0.1.0 tag, with no push or publication. This supersedes the earlier pending commit permission. The precommit inventory contains 164 source/fixture/documentation files, only two declared rights/attribution documents under data/, and excludes supplied sources, generated real bundles, private evidence, environments and dist. The prior Git baseline c1aeb08 contained only instruction documents; the local tag identifies the implemented source instead. Git tree/tag verification is the authoritative revision record. A precommit checkout audit caught Windows line-ending conversion as a risk for checksum-bound fixtures. .gitattributes preserves exact fixture/demo bytes and uses LF for other text sources; staged fixture bytes are checked against the working-copy hashes before commit.

Stop before Milestone 7. Static answers are inspectable; storage is per browser/origin, can be cleared, and has no cross-tab atomic first-writer guarantee. Scores describe this model/concept representation, not the exact scene or a scientific fairness standard. Exact upstream/wrangling/model interpretation metadata remains incomplete. No broad playtest/retention/difficulty claim.

Recommendation from actual owner feedback: keep this local build and its present difficulty. Gather concrete examples before tuning the model, board size or score. Public rights/content approval, working-name clearance, source license and explicit M7 authorization remain separate future gates. Nothing was pushed or deployed.

## Final staged-checkout verification

After owner authorization, Git staging exposed a Windows line-ending conversion risk for checksum-bound fixtures. Added .gitattributes to preserve fixture/demo bytes exactly and normalize other text to LF; whitespace checks explicitly recognize intentional CRLF in preserved fixtures. A real git checkout-index copy under ignored data/work/m6-index-checkout matched all 164 staged file blobs, including all 52 demo/fixture assets. No supplied/generated/private data was staged.

From that staged checkout, npm test passed all 125 tests (3.87s), npm run build passed including typecheck, python -m pytest pipeline/tests passed all 129 tests (37.89s), and the fixture release audit passed with 22 files / 442,962 bytes. The LF-source build fingerprint is ce20105476f65552286d6b2b69e72cac39a74f06c39823c5e489ae03cf1f6e5c; this is separate from the earlier working-copy build fingerprint above because text line endings changed generated JS/CSS bytes. Tests used existing installed dependencies, while the earlier isolated setup separately verified locked dependency installation.

The final staged-checkout production browser suite also passed all 105 tests in 1.3 minutes with exit 0 (desktop/320px/390px Chromium and desktop/mobile WebKit). Earlier actual real-data production verification remains 105 passed. Only release documentation changed after this staged-checkout test; application/pipeline/fixture bytes remain those verified above.
