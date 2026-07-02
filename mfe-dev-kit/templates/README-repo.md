# <Repo Name> — Frontend Micro Frontends (Angular 20 · Nx · Native Federation)

Monorepo for the frontend micro frontends. The backend is a **separate service** (Spring Boot) — it is not built or run from this repo.

## Prerequisites

- Node 22 LTS (`nvm use` picks it up from `.nvmrc`)
- npm 10+
- Backend for local dev: either run the Spring Boot service locally, or point the proxy at the deployed DEV backend (see "Backend" below)

```bash
npm ci
```

`npm ci` also installs the husky git hooks (`prepare` script): pre-commit formats staged files + lints affected projects; pre-push runs affected tests.

## Running locally

### Ports

Locally every dev server needs its **own** port — the "everything on one origin" setup only exists in deployed environments, where OpenShift path-based routing puts host, remotes, and backend behind the same route URL.

| What | Local port | Deployed |
|---|---|---|
| shell (host) | 20000 | same origin, `/` |
| orders (remote) | 20001 | same origin, `/mfe/orders/` |
| payments (remote) | 20002 | same origin, `/mfe/payments/` |
| backend (Spring Boot, separate repo) | 8081 | same origin, `/api` |

Ports are fixed in each app's `project.json` serve target. When adding a remote, take the next free port and add it to this table.

### The commands

```bash
# Host only (remotes it can't reach just show the error-boundary page)
npm run start:shell

# One remote standalone (fastest loop when working inside a single remote)
npm run start:orders

# Host + everything (full experience)
npm run start:all

# Host + a specific combination (comma-separated)
npm run start:with -- shell,orders
```

Open http://localhost:20000. The shell reads `src/assets/federation.manifest.json`, which for local dev maps each remote to its localhost port:

```json
{
  "orders": "http://localhost:20001/remoteEntry.json",
  "payments": "http://localhost:20002/remoteEntry.json"
}
```

In deployed environments this file is replaced by a ConfigMap with **same-origin relative paths** (e.g. `"/mfe/orders/remoteEntry.json"`) — never edit env URLs into the local file.

### Backend

App code always calls `environment.apiBaseUrl` = `'/api'` — locally and deployed, no branching. The dev server proxy (`proxy.conf.json` per app) forwards `/api` to the real backend:

- **Local backend:** default target `http://localhost:8081` — start your Spring Boot service and go.
- **No local backend?** Change the proxy target to the deployed DEV route (`https://<dev-route>`) and keep `changeOrigin: true`. Zero code changes.

Environment files:
- `environment.ts` — deployed defaults (same-origin relative URLs only)
- `environment.development.ts` — local (used automatically by `nx serve` via fileReplacements)
- Truly environment-specific values (feature flags, external URLs) come from `/assets/env-config.json` at runtime (ConfigMap) — not from environment files.

## Testing, building, formatting

```bash
npm run test              # all projects
npm run test:affected     # only what your change touches (use this)
npx nx test orders --watch

npm run build             # production build, all apps
npx nx build orders       # one app

npm run lint
npm run format            # prettier via nx format
npm run graph             # visualize the project graph
```

## Where things live

- `apps/` — deployable apps: `shell` is the host, everything else is a remote. Apps never import each other.
- `libs/` — shared code, built from source into each app. No packages, no versions.
- `docs/manifesto.md` — the rules. Read once, argue via PR.
- `docs/developer-guide.md` — federation wiring, troubleshooting, prompt library.
- `agent/` — AI agent instructions, skills, and prompts for repetitive workflows (new app, new lib, app-vs-lib decision, helm normalization, release branches).

## Common gotchas

- **Blank page / remote won't load locally:** is that remote's dev server actually running on its port? Check the manifest entry matches.
- **`/api` 404 locally:** backend not running on 8081, or proxy target not updated.
- **Port already in use:** another app's serve target claimed it — check the port table.
- **Husky hook too slow on pre-push:** run `git push --no-verify` once if you must, then fix the failing affected tests.
