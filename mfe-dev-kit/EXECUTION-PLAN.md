# Execution Plan — Angular 20 Micro Frontend Monorepo (Nx + Native Federation)

**Goal:** Stand up a new Nx monorepo with a host + at least one remote using Native Federation, and complete one successful deployment of each to the DEV environment on OpenShift via Tekton + Helm.

**Definition of Done:** Host app reachable via OpenShift Route in DEV, dynamically loading at least one remote at runtime via `federation.manifest.json`, with the manifest injected per-environment (no rebuild between environments).

---

## Version Matrix (locked for this initiative)

| Concern | Choice | Notes |
|---|---|---|
| Angular | `~20.x` | Application builder (esbuild) — required by Native Federation |
| Nx | `21.x` | First Nx major supporting Angular 20 |
| Federation | `@angular-architects/native-federation` `~20.x` | Follows Angular majors. A `-v4` bridge package exists for Angular 20/21 — defer until the v4 line is our default at Angular 22 upgrade time |
| TypeScript | `~5.8` | Per Angular 20 support range |
| zone.js | `~0.15` | |
| Unit testing | Jest via `@nx/jest` + `jest-preset-angular` | One root preset, per-project config |
| Lint | `@angular-eslint` 20 + `@nx/eslint` | Includes `@nx/enforce-module-boundaries` |
| Node (build) | 22 LTS | Pin in `.nvmrc` and pipeline image |
| Runtime image | Enterprise Tomcat base image | Single-stage; pipeline builds dist/, image copies it to `webapps/<context_root>` |
| CI/CD | Tekton on OpenShift, Helm 3 charts per app | One `pipeline.yaml` per release branch, `context=<app_name>` |
| Quality | SonarQube scan task, SBOM via Syft (CycloneDX) | SBOM feeds Black Duck / archive |

Rule: **no library is added without checking this matrix and `ng update` / Nx migration compatibility first.**

---

## Phase 0 — Prerequisites (0.5 day)

- [ ] Confirm access: Git repo created, OpenShift DEV namespace, Tekton installed, Harbor/registry credentials, SonarQube project token, Helm 3 on cluster tooling image.
- [ ] Decide initial app inventory: 1 host (working name `shell`) + 1–2 remotes for the pilot. Keep it small; migration of the legacy monolith features comes later.
- [ ] Agree route naming: **one shared host per environment** (path-based routing). Shell at `/`, each remote at `/<app>` (single segment, matching its Tomcat `context_root`), backend at `/api`. Same origin everywhere → no CORS, one SSO session.
- [ ] Decide Angular routing mode workspace-wide: hash-based (works with the enterprise image as-is) vs path-based (needs the optional SPA-fallback files in `templates/tomcat/`). One decision for all apps.

**Exit criteria:** all checkboxes done; route names reserved.

## Phase 1 — Workspace Bootstrap (0.5–1 day)

- [ ] `npx create-nx-workspace@21 <org-repo> --preset=apps --pm=npm` (empty workspace, no default app).
- [ ] Add plugins: `@nx/angular@21`, `@nx/jest`, `@nx/eslint`.
- [ ] Generate host: `nx g @nx/angular:application apps/shell --standalone --routing --style=scss --bundler=esbuild --unit-test-runner=jest`.
- [ ] Generate first remote the same way (e.g. `apps/orders`).
- [ ] Install `@angular-architects/native-federation@^20 -D` and wire federation (see `templates/federation.config.*.js` and Developer Guide §3). Prefer the **manual wiring** path — the schematic assumes `angular.json`; in Nx we swap the build/serve executors in each app's `project.json` explicitly.
- [ ] Commit `.nvmrc`, `.editorconfig`, root `jest.preset.js`, `eslint.config.mjs` with module-boundary rules from `agent/rules/architecture-rules.md`.

**Exit criteria:** `nx serve shell` + `nx serve orders` locally; shell loads the orders remote via `federation.manifest.json`.

## Phase 2 — Shared Libraries Baseline (0.5 day)

- [ ] Create the initial `libs/` skeleton only for what the pilot needs (do not pre-create empty libs):
  - `libs/shared/ui` (presentational components)
  - `libs/shared/util` (pure helpers, interceptors, guards)
  - `libs/shared/data-access` (API clients, state)
- [ ] Tag every project (`scope:shared`, `type:ui|util|data-access|app`) and enable `@nx/enforce-module-boundaries` so **apps can never import from other apps** and libs can't import from apps.
- [ ] Standard confirmed: **libs are built from source inside each consuming app.** No packaging, no npm publish, no version numbers — a lib's version *is* the commit SHA of the branch being built.

**Exit criteria:** boundary lint rule fails a deliberate cross-app import; a shared button from `libs/shared/ui` renders in both apps.

## Phase 3 — Containerization (0.5 day)

- [ ] Add `apps/<app>/Dockerfile` from `templates/Dockerfile.template` (enterprise base image, single-stage; only the COPY dist path is per-app).
- [ ] If path-based Angular routing was chosen in Phase 0: add the optional SPA-fallback files from `templates/tomcat/` and their COPY lines.
- [ ] Verify locally: `npx nx build shell --base-href=/`, then `docker build --build-arg context_root=ROOT .` and run → serves on 8080; repeat for a remote with `context_root=<app>` and confirm it answers at `/<app>/`.
- [ ] Confirm image size and startup budget (< 60s ready).

**Exit criteria:** both images run locally; host container loads remote container via a hand-edited manifest.

## Phase 4 — Helm Charts (1 day)

- [ ] Copy `templates/helm/` into `apps/<app>/helm/` for each app. **Everything under `helm/templates/` is identical across apps** — only `Chart.yaml` (name) and `values.yaml` differ. This is enforced by the `normalize-helm` skill.
- [ ] Key design: `federation.manifest.json` is mounted from a **ConfigMap** over the baked-in asset in the host chart → environment-specific remote URLs without rebuilding ("build once, deploy everywhere").
- [ ] `helm template` + `helm lint` pass for every app; dry-run install into DEV namespace.

**Exit criteria:** `helm upgrade --install shell apps/shell/helm -f apps/shell/helm/values.yaml -n <dev-ns>` deploys a manually-pushed image successfully.

## Phase 5 — Tekton Pipeline (1–2 days)

- [ ] Add root `pipeline.yaml` from `templates/pipeline.yaml`. Single generic pipeline; the only per-app input is `context=<app_name>` (plus image name derived from it).
- [ ] Task chain: `git-clone → npm-ci (cached) → lint → jest → sonarqube-scan → nx build $CONTEXT (--base-href from context-root) + buildah (context_root build arg) → sbom (syft, CycloneDX) → helm upgrade`. Two per-branch params: `context` and `context-root` (ROOT for the shell, app name otherwise).
- [ ] Wire workspace PVC for the npm cache; measure. Target: **≤ 10 min per app pipeline** (vs. ~60 min monolith).
- [ ] SonarQube: one Sonar project per app + one for libs, or a single project with `sonar.projectBaseDir` per context — decide with the security team; default in the template is per-app.

**Exit criteria:** pipeline run for `context=shell` and `context=orders` both green end-to-end into DEV.

## Phase 6 — Release Branch Model (0.5 day)

- [ ] Trunk = `main`. Create `release/shell`, `release/orders`, … using the `setup-release-branch` skill.
- [ ] Each release branch's **only sustained diff vs. main**: its `pipeline.yaml` (`context` + `context-root` defaults), its `apps/<app>/helm/values.yaml` and `Chart.yaml` versions. Everything else flows main → release via merge/cherry-pick; never the reverse for deployment config.
- [ ] Configure Tekton triggers: push to `release/<app>` → PipelineRun with `context=<app>`.

**Exit criteria:** pushing a commit to `release/shell` auto-deploys only shell to DEV.

## Phase 7 — Validation & Handover (0.5 day)

- [ ] Smoke checklist in DEV: host route loads, remote lazy-loads via same-origin manifest path, refresh behavior matches the chosen routing mode, shared singleton check (`@angular/core` loaded once — verify in network tab), manifest ConfigMap edit → rollout → new remote URL picked up with no image rebuild.
- [ ] Publish `docs/manifesto.md` + `docs/developer-guide.md` to the team KB.
- [ ] Walk the team through the `agent/` folder: instructions, skills, prompts.
- [ ] Retro: record actual pipeline times vs. the 60-min baseline.

---

## Risks & Mitigations

| Risk | Mitigation |
|---|---|
| NF schematic friction inside Nx (expects `angular.json`) | Manual executor wiring documented as the canonical path (Dev Guide §3) |
| Version drift between host and remotes on shared singletons | `shareAll({singleton, strictVersion, requiredVersion:'auto'})` + single root `package.json` — the monorepo *is* the version contract |
| Deep-link refresh 404s (path-based routing) | Decide routing mode in Phase 0; hash routing needs nothing, path routing ships the optional `templates/tomcat/` fallback files |
| `route.path` and pipeline `context-root` drift apart | Convention `path=/<app>` ↔ `context_root=<app>`; setup-release-branch audit checks the pair |
| Release branches drifting from main | Rule: only helm values/Chart/pipeline context may differ; agent skill `setup-release-branch` audits the diff |
| Lib change silently breaking an app that hasn't rebuilt | Libs are source-built per app; `nx affected` on main PRs runs tests for every impacted app before merge |
| One remote down at runtime | Host routes wrap `loadRemoteModule` with an error boundary route (Dev Guide §4) |

## Rough Timeline

~5–7 working days for one engineer to Definition of Done, assuming platform access exists on day 1. Phases 3–5 parallelize well across two people.
