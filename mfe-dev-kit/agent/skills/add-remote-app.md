---
name: add-remote-app
description: Add a new remote micro frontend under apps/, wire Native Federation, register it in the shell, and stamp out its Dockerfile/helm/pipeline artifacts. Use whenever someone wants a "new app", "new remote", "new micro frontend", or a new independently deployable module — but ONLY after app-or-lib-decision confirms it should be an app.
---

# Skill: add-remote-app

## Preconditions
- Decision confirmed via `skills/app-or-lib-decision.md` (ask for the outcome; if not done, run it first).
- Name approved by engineer: kebab-case, business-meaningful, no `-app` suffix, not already in `nx show projects`.

## Inputs (BLOCKED if missing)
- `app_name`
- Jira ID
- DEV route host for the app (or explicit "use naming convention": `<app>-dev.apps.<domain>`)

## Steps
1. Generate:
   `npx nx g @nx/angular:application apps/<app_name> --standalone --routing --style=scss --bundler=esbuild --unit-test-runner=jest`
2. Tag in `project.json`: `["type:app", "scope:<app_name>", "role:remote"]`.
3. Federation wiring (developer-guide §3):
   - `federation.config.js` from `templates/federation.config.remote.js` (substitute name; exposes exactly `./Routes`).
   - Rename `build`→`esbuild`, `serve`→`serve-original`; add NF wrapper targets.
   - Split `main.ts`/`bootstrap.ts`; remote calls `initFederation()` with no args.
   - Pick the next free local port (shell=20000, remotes 20001+; check existing apps' serve options); record it, and add a matching `start:<app_name>` script to the root package.json.
4. Register in shell:
   - Add lazy route in `apps/shell/src/app/app.routes.ts` via `loadRemoteModule('<app_name>', './Routes')` WITH the error-boundary `.catch`.
   - Add entry to `apps/shell/src/assets/federation.manifest.json` (localhost:port).
   - Add TODO entry to `apps/shell/helm/values.yaml` `federationManifest` — deployed value is the same-origin relative path `/<app_name>/remoteEntry.json` (set on release/shell).
5. Delivery artifacts:
   - `templates/Dockerfile.template` → `apps/<app_name>/Dockerfile`; the ONLY edit is the app name in the COPY dist path.
   - `templates/tomcat/` → only if the workspace uses path-based Angular routing (check docs/decisions.md); skip for hash routing.
   - `templates/helm/` → `apps/<app_name>/helm/`; substitute `__APP_NAME__` in Chart.yaml + values.yaml only. Verify: `route.host` equals the other apps' host, `route.path: /<app_name>`, `probes.path: /<app_name>/index.html`, role stays `remote`.
6. Do NOT create the release branch in this skill — hand off to `skills/setup-release-branch.md` (report it as next step). Never push branches without engineer approval.
7. Commit: `feat(<app_name>): scaffold remote app [<JIRA-ID>]` (+ separate commit for shell registration: `feat(shell): register <app_name> remote [<JIRA-ID>]`).

## Verification
- `npx nx serve <app_name>` standalone renders.
- `npx nx serve shell` + remote: shell route loads the remote.
- `npx nx test <app_name>` and `npx nx lint <app_name>` green.
- `helm lint apps/<app_name>/helm` clean; Dockerfile diff vs template shows only the COPY dist path line; `route.path` segment == intended pipeline `context-root`.

## Report
Files created/modified, port assigned, route path added in shell, verification output, next steps: (1) setup-release-branch (context AND context-root=<app_name>), (2) add `/<app_name>/remoteEntry.json` to shell's release-branch federationManifest, (3) Sonar project creation for `mfe-<app_name>`.
