# Developer Guide

Hands-on companion to the [Manifesto](./manifesto.md). This is the "how"; the manifesto is the "why/what". Snippets assume Angular 20 / Nx 21 / `@angular-architects/native-federation@^20`.

---

## 1. Local environment

```bash
# Node 22 LTS (see .nvmrc)
nvm use          # or nvm-windows: nvm use 22
npm ci
npx nx show projects            # see what exists BEFORE creating anything
npx nx graph                    # visualize the dependency graph
```

Windows note: everything runs on plain npm/Nx — no WSL required. If corporate proxy blocks the Nx daemon's ports, set `NX_DAEMON=false`.

## 2. Creating projects

Always check for an existing project first (`nx show projects`, `nx graph`), then run the decision flow (agent skill `app-or-lib-decision`) if you're unsure.

```bash
# Remote app
npx nx g @nx/angular:application apps/payments \
  --standalone --routing --style=scss --bundler=esbuild --unit-test-runner=jest

# Shared lib
npx nx g @nx/angular:library libs/shared/ui \
  --standalone --unit-test-runner=jest --importPath=@org/shared-ui
```

Then tag the project in its `project.json`:

```json
"tags": ["type:app", "scope:payments"]        // apps
"tags": ["type:ui", "scope:shared"]           // libs
```

Boundary rules live in the root ESLint config (see `agent/rules/architecture-rules.md`). Run `npx nx lint <project>` to verify.

## 3. Wiring Native Federation (manual, canonical path)

The `ng add` schematic expects `angular.json`; in Nx we wire it by hand. Once per app:

**3.1 Install (workspace root, once):**
```bash
npm i -D @angular-architects/native-federation@^20
```

**3.2 `apps/<app>/federation.config.js`** — copy from `templates/federation.config.remote.js` (or `.host.js` for the shell). Remotes expose their routes:

```js
const { withNativeFederation, shareAll } = require('@angular-architects/native-federation/config');

module.exports = withNativeFederation({
  name: 'payments',
  exposes: { './Routes': './apps/payments/src/app/app.routes.ts' },
  shared: {
    ...shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' }),
  },
  skip: ['rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket'],
});
```

**3.3 Swap executors in `apps/<app>/project.json`:**

```json
{
  "targets": {
    "build": {
      "executor": "@angular-architects/native-federation:build",
      "options": { "target": "payments:esbuild:production" },
      "configurations": { "development": { "target": "payments:esbuild:development" } }
    },
    "esbuild": { /* the original @nx/angular application build target, renamed */ },
    "serve": {
      "executor": "@angular-architects/native-federation:build",
      "options": { "target": "payments:serve-original:development", "rebuildDelay": 0, "dev": true }
    },
    "serve-original": { /* the original dev-server target, renamed */ }
  }
}
```

Pattern: rename the generated `build`/`serve` targets, then add NF wrappers pointing at them. The NF builder wraps Angular's application builder and emits `remoteEntry.json` + import maps.

**3.4 Bootstrap split (`main.ts` → `bootstrap.ts`):**

```ts
// main.ts
import { initFederation } from '@angular-architects/native-federation';

initFederation('/assets/federation.manifest.json')   // host: manifest path; remotes: initFederation()
  .catch(err => console.error(err))
  .then(_ => import('./bootstrap'))
  .catch(err => console.error(err));
```

`bootstrap.ts` contains the original `bootstrapApplication(...)` call.

**3.5 Host manifest** — `apps/shell/src/assets/federation.manifest.json`:

```json
{ "payments": "http://localhost:20001/remoteEntry.json" }
```

In deployed environments this file is **overridden by a ConfigMap** (see §6) — never hardcode env URLs.

## 4. Host routing to remotes

```ts
// apps/shell/src/app/app.routes.ts
import { loadRemoteModule } from '@angular-architects/native-federation';

export const appRoutes: Routes = [
  {
    path: 'payments',
    loadChildren: () =>
      loadRemoteModule('payments', './Routes')
        .then(m => m.appRoutes)
        .catch(() => import('./remote-error/remote-error.routes').then(m => m.routes)), // error boundary
  },
];
```

Every remote route in the shell gets the `.catch` error-boundary — a down remote must degrade to a friendly error page, not a white screen.

## 5. Running locally

```bash
npx nx serve payments   # :20001 — remote runs standalone too
npx nx serve shell      # :20000 — loads payments via the manifest
npx nx test payments    # Jest
npx nx affected -t test lint   # what your change actually touches
```

## 6. From code to DEV

1. **Image:** `apps/<app>/Dockerfile` (enterprise base-image template) — the *pipeline* runs `npx nx build <app> --base-href=/<context_root>/` first, then the image simply copies `dist/apps/<app>/browser/` into Tomcat `webapps/<context_root>/` (`ROOT` for the shell, the app name for remotes). Same-origin path routing means no CORS config; the enterprise base image already handles `.mjs` MIME. SPA fallback files (`templates/tomcat/`) are only needed if the team adopts path-based Angular routing — with hash routing, nothing extra.
2. **Helm:** `apps/<app>/helm/` — you only ever touch `values.yaml` (image, route `path`, probes path, env config, and for the shell: the `federationManifest` block with same-origin relative paths like `/orders/remoteEntry.json`) and `Chart.yaml` versions. `route.host` is identical for every app in an environment; TLS settings must match across all routes sharing it. Templates are shared and normalized — do not edit them per app.
3. **Pipeline:** push to `release/<app>` → Tekton runs `pipeline.yaml` with `context=<app>` and `context-root=<app>|ROOT`: install → lint → jest → Sonar → `nx build` (with base-href) + buildah → SBOM → `helm upgrade`.
4. **Verify:** route loads, deep-link refresh works, network tab shows `@angular/core` fetched once (singleton check), and for the shell — the manifest served is the ConfigMap version (`kubectl get cm shell-federation-manifest -o yaml`).

## 7. Common tasks

| Task | Do this |
|---|---|
| New remote app | Ask the agent → skill `add-remote-app` (or follow §2–§4 manually) |
| New shared lib | Skill `add-shared-lib` |
| "App or lib?" | Skill `app-or-lib-decision` |
| Onboard legacy helm chart | Skill `normalize-helm` |
| New release branch | Skill `setup-release-branch` |
| Change a remote's URL in an env | Edit shell `values.yaml` on `release/shell` → deploy. No rebuild. |
| Upgrade Angular | One PR on `main`, all apps together (single package.json). Use Nx migrations. Never upgrade a single app. |

## 8. Prompt library

Copy-paste starters for the agent (full versions in `agent/prompts/`). Always let the agent read `agent/agent-instructions.md` first.

**Decide app vs lib:**
> Follow agent/skills/app-or-lib-decision.md. I need to build <description of module: who uses it, does it need its own URL/deploy cadence, which team owns it>. Recommend apps/ vs libs/ vs extending an existing project, with reasoning and the exact generate commands. Do not create anything yet.

**Add a new remote:**
> Follow agent/skills/add-remote-app.md to create a remote named `<name>` exposing `./Routes`, register it in the shell's routes + manifest, add Dockerfile and normalized helm/ from templates, and prepare (but do not push) release/<name>. Report BLOCKED per the protocol if anything is ambiguous.

**Normalize legacy helm:**
> Follow agent/skills/normalize-helm.md. Here is the legacy chart for `<app>` (attached/pasted). Map it onto our shared helm templates so only values.yaml and Chart.yaml carry app-specific content. List every legacy setting you could not map and propose where it should live.

**Repo bootstrap (greenfield):**
> Follow agent/skills/setup-workspace.md end to end for org `<org>`, host `shell`, first remote `<name>`. Stop at each phase checkpoint and show me the diff before continuing.

## 9. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| Host: `Failed to fetch remoteEntry.json` | Remote pods down, wrong manifest path (must be `/<app>/remoteEntry.json` deployed), or route `path` ≠ pipeline `context-root` |
| 404 on deep-link refresh in DEV | Expected with path-based Angular routing and no SPA fallback — either use hash routing (default) or add `templates/tomcat/` files to the image |
| `.mjs` served with wrong MIME | Enterprise base image's `conf/web.xml` patch missing/changed — verify the sed step in the Dockerfile |
| Assets 404 when opening a remote directly at `/<app>` | Built without `--base-href=/<app>/` — pipeline derives it from `context-root`; check the build step log |
| Two copies of Angular loading | A shared dep escaped `shareAll` (check `skip` list) or versions diverged — should be impossible with one root package.json; check for a stray nested package.json |
| NF build can't find a dependency in the browser | Node-only package pulled in by `shareAll` → add it to `skip` in `federation.config.js` |
| Nx daemon issues on Windows/VPN | `NX_DAEMON=false` in `.env` |
