# Developer Guide — Angular 20 Micro Frontend Monorepo

> This guide is the single source of truth for setting up the workspace, adding new apps,
> and working with shared libraries. Keep it updated. When a convention changes, update this first.

---

## Table of Contents

1. [Mental Model](#1-mental-model)
2. [Repository Structure](#2-repository-structure)
3. [Prerequisites](#3-prerequisites)
4. [First-Time Setup](#4-first-time-setup)
5. [URL Conventions & How Assets Are Served](#5-url-conventions--how-assets-are-served)
6. [How Shared Libraries Work](#6-how-shared-libraries-work)
7. [Adding a New Remote App](#7-adding-a-new-remote-app)
8. [Adding a New Shared Library](#8-adding-a-new-shared-library)
9. [Local Development Workflow](#9-local-development-workflow)
10. [Running Tests](#10-running-tests)
11. [Linting and Boundary Rules](#11-linting-and-boundary-rules)
12. [CI/CD Pipeline and Lib Propagation](#12-cicd-pipeline-and-lib-propagation)
13. [Deployment: Dockerfile and Helm](#13-deployment-dockerfile-and-helm)
14. [Native Federation — How It Works](#14-native-federation--how-it-works)
15. [Debugging Federation Issues](#15-debugging-federation-issues)
16. [Entitlements and Auth](#16-entitlements-and-auth)
17. [Zoneless Migration Checklist](#17-zoneless-migration-checklist)
18. [Naming Conventions](#18-naming-conventions)
19. [Common Commands](#19-common-commands)
20. [Decision Log Reference](#20-decision-log-reference)

---

## 1. Mental Model

This project is a **micro-frontend monorepo**: one git repository containing multiple independently deployable Angular applications, plus shared libraries they all use.

```
Browser navigates to app.example.com
  └─ host-app loads first
       ├─ Lazy-loads meetings remote when user goes to /meetings
       ├─ Lazy-loads reporting remote when user goes to /reporting
       └─ Lazy-loads admin remote when user goes to /admin

Each remote is its own Angular app, served from its own Tomcat pod.
The host-app fetches remote JS bundles at runtime via Native Federation.
The user sees one seamless SPA — they don't know (or care) it's multiple apps.
```

**Key constraints:**
- Remotes must NOT import from other remotes. Ever. Use the event bus or URL params.
- Shared libs are compiled into each app at build time — not served as separate bundles.
- The host-app never re-renders during navigation between remotes — it owns the layout.
- All apps run on the same origin (same hostname). SSO cookies work everywhere automatically.

---

## 2. Repository Structure

```
my-org/                              ← git repo root
│
├── projects/                        ← Angular workspace (newProjectRoot: "projects")
│   ├── host-app/                    ← Host. Navigation, layout, auth init, events landing.
│   ├── meetings/                    ← Remote. Phase 1 — meeting event CRUD.
│   ├── reporting/                   ← Remote. Dashboards, datatables, exports.
│   ├── admin/                       ← Remote. Admin and config pages.
│   └── [future remotes]/
│
├── libs/
│   ├── auth/                        ← HTTP interceptors, auth guard, session model.
│   ├── entitlements/                ← Persona-based access service + guards + directive.
│   ├── api/                         ← Base HttpClient wrapper (ApiService).
│   ├── shared-models/               ← TypeScript interfaces/DTOs. Zero runtime code.
│   ├── shared-utils/                ← Validators, formatters, pipes, constants.
│   ├── ui/                          ← Wrappers for enterprise UI framework (keep minimal).
│   ├── deliverables/                ← Standalone Deliverables component (cross-event).
│   └── event-bus/                   ← Typed CustomEvent wrapper for cross-remote messaging.
│
├── scripts/
│   └── add-remote.js                ← Scaffold a new remote app.
│
├── pipeline.yaml                    ← ROOT. One parameterized Tekton pipeline for all apps.
├── PORTS.md                         ← Assigned local dev ports per app.
├── angular.json                     ← Root Angular CLI workspace config.
├── tsconfig.base.json               ← Shared TypeScript config + @myorg/* path aliases.
├── package.json                     ← All deps + named build/serve/test scripts.
├── jest.preset.js                   ← Root Jest preset for all projects.
└── .eslintrc.json                   ← Root ESLint config with import boundary rules.
```

---

## 3. Prerequisites

| Tool | Version | Notes |
|---|---|---|
| Node.js | ≥ 22 | Use nvm or volta to manage versions |
| npm | ≥ 10 | Ships with Node 22 |
| Angular CLI | 20.x | Install globally: `npm i -g @angular/cli@20` |
| Docker | any | Only needed for building images locally |
| oc (OpenShift CLI) | any | Only needed if interacting with OpenShift directly |

---

## 4. First-Time Setup

```bash
git clone <repo-url>
cd my-org
npm ci
ng version         # should show Angular 20.x
node --version     # should show 22.x

# Start backend (see backend README) — default: http://localhost:8080

npm run serve:host-app  # terminal 1 — http://localhost:20000
npm run serve:meetings  # terminal 2 — http://localhost:20001
```

Navigate to `http://localhost:20000/meetings` — meetings remote should load inside the host-app layout.

---

## 5. URL Conventions & How Assets Are Served

### Two kinds of URLs

| URL type | Example | Who uses it |
|---|---|---|
| User-facing route | `/meetings/123` | Browser address bar, Angular Router |
| Asset base path | `/meetings/remote/` | Where JS bundles and remoteEntry.json are served from |

### Convention

| App | Role | Asset base path | Tomcat context | Local dev port |
|---|---|---|---|---|
| `host-app` | host | `/` | `webapps/ROOT/` | **20000** |
| `meetings` | remote | `/meetings/remote/` | `webapps/meetings/remote/` | **20001** |
| `reporting` | remote | `/reporting/remote/` | `webapps/reporting/remote/` | **20002** |
| `admin` | remote | `/admin/remote/` | `webapps/admin/remote/` | **20003** |

### OpenShift Route mapping

```
app.example.com /                 → host-app pod
app.example.com /meetings/remote  → meetings pod
app.example.com /reporting/remote → reporting pod
app.example.com /admin/remote     → admin pod
```

### Federation manifests

```json
// projects/host-app/public/federation.manifest.json  (deployed)
{
  "meetings":  "/meetings/remote/remoteEntry.json",
  "reporting": "/reporting/remote/remoteEntry.json",
  "admin":     "/admin/remote/remoteEntry.json"
}
```

```json
// projects/host-app/public/federation.manifest.local.json  (local dev)
{
  "meetings":  "http://localhost:20001/meetings/remote/remoteEntry.json",
  "reporting": "http://localhost:20002/reporting/remote/remoteEntry.json",
  "admin":     "http://localhost:20003/admin/remote/remoteEntry.json"
}
```

The host-app's `main.ts` picks the correct manifest based on the build:

```typescript
import { environment } from './environments/environment';

const manifest = environment.production
  ? '/federation.manifest.json'
  : '/federation.manifest.local.json';

initFederation(manifest)
  .catch(err => console.error(err))
  .then(() => import('./bootstrap'));
```

---

## 6. How Shared Libraries Work

Libraries in `libs/` are plain TypeScript source — not built as separate packages. Angular's esbuild compiler follows the TypeScript path aliases in `tsconfig.base.json` and compiles the lib source directly into the app bundle at build time.

```typescript
// In any app file — just import directly
import { EntitlementsService } from '@myorg/entitlements';
import { BaseEvent }           from '@myorg/shared-models';
import { dateRangeValidator }  from '@myorg/shared-utils';
```

Each lib exposes exactly one `index.ts` barrel. Only what's exported from `index.ts` is public API.

---

## 7. Adding a New Remote App

```bash
npm run add-remote -- <name> "<description>"
# Example:
npm run add-remote -- surveys "Survey event type CRUD and reporting"
```

### What the script does

1. Creates `projects/<name>/` with full Angular app structure
2. Creates federation config, environment files, proxy config, Dockerfile, web.xml, Helm chart, Jest config
3. Registers the project in root `angular.json`
4. Adds `build:<name>`, `serve:<name>`, `test:<name>` scripts to `package.json`
5. Updates federation manifests in `projects/host-app/public/`
6. Adds a route to `projects/host-app/src/app/app.routes.ts`
7. Updates ESLint boundary zones in `.eslintrc.json`

### After running the script

```bash
# 1. Verify the host-app route was added correctly
cat projects/host-app/src/app/app.routes.ts

# 2. Verify the manifests were updated
cat projects/host-app/public/federation.manifest.json
cat projects/host-app/public/federation.manifest.local.json

# 3. Test locally
npm run serve:host-app   # terminal 1
npm run serve:<name>     # terminal 2
# Navigate to http://localhost:20000/<name>

# 4. Create the release branch (org Tekton auto-fires on push)
git checkout -b release/<name>
git push -u origin release/<name>
git checkout main
```

---

## 8. Adding a New Shared Library

```bash
mkdir -p libs/<lib-name>/src/lib
touch libs/<lib-name>/src/index.ts
```

Add to `tsconfig.base.json` paths:
```json
"@myorg/<lib-name>": ["libs/<lib-name>/src/index.ts"]
```

Jest picks this up automatically via `pathsToModuleNameMapper` in `jest.preset.js`.

**Rule:** If code is only used by one remote, keep it local to that remote. Libs are for genuinely shared code.

---

## 9. Local Development Workflow

```bash
# Most common
npm run serve:host-app   # http://localhost:20000
npm run serve:meetings   # http://localhost:20001

# All apps
npm run serve:all

# Standalone remote (fastest — no host-app needed)
npm run serve:meetings   # → http://localhost:20001/meetings
```

### Port assignments

| App | Port |
|---|---|
| `host-app` | **20000** |
| `meetings` | **20001** |
| `reporting` | **20002** |
| `admin` | **20003** |
| _next remote_ | **20004+** |

### Environment files (two only)

```typescript
// environment.ts (local dev) — production: false
// environment.prod.ts (all deployed envs) — production: true
```

There is no `dev`, `staging`, or `qa` environment file. Deploy-time values come from Helm ConfigMaps.

---

## 10. Running Tests

```bash
npm test                   # all tests
npm run test:meetings      # one app
npm run test:coverage      # with coverage
npx jest --watch           # watch mode
```

---

## 11. Linting and Boundary Rules

```bash
npm run lint
ng lint meetings
npm run lint:fix
```

**The core rule: remotes cannot import from each other.**

| Source | Can import | Cannot import |
|---|---|---|
| `projects/meetings` | `libs/*` | any other `projects/*` |
| `projects/host-app` | `libs/*` | any `projects/<remote>` |

The `add-remote.js` script keeps `.eslintrc.json` boundary zones up to date automatically.

---

## 12. CI/CD Pipeline and Lib Propagation

### Branch strategy

| Branch | Purpose |
|---|---|
| `main` | All libs + all app code. Source of truth. |
| `release/host-app` | host-app releases. Auto-triggers Tekton. |
| `release/meetings` | meetings releases. Auto-triggers Tekton. |
| `release/reporting` | reporting releases. Auto-triggers Tekton. |
| `release/admin` | admin releases. Auto-triggers Tekton. |

### How it works

Tekton triggers are **org-managed** — a git push to any `release/*` branch automatically fires a PipelineRun. `pipeline.yaml` at the repo root is the shared pipeline definition.

Pipeline stages:
1. `clone` — git clone the release branch at the pushed commit
2. `npm-install` — `npm ci`
3. `ng-build` — `npm run build:<app-name>`
4. `docker-build-push` — buildah, pushes image with git SHA tag

On success, **Harness deploys** the new image to OpenShift (release branches only).

### Lib propagation — developer responsibility

The pipeline does **not** auto-merge main. You are responsible for ensuring your release branch has the lib version you intend to ship.

```bash
# Before pushing to release/meetings, verify it builds with the libs you want:
npm run build:meetings

# Pull lib changes from main when needed:
git checkout release/meetings
git merge main   # or cherry-pick specific commits
npm run build:meetings   # verify
git push
```

### Per-app build parameters

| Release branch | APP_NAME | CONTEXT_ROOT | BUILD_SCRIPT |
|---|---|---|---|
| `release/host-app` | `host-app` | `ROOT` | `build:host-app` |
| `release/meetings` | `meetings` | `meetings/remote` | `build:meetings` |
| `release/reporting` | `reporting` | `reporting/remote` | `build:reporting` |
| `release/admin` | `admin` | `admin/remote` | `build:admin` |

---

## 13. Deployment: Dockerfile and Helm

### Dockerfile

```dockerfile
# projects/<name>/Dockerfile
FROM enterprise-registry.internal/tomcat:10.1-jre21
ARG CONTEXT_ROOT=ROOT
COPY dist/<name>/ /usr/local/tomcat/webapps/${CONTEXT_ROOT}/
COPY src/web.xml  /usr/local/tomcat/webapps/${CONTEXT_ROOT}/WEB-INF/web.xml
RUN rm -rf /usr/local/tomcat/webapps/examples /usr/local/tomcat/webapps/docs \
           /usr/local/tomcat/webapps/host-manager /usr/local/tomcat/webapps/manager
EXPOSE 8080
```

### Helm — only values.yaml differs per app

Helm templates are **identical for all apps**. The `route.yaml` uses a conditional:

```yaml
{{- if .Values.route.path }}
path: {{ .Values.route.path }}
{{- end }}
```

`values.yaml` for host-app (no path = catch-all route):
```yaml
appName:     host-app
contextRoot: ROOT
route:
  host: app.example.com
  tls:
    termination: edge
```

`values.yaml` for a remote (path present):
```yaml
appName:     meetings
contextRoot: meetings/remote
route:
  host: app.example.com
  path: /meetings/remote
  tls:
    termination: edge
```

Harness runs `helm upgrade --install` with `--set image.tag=<sha>` on each deploy.

---

## 14. Native Federation — How It Works

```
1. Browser loads host-app index.html
2. main.ts calls initFederation('/federation.manifest.json')
3. Host fetches /meetings/remote/remoteEntry.json
4. Angular Router matches 'meetings', calls loadRemoteModule('meetings', './routes')
5. Native Federation downloads /meetings/remote/main.abc.js
6. REMOTE_ROUTES resolved — Angular renders meetings components
```

Each remote exposes only its routes:
```javascript
// federation.config.mjs
exposes: { './routes': './src/app/remote-entry/entry.routes.ts' }
```

---

## 15. Debugging Federation Issues

**Remote doesn't load:**
```bash
curl http://localhost:20001/meetings/remote/remoteEntry.json
# Should return JSON. If 404: check servePath in angular.json serve options.
```

**Routes not found:** Check `entry.routes.ts` exports `REMOTE_ROUTES` and host-app uses `.then(m => m.REMOTE_ROUTES)`.

**Changes not reflected:** Restart the remote's dev server — HMR doesn't cross federation boundaries.

---

## 16. Entitlements and Auth

Same-origin SSO. No token storage. The `authInterceptor` (from `@myorg/auth`) handles CSRF forwarding and 401 redirects.

Four personas: `EVENT_OWNER`, `REVIEWER`, `APPROVER`, `EVENT_MANAGER`.

```html
<button *hasRole="'EVENT_MANAGER'">Manage All Events</button>
```
```typescript
readonly canEdit = computed(() => this.ent.hasRoleForEvent(this.eventId(), 'EVENT_OWNER'));
```

---

## 17. Zoneless Migration Checklist

Rules to follow **today** so migration is one line when the UI framework allows:

- [ ] `ChangeDetectionStrategy.OnPush` on every `@Component`
- [ ] `signal<T>()` for component state
- [ ] `toSignal()` to consume observables in templates
- [ ] `computed()` for derived values
- [ ] Never call `ChangeDetectorRef.detectChanges()` or `NgZone.run()`

Migration when ready — one change per app:
```typescript
// app.config.ts
provideZonelessChangeDetection()   // replaces provideZoneChangeDetection(...)
```

---

## 18. Naming Conventions

| Thing | Convention | Example |
|---|---|---|
| App folder | `kebab-case` | `projects/meetings` |
| Lib folder | `kebab-case` | `libs/shared-models` |
| Route export | `REMOTE_ROUTES` | same in all remotes |
| Feature branch | `feature/<ticket>-<desc>` | `feature/PROJ-123-meeting-form` |
| Release branch | `release/<app-name>` | `release/meetings` |
| Docker image tag | git SHA | `abc1234` |
| CONTEXT_ROOT | `ROOT` (host-app), `<name>/remote` (remotes) | `meetings/remote` |
| Environment files | 2 only | `environment.ts`, `environment.prod.ts` |

---

## 19. Common Commands

```bash
# Build
npm run build:host-app
npm run build:meetings

# Serve
npm run serve:host-app
npm run serve:meetings
npm run serve:all

# Test
npm test
npm run test:meetings
npm run test:coverage

# Lint
npm run lint
npm run lint:fix

# Scaffold
npm run add-remote -- <name> "<description>"

# Verify build output
npm run build:meetings
ls dist/meetings/
grep 'base href' dist/meetings/index.html   # → /meetings/remote/

# Apply pipeline to cluster (one-time, or when pipeline.yaml changes)
oc apply -f pipeline.yaml

# Check OpenShift routes
oc get routes
oc describe route meetings
```

---

## 20. Decision Log Reference

| ADR | Decision | Rationale |
|---|---|---|
| ADR-001 | No NX — plain Angular CLI workspace | Simplicity; `add-remote.js` for scaffolding |
| ADR-002 | Native Federation | ESM-native, no Webpack config |
| ADR-003 | Build-time libs via tsconfig paths | No registry, no version drift |
| ADR-004 | Service-based state, backend as source of truth | Remotes independently deployable |
| ADR-005 | Same-origin, path-based routing | No CORS, one SSO session |
| ADR-006 | `/<app>/remote/` asset base path | Clearly identifies federation assets |
| ADR-007 | host-app at Tomcat ROOT context | Entry point must be at `/` |
| ADR-008 | Lib propagation is developer-managed | Pipeline does not auto-merge main; devs control which lib version ships |
| ADR-009 | OnPush + Signals everywhere | One-line migration to zoneless when UI framework allows |
| ADR-010 | Jest only | Vitest to be evaluated at Angular 21 upgrade |
| ADR-011 | Tekton (org-managed triggers) + Harness deploy | Org wires triggers; pipeline = clone → install → build → push; Harness deploys |
| ADR-012 | Two environment files only | Deploy-time values from Helm ConfigMaps; one image per environment |
| ADR-013 | Helm templates identical — only `values.yaml` differs | `route.yaml` uses `{{- if .Values.route.path }}` conditional |
