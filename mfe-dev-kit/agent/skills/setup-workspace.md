---
name: setup-workspace
description: Bootstrap the entire Nx + Native Federation monorepo from scratch — workspace creation, host + first remote, federation wiring, Jest, boundaries, Dockerfiles, helm, pipeline. Use for greenfield repo setup or when recreating the skeleton, whenever someone says "set up the repo", "bootstrap the workspace", or "create the monorepo".
---

# Skill: setup-workspace

## Inputs (BLOCKED if missing)
- `org`: npm scope / registry org (e.g. `acme`)
- `host_name`: host app name (default `shell` — confirm, don't assume silently)
- `remotes`: list of initial remote names (at least one)
- Registry base URL, cluster route domain, DEV namespace (may be deferred with TODO placeholders if the engineer says so)

## Steps

### Phase A — Workspace
1. `npx create-nx-workspace@21 <repo> --preset=apps --pm=npm --nxCloud=skip`
2. `npm i -D @nx/angular@21 @nx/jest @nx/eslint @angular-architects/native-federation@^20`
3. Add `.nvmrc` (`22`), `.editorconfig`, `.gitignore` additions (`dist`, `coverage`, `.nx/cache`).
4. **Checkpoint:** show tree + package.json diff to the engineer before continuing.

### Phase B — Apps
5. Generate host and each remote:
   `npx nx g @nx/angular:application apps/<name> --standalone --routing --style=scss --bundler=esbuild --unit-test-runner=jest`
6. Tag each in `project.json` per `agent/rules/architecture-rules.md`.
7. Wire Native Federation per app (manual path — see docs/developer-guide.md §3):
   - Copy `templates/federation.config.remote.js` (or `.host.js` for the host) to `apps/<name>/federation.config.js`, substitute `__APP_NAME__`.
   - Rename generated `build` → `esbuild`, `serve` → `serve-original` in `project.json`; add NF wrapper targets (`@angular-architects/native-federation:build`).
   - Split `main.ts`/`bootstrap.ts` from `templates/main.ts.template` (host passes manifest path; remotes call `initFederation()` bare).
   - Host: add `src/assets/federation.manifest.json` from `templates/federation.manifest.json` with localhost ports (host 20000, remotes 20001+ in generation order); fix each app's serve port in project.json accordingly and add `start:<app>` scripts to package.json (see `templates/package.json.template`).
   - Host routes: one `loadRemoteModule('<remote>', './Routes')` lazy route per remote, each with the error-boundary `.catch` (developer-guide §4).
8. **Checkpoint:** run `nx serve` for host + first remote; confirm the remote renders inside the host. Show evidence (terminal output / screenshot instruction).

### Phase C — Libs baseline
9. Generate `libs/shared/ui`, `libs/shared/util`, `libs/shared/data-access` with `--importPath=@<org>/shared-<type>`; tag them.
10. Add boundary rules to root ESLint config from `agent/rules/architecture-rules.md`. Prove enforcement: add a temporary illegal import app→app, show the lint failure, remove it.

### Phase D — Delivery skeleton
11. Per app: copy `templates/Dockerfile.template` → `apps/<name>/Dockerfile` (only edit: the app name in the COPY dist path). Copy `templates/tomcat/` only if path-based Angular routing was chosen (record the decision in docs/decisions.md).
12. Per app: copy `templates/helm/` → `apps/<name>/helm/`; substitute `__APP_NAME__` in `Chart.yaml` + `values.yaml` only. All apps share one `route.host`; shell gets `route.path: /` + `app.role: host` + `federationManifest` with `/<remote>/remoteEntry.json` entries; remotes get `route.path: /<name>` and `probes.path: /<name>/index.html`.
12b. Workspace root: copy `templates/package.json.template` scripts/husky/lint-staged blocks, `templates/husky/` → `.husky/`, `templates/environments/` into each app's `src/environments/` (wire fileReplacements), `templates/proxy.conf.json.template` → each app's `proxy.conf.json` (wire serve target `proxyConfig`), `templates/README-repo.md` → repo `README.md`.
13. Copy `templates/pipeline.yaml` → root `pipeline.yaml` (leave context default as `__APP_NAME__` on main — release branches set it).
14. Run `helm lint apps/<name>/helm` and `helm template` for each app; fix until clean.

### Phase E — Wrap up
15. Copy `docs/`, `agent/`, `EXECUTION-PLAN.md` from the kit into the repo root if not present.
16. Commit per phase: `chore(workspace): ...`, `feat(<app>): ...` with Jira ID.

## Verification
- `npx nx run-many -t lint test build` green for all projects.
- Host loads every remote locally via manifest.
- `helm lint` clean per app; Dockerfiles diff-identical to template (`diff <(sed ...) ...` — show output).

## Report
Tree of created projects, commands run, checkpoint evidence, list of TODO placeholders left (registry URLs etc.), next step pointer → `skills/setup-release-branch.md`.
