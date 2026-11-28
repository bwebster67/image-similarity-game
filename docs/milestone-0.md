# Milestone 0 verification — 2026-11-27

Status: implemented; awaiting owner review. Milestone 1 has not started.

## Repository review and scope

Read AGENTS.md, SPEC.md, ARCHITECTURE.md and PLAN.md in full before implementation. The repository initially contained only those four tracked documents, with no source, dependencies, tests or pre-existing modifications. Git initially rejected the workspace's different Windows owner; read-only Git checks used a per-command `-c safe.directory=<workspace>` override. No global Git configuration was changed.

Delivered React/strict TypeScript/Vite and CSS Modules foundation screen; locked npm setup, ESLint, Vitest/Testing Library and production Playwright smoke; offline installable Python package with help/version and pytest; ignored local/private data paths; documented fixture location, setup, release staging rule, decision log and fixture-only CI. New files are in the root tooling configuration, `src/app/`, `src/styles/`, `tests/`, `pipeline/`, `docs/` and `.github/workflows/`. PLAN.md now distinguishes implemented commands from future CLI work.

No dataset, photograph, embedding, mapping or derived weights were downloaded. No gameplay, schemas, reducer, score, storage, solver, import/export or future infrastructure was implemented. No source license was added, and no commit, push or deployment was performed.

## Toolchain and invocation

Windows x64: Node 24.22.3, npm 10.7.0, Python 3.12.6, pip 24.2. Exact package versions are in the npm lockfile and Python requirements. A bundled Node 24 was used because the system Node is 20.15.1, below current Vite's [documented minimum](https://vite.dev/guide/). README explains selecting the proper runtime.

For every successful npm verification, the bundled Node directory was prepended to PATH and npm was launched through:

```powershell
& 'C:/Users/bwebs/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node.exe' 'C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js' <npm arguments>
```

This is equivalent to the documented npm commands with a normal Node 24/npm installation. The existing system npm.cmd chooses its adjacent Node 20, so changing PATH alone does not change that launcher. Initial dependency resolution through that launcher emitted engine warnings; the final locked install and checks used Node 24. `.npmrc` now rejects incompatible engines.

## Actual results

| Command / check | Result |
|---|---|
| `npm ci` under Node 24 | PASS; installed 228 packages; audited 229 packages, 0 reported vulnerabilities |
| `npm run lint` | PASS; exit 0, zero warnings |
| `npm run typecheck` | PASS; exit 0 |
| `npm test` | PASS; 1 TS/component test, 1 test file |
| `npm run build` | PASS; typecheck and Vite production bundle; clean final output contains index.html and one JS/CSS asset each |
| `npx playwright install chromium` | PASS; Chromium and headless shell installed (tool binaries only) |
| `npm run test:e2e` | PASS on final run; exit 0, 2 tests, desktop and 320px Chromium, production preview; no page errors, external requests or horizontal overflow |
| `python -m venv .venv` | PASS |
| `.venv/Scripts/python.exe -m pip install -r pipeline/requirements-dev.txt` | PASS; pinned versions satisfied |
| `.venv/Scripts/python.exe -m pip install --no-build-isolation --no-deps -e ./pipeline` | PASS; editable package built and installed |
| `.venv/Scripts/python.exe -m pytest pipeline/tests` | PASS; 1 CLI smoke test |
| `.venv/Scripts/python.exe -m matchbox_data --help` / `--version` | PASS; help documents no data commands; version 0.0.0 |
| `.venv/Scripts/python.exe -m pip check` | PASS; no broken requirements |
| `npm run dev` + localhost request | PASS; Vite ready at 127.0.0.1:5173; HTTP 200 and React entry present; server stopped after check |
| Synthetic ignored-public build probe | CONFIRMED; Git ignored public/generated/milestone-0-copy-check.txt and Vite still copied it into dist/generated/; probe removed and production build repeated; final output inspected and probe absent |
| `git ... diff --check` | PASS; no whitespace errors in tracked changes; no original specifications removed |

The TS test checks render and honest foundation/data-status copy. Python runs the installed module in a subprocess. Playwright starts preview itself with reuse disabled, ensuring it tests this production build. The fixture CI workflow has the same lint/typecheck/test/build/browser/Python gates, no dataset steps, secrets or deployment permissions.

## Issues encountered and remaining limits

- Sandbox network access to npm failed with EACCES. Dependency metadata and installs were retried successfully with tool approval. Browser binaries were also installed with approval.
- The initial sandboxed Playwright run printed both passing assertions but hung during preview shutdown; it was interrupted and is **not** counted as a successful command. Dev attempts during that run correctly failed because port 5173 was occupied. The final browser command ran outside the sandbox, passed and exited normally. A subsequent dev run served HTTP 200, then was stopped using Vite's `q` command.
- Tool output included harmless NO_COLOR/FORCE_COLOR warnings from the execution environment. No lint warnings or application/browser errors were observed.
- Hosted GitHub Actions and Linux setup have not been executed. Local verification was Windows x64, not a separate machine/fresh clone. The lockfile was reinstalled with `npm ci`; Python venv/package install and pinned requirements were exercised locally.
- A narrow screenshot was visually inspected (`test-results/foundation-320.png`, ignored local output). There are no game controls yet. Full keyboard gameplay, screen reader testing, 200% zoom, WebKit/Safari, scoring, persistence and real-data acceptance checks belong to subsequent milestones and were not run or claimed here.
- No release validator/exporter exists yet. The documented clean-checkout/explicit-allowlist staging rule is mandatory for future release; an ordinary local build is not public-release approval.
- D1–D6 remain provisional; D7 rights, source license and name clearance remain unresolved. There is no real-data or public-release readiness claim.

## Owner review

Reproduce with Node 24 and Python 3.12: follow README setup, run `npm run dev`, then open `http://127.0.0.1:5173`. Expect a static Matchbox foundation screen that explicitly says the playable synthetic fixture is planned for Milestone 1. Stop the dev server before browser tests or production preview.

Review this foundation and its toolchain/commands before authorizing Milestone 1. That next milestone is the synthetic playable vertical slice; no work on it has begun. Product defaults can be reviewed separately without treating this tooling implementation as ratification.
