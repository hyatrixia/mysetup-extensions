# Angular 20 Micro-Frontend Architecture

> Living document. Update when conventions change. Last updated: 2026-07.

---

## Table of Contents

1. [Overview](#1-overview)
2. [Workspace Structure](#2-workspace-structure)
3. [Native Federation Configuration](#3-native-federation-configuration)
4. [Shared Libraries](#4-shared-libraries)
5. [State Management](#5-state-management)
6. [Auth and Entitlements](#6-auth-and-entitlements)
7. [Component and Change Detection Strategy](#7-component-and-change-detection-strategy)
8. [Routing](#8-routing)
9. [Testing](#9-testing)
10. [Deployment Architecture](#10-deployment-architecture)
11. [Boundary Enforcement and Developer Workflow](#11-boundary-enforcement-and-developer-workflow)
12. [Outstanding Decisions](#12-outstanding-decisions)
13. [Architecture Decision Log](#13-architecture-decision-log)

---

## 1. Overview

### What we are building

An Angular 20 micro-frontend monorepo for an event management platform. Phase 1 covers the Meetings event type. Future phases add Reporting, Surveys, Exams, and other event types as separate remotes.

### Architecture summary

```
One git repo
  ├── projects/host-app     ← Angular app. Entry point. Layout + navigation.
  ├── projects/meetings     ← Angular app. Phase 1. Meeting event CRUD.
  ├── projects/reporting    ← Angular app. Dashboards and exports.
  ├── projects/admin        ← Angular app. Admin configuration.
  └── libs/                 ← Shared TypeScript source. Built into each app at compile time.

One OpenShift hostname (app.example.com)
  ├── /                     → host-app pod (Tomcat ROOT)
  ├── /meetings/remote/     → meetings pod
  ├── /reporting/remote/    → reporting pod
  └── /admin/remote/        → admin pod

One Tekton pipeline (pipeline.yaml at repo root)
  └── Parameterized. Org-managed triggers fire on release/* branch push.
      Harness deploys on pipeline success.
```

### Key decisions (summary)

- **No NX** — vanilla Angular CLI workspace, `projects/` folder, `add-remote.js` for scaffolding
- **Native Federation** — ESM-native, no Webpack
- **Build-time libs** — TypeScript path aliases, no lib registry
- **Same-origin routing** — path-based, one hostname, SSO cookies work everywhere
- **Tekton + Harness** — org-managed triggers, Harness deploys
- **Two environment files** — `environment.ts` (local) and `environment.prod.ts` (deployed)
- **OnPush + Signals** — zone.js today, one-line migration to zoneless later

---

## 2. Workspace Structure

```
my-org/
│
├── projects/
│   ├── host-app/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   │   ├── app.component.ts
│   │   │   │   ├── app.config.ts
│   │   │   │   └── app.routes.ts            ← loadRemoteModule() per remote
│   │   │   ├── environments/
│   │   │   │   ├── environment.ts
│   │   │   │   └── environment.prod.ts
│   │   │   └── main.ts                      ← initFederation() manifest selection
│   │   ├── public/
│   │   │   ├── federation.manifest.json      ← relative paths (deployed)
│   │   │   └── federation.manifest.local.json ← localhost URLs (local dev)
│   │   ├── helm/
│   │   │   ├── Chart.yaml
│   │   │   ├── values.yaml                  ← no route.path = catch-all
│   │   │   └── templates/
│   │   │       ├── deployment.yaml
│   │   │       ├── service.yaml
│   │   │       └── route.yaml               ← identical template for all apps
│   │   ├── federation.config.mjs
│   │   ├── Dockerfile
│   │   └── tsconfig.app.json
│   │
│   └── meetings/
│       ├── src/
│       │   ├── app/
│       │   │   ├── remote-entry/
│       │   │   │   └── entry.routes.ts      ← exports REMOTE_ROUTES
│       │   │   ├── app.config.ts
│       │   │   └── app.routes.ts
│       │   ├── environments/
│       │   │   ├── environment.ts
│       │   │   └── environment.prod.ts
│       │   └── main.ts
│       ├── helm/
│       │   ├── Chart.yaml
│       │   ├── values.yaml                  ← route.path: /meetings/remote
│       │   └── templates/                   ← same templates as host-app
│       ├── proxy.conf.json
│       ├── federation.config.mjs
│       ├── Dockerfile
│       └── tsconfig.app.json
│
├── libs/
│   ├── auth/src/index.ts
│   ├── entitlements/src/index.ts
│   ├── api/src/index.ts
│   ├── shared-models/src/index.ts
│   ├── shared-utils/src/index.ts
│   ├── ui/src/index.ts
│   ├── deliverables/src/index.ts
│   └── event-bus/src/index.ts
│
├── scripts/
│   └── add-remote.js
│
├── pipeline.yaml                     ← Root. One parameterized Tekton pipeline for all apps.
├── angular.json                      ← All projects registered here (newProjectRoot: "projects")
├── tsconfig.base.json                ← Workspace TS config. All @myorg/* path aliases live here.
├── jest.preset.js
├── package.json
└── .eslintrc.json
```

---

## 3. Native Federation Configuration

### host-app federation.config.mjs

```javascript
import { withNativeFederation, shareAll } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'host-app',
  shared: {
    ...shareAll({
      singleton: true,
      strictVersion: false,
      requiredVersion: 'auto',
      includeSecondaries: false,
    }),
  },
  skip: [
    'rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket',
    '@angular/animations/browser',
    '@angular/common/http/testing',
    '@angular/core/testing',
    '@angular/platform-browser/testing',
    '@angular/platform-browser-dynamic/testing',
    '@angular/router/testing',
  ],
});
```

### Remote federation.config.mjs (meetings example)

```javascript
import { withNativeFederation, shareAll } from '@angular-architects/native-federation/config';

export default withNativeFederation({
  name: 'meetings',
  exposes: {
    './routes': './src/app/remote-entry/entry.routes.ts',
  },
  shared: {
    ...shareAll({
      singleton: true,
      strictVersion: false,
      requiredVersion: 'auto',
      includeSecondaries: false,
    }),
  },
  skip: [
    'rxjs/ajax', 'rxjs/fetch', 'rxjs/testing', 'rxjs/webSocket',
    '@angular/animations/browser',
    '@angular/common/http/testing',
    '@angular/core/testing',
    '@angular/platform-browser/testing',
    '@angular/platform-browser-dynamic/testing',
    '@angular/router/testing',
  ],
});
```

### host-app main.ts

```typescript
import { initFederation } from '@angular-architects/native-federation';
import { environment }    from './environments/environment';

const manifest = environment.production
  ? '/federation.manifest.json'
  : '/federation.manifest.local.json';

initFederation(manifest)
  .catch(err => console.error(err))
  .then(() => import('./bootstrap'));
```

### host-app app.routes.ts

```typescript
import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

export const routes: Routes = [
  {
    path: 'meetings',
    loadChildren: () =>
      loadRemoteModule('meetings', './routes').then(m => m.REMOTE_ROUTES),
  },
  {
    path: 'reporting',
    loadChildren: () =>
      loadRemoteModule('reporting', './routes').then(m => m.REMOTE_ROUTES),
  },
  {
    path: 'admin',
    loadChildren: () =>
      loadRemoteModule('admin', './routes').then(m => m.REMOTE_ROUTES),
  },
  { path: '', redirectTo: 'meetings', pathMatch: 'full' },
  { path: '**', redirectTo: 'meetings' },
];
```

### Remote entry.routes.ts

```typescript
// projects/meetings/src/app/remote-entry/entry.routes.ts
import { Routes } from '@angular/router';
import { entitlementsGuard } from '@myorg/entitlements';

export const REMOTE_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('../meetings-list/meetings-list.component').then(m => m.MeetingsListComponent),
  },
  {
    path: ':id',
    loadComponent: () =>
      import('../meeting-detail/meeting-detail.component').then(m => m.MeetingDetailComponent),
  },
  {
    path: ':id/edit',
    canActivate: [entitlementsGuard('EVENT_OWNER')],
    loadComponent: () =>
      import('../meeting-form/meeting-form.component').then(m => m.MeetingFormComponent),
  },
];
```

---

## 4. Shared Libraries

### Path aliases (tsconfig.base.json)

```json
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "target": "ES2022",
    "module": "ES2022",
    "strict": true,
    "paths": {
      "@myorg/auth":           ["libs/auth/src/index.ts"],
      "@myorg/entitlements":   ["libs/entitlements/src/index.ts"],
      "@myorg/api":            ["libs/api/src/index.ts"],
      "@myorg/shared-models":  ["libs/shared-models/src/index.ts"],
      "@myorg/shared-utils":   ["libs/shared-utils/src/index.ts"],
      "@myorg/ui":             ["libs/ui/src/index.ts"],
      "@myorg/deliverables":   ["libs/deliverables/src/index.ts"],
      "@myorg/event-bus":      ["libs/event-bus/src/index.ts"]
    }
  }
}
```

### How build-time compilation works

```
ng build meetings
  → reads projects/meetings/**/*.ts
  → encounters import { ApiService } from '@myorg/api'
  → follows tsconfig.base.json path: @myorg/api → libs/api/src/index.ts
  → compiles libs/api/src/**/*.ts inline
  → outputs dist/meetings/ (self-contained: app code + lib code)
```

No separate lib build step. No lib version number. No registry.

### Lib propagation

Libs live on `main`. The pipeline does **not** auto-merge main into release branches. Developers control which lib version ships with each release — merge from main to your release branch before pushing when you need lib changes.

---

## 5. State Management

No NgRx. No shared frontend state store.

```
Remote A needs data → calls its own service → HTTP → backend
Remote B needs data → calls its own service → HTTP → backend
```

The backend is the source of truth. Each remote manages its own local component state via Signals.

For cross-remote communication (e.g. host-app notifies a remote of a context change): use `@myorg/event-bus` (typed CustomEvent wrapper).

---

## 6. Auth and Entitlements

### Auth

Same-origin SSO. Cookies attach automatically. No token storage.

`@myorg/auth` provides:
- `authInterceptor` — forwards CSRF token, handles 401 globally
- `AuthGuard` — redirects unauthenticated users to SSO login

### Entitlements

Four event-scoped personas:

| Persona | Scope | Capabilities |
|---|---|---|
| `EVENT_OWNER` | Events they created | View, edit, submit, cancel, reopen |
| `REVIEWER` | Assigned events | First-level review |
| `APPROVER` | Assigned events | Final approval |
| `EVENT_MANAGER` | All events in portfolio | View and modify any event |

```typescript
// Template directive
<button *hasRole="'EVENT_MANAGER'">Manage All Events</button>

// Computed signal
readonly canEdit = computed(() => this.ent.canEditEvent(this.eventId()));

// Route guard
{ path: ':id/edit', canActivate: [entitlementsGuard('EVENT_OWNER')] }
```

---

## 7. Component and Change Detection Strategy

All components use `ChangeDetectionStrategy.OnPush`. All state uses Signals.

```typescript
@Component({
  selector: 'app-meeting-form',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `...`,
})
export class MeetingFormComponent {
  readonly meetingId = input.required<string>();
  readonly meeting   = toSignal(
    toObservable(this.meetingId).pipe(switchMap(id => this.svc.getMeeting(id)))
  );
  readonly title = signal('');
}
```

### Zoneless migration path

When the enterprise UI framework supports zoneless:

```typescript
// app.config.ts — one change per app
provideZonelessChangeDetection()   // replaces provideZoneChangeDetection(...)
```

```json
// angular.json — remove zone.js from polyfills per app
"polyfills": []
```

No other changes needed if OnPush + Signals are used consistently.

---

## 8. Routing

### URL structure

| URL | What happens |
|---|---|
| `app.example.com/meetings` | HAProxy → host-app pod → host-app Angular Router → loads meetings remote |
| `app.example.com/meetings/remote/main.js` | HAProxy → meetings pod → Tomcat serves the JS file |

User navigation paths go to the host-app catch-all Route. Remote asset requests go to the remote pod via specific Route paths.

### Angular Router configuration

- host-app: lazy-loads remotes via `loadRemoteModule`
- Each remote: exports `REMOTE_ROUTES` from `entry.routes.ts`
- Routes within a remote are relative (no leading `/meetings/` prefix — the host-app route config provides that)

---

## 9. Testing

Jest only. `jest.preset.js` at repo root. Each app has its own `jest.config.ts` that extends the preset.

```bash
npm test              # all tests
npm run test:meetings # one app
npm run test:coverage # with coverage
```

---

## 10. Deployment Architecture

### Tekton CI/CD

One parameterized `pipeline.yaml` at the repo root. Tekton triggers are org-managed — a push to any `release/*` branch automatically fires a PipelineRun. On success, Harness deploys the new image (release branches only).

```
pipeline.yaml       ← ROOT. Shared by all apps. Never changes when adding a remote.
```

Pipeline stages:
1. `clone` — git clone the release branch at the pushed commit
2. `npm-install` — `npm ci`
3. `ng-build` — `npm run build:<app-name>`
4. `docker-build-push` — buildah, pushes image with git SHA tag → Harness deploys on success

### Build parameters per app

| Release branch | APP_NAME | CONTEXT_ROOT | BUILD_SCRIPT |
|---|---|---|---|
| `release/host-app` | `host-app` | `ROOT` | `build:host-app` |
| `release/meetings` | `meetings` | `meetings/remote` | `build:meetings` |
| `release/reporting` | `reporting` | `reporting/remote` | `build:reporting` |
| `release/admin` | `admin` | `admin/remote` | `build:admin` |

### Dockerfile (identical structure, one line differs)

```dockerfile
FROM enterprise-registry.internal/tomcat:10.1-jre21
ARG CONTEXT_ROOT=ROOT
COPY dist/<name>/ /usr/local/tomcat/webapps/${CONTEXT_ROOT}/
COPY src/web.xml  /usr/local/tomcat/webapps/${CONTEXT_ROOT}/WEB-INF/web.xml
RUN rm -rf /usr/local/tomcat/webapps/examples /usr/local/tomcat/webapps/docs \
           /usr/local/tomcat/webapps/host-manager /usr/local/tomcat/webapps/manager
EXPOSE 8080
```

### Helm (identical templates, only values.yaml differs)

The `route.yaml` template uses a conditional so the same template works for host-app (catch-all) and remotes (specific path):

```yaml
{{- if .Values.route.path }}
path: {{ .Values.route.path }}
{{- end }}
```

host-app `values.yaml` — no `route.path` → catch-all:
```yaml
appName:     host-app
contextRoot: ROOT
route:
  host: app.example.com
  tls:
    termination: edge
```

meetings `values.yaml` — `route.path` present:
```yaml
appName:     meetings
contextRoot: meetings/remote
route:
  host: app.example.com
  path: /meetings/remote
  tls:
    termination: edge
```

### Environment files

Two only: `environment.ts` (local) and `environment.prod.ts` (all deployed environments). Deploy-time differences come from backend API or Helm ConfigMaps — not from Angular builds.

---

## 11. Boundary Enforcement and Developer Workflow

### Import boundaries

ESLint `import/no-restricted-paths` prevents remotes from importing each other:

```json
"import/no-restricted-paths": ["error", {
  "zones": [
    {
      "target": "projects/meetings",
      "from": ["projects/host-app", "projects/reporting", "projects/admin"],
      "message": "Remotes must not import from other remotes."
    }
  ]
}]
```

`add-remote.js` keeps this up to date automatically.

### Adding a new remote

```bash
npm run add-remote -- surveys "Survey event type management"
# Creates: projects/surveys/, updates angular.json, package.json,
# federation manifests, host-app routes, .eslintrc.json boundaries

git add -A
git commit -m "feat: add surveys remote"
git push   # pushes to main

git checkout -b release/surveys
git push -u origin release/surveys
# Org Tekton auto-fires on push to release/surveys
```

### Local dev commands

```bash
npm run serve:host-app          # port 20000
npm run serve:meetings          # port 20001
npm run serve:all               # all apps with concurrently
npm run build:meetings          # production build
npm run test:meetings           # unit tests
npm run lint                    # all lint
```

---

## 12. Outstanding Decisions

| # | Topic | Status | Notes |
|---|---|---|---|
| 1 | Signal Forms | Open | Angular 20 has Signal Forms (experimental). Use classic Reactive Forms for Phase 1. Evaluate Phase 2. |
| 2 | E2E testing | Open | Playwright recommended for full MFE flows. Not blocking Phase 1. |
| 3 | NX workspace | **DECIDED: no NX** | Vanilla Angular CLI workspace. `add-remote.js` for scaffolding. |
| 4 | CI/CD tool | **DECIDED: Tekton + Harness** | Root `pipeline.yaml`. Org-managed triggers. Harness deploys. |
| 5 | Federation manifest URLs | **DECIDED: relative paths** | All remotes on same OpenShift Route hostname. |
| 6 | Zoneless | **DECIDED: later** | OnPush + Signals today. One-line migration when UI framework allows. |

---

## 13. Architecture Decision Log

### ADR-001 — No NX

Decision: Use vanilla Angular CLI workspace with `newProjectRoot: "projects"`. No NX.

Rationale: CI builds are per-app per release branch — NX's affected-graph build optimization does not apply. `add-remote.js` provides the scaffolding that NX would otherwise offer. Eliminates NX version upgrade risk and `nx.json` complexity.

Date: 2026-07

---

### ADR-002 — Native Federation (not Webpack Module Federation)

Decision: `@angular-architects/native-federation@20`. ESM-native. No Webpack.

Rationale: Angular 20 uses esbuild — Webpack Module Federation is incompatible. Native Federation is the official `@angular-architects` successor. Browser-native ES module loading via import maps.

Date: 2026-07

---

### ADR-003 — Build-time lib sharing via TypeScript path aliases

Decision: Shared libs in `libs/` compiled into each app at build time via `tsconfig.base.json` path aliases. No npm registry.

Rationale: No lib version drift possible (all apps always build against same commit's lib source). No registry setup. No `npm link`. `pathsToModuleNameMapper` in `jest.preset.js` handles Jest automatically.

Tradeoff: Each deployed app contains its own copy of lib code. Acceptable — libs are small and stateless.

Date: 2026-07

---

### ADR-004 — Service-based state, backend as source of truth

Decision: No NgRx. No shared frontend state store. Each remote manages its own component state via Signals and calls the backend directly.

Rationale: Remotes are independently deployable. Shared frontend state would couple release cycles. Backend is the source of truth.

Date: 2026-07

---

### ADR-005 — Same-origin, path-based routing

Decision: All apps share one hostname (`app.example.com`). Traffic split by URL path via OpenShift Routes.

Rationale: No CORS. SSO cookies work everywhere automatically. Federation manifests can use relative paths (no per-environment URL config).

Date: 2026-07

---

### ADR-006 — Tomcat Docker base image

Decision: Enterprise registry Tomcat 10.1 / JRE 21 base image. `webapps/ROOT/` for host-app, `webapps/<name>/remote/` for remotes.

Rationale: Enterprise org standard. Tomcat's `webapps/` directory structure maps directly to URL context paths — no additional web server config needed.

Date: 2026-07

---

### ADR-007 — OnPush + Signals today, zoneless when UI framework allows

Decision: Zone.js retained for now. Every component uses `ChangeDetectionStrategy.OnPush` and Signals. Migration to zoneless is one line per app when the enterprise UI framework supports it.

Rationale: Enterprise UI framework currently requires Zone.js. OnPush + Signals ensures zero code changes are needed for the zoneless migration.

Date: 2026-07

---

### ADR-008 — Lib propagation is developer-managed

Decision: The Tekton pipeline does not auto-merge `main` into release branches. Developers are responsible for ensuring their release branch contains the intended lib version before pushing.

Rationale: Auto-merge could introduce unintended breaking lib changes into a release. Developers should consciously control what lib version ships with each release.

Date: 2026-07

---

### ADR-009 — Tekton CI/CD: one root pipeline, org-managed triggers, Harness deploys

Decision: One parameterized `pipeline.yaml` at the repo root. Tekton triggers are org-managed — a push to any `release/*` branch automatically fires a PipelineRun. The pipeline clones, installs, builds, and pushes the Docker image. On success, Harness deploys to OpenShift (release branches only).

Rationale: Org-standard Tekton convention. Adding a new remote requires no changes to `pipeline.yaml` and no trigger config.

Date: 2026-07

---

### ADR-010 — Two environment files only (local and production)

Decision: `environment.ts` (local dev, `production: false`) and `environment.prod.ts` (all deployed environments, `production: true`). No staging/qa/dev environment files.

Rationale: One image per environment. Deploy-time differences come from backend API or Helm ConfigMaps, not from Angular builds. Eliminates per-environment Angular build matrix.

Date: 2026-07

---

### ADR-011 — Helm templates identical for all apps, only values.yaml differs

Decision: All apps share identical Helm templates (`deployment.yaml`, `service.yaml`, `route.yaml`, `Chart.yaml`). Only `values.yaml` differs per app. The `route.yaml` template uses `{{- if .Values.route.path }}` so host-app (no path = catch-all) and remotes (path present) use the same template.

Rationale: Reduces per-app maintenance. Template consistency ensures all apps deploy the same way.

Date: 2026-07
