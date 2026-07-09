# From-Scratch Setup Guide — Angular 20 MFE Monorepo

> Follow these phases in order. Each phase builds on the previous.
> Run commands from the repo root unless told otherwise.

---

## Phase 1 — Initialize the Angular workspace

```bash
mkdir my-org && cd my-org
git init

# Create the Angular workspace (no initial app — we add apps manually)
ng new my-org \
  --no-create-application \
  --package-manager=npm \
  --style=scss \
  --strict

cd my-org
```

This creates `angular.json` with `"newProjectRoot": "projects"`.

---

## Phase 2 — Install workspace dependencies

```bash
npm install --save \
  @angular-architects/native-federation@20 \
  @angular/animations \
  @angular/common \
  @angular/compiler \
  @angular/core \
  @angular/forms \
  @angular/platform-browser \
  @angular/platform-browser-dynamic \
  @angular/router \
  rxjs \
  zone.js

npm install --save-dev \
  @angular-devkit/build-angular \
  @angular-eslint/builder \
  @angular-eslint/eslint-plugin \
  @angular-eslint/eslint-plugin-template \
  @angular-eslint/schematics \
  @angular-eslint/template-parser \
  @swc/core \
  @swc/jest \
  @types/jest \
  @types/node \
  concurrently \
  eslint \
  eslint-plugin-import \
  jest \
  jest-preset-angular \
  ts-jest \
  typescript
```

---

## Phase 3 — Create the host-app

```bash
ng generate application host-app \
  --routing \
  --style=scss \
  --standalone \
  --project-root=projects/host-app

ng add @angular-architects/native-federation \
  --project=host-app \
  --port=20000 \
  --type=dynamic-host
```

This creates `projects/host-app/federation.config.mjs` and updates `main.ts`.

---

## Phase 4 — Create the first remote (meetings)

```bash
ng generate application meetings \
  --routing \
  --style=scss \
  --standalone \
  --project-root=projects/meetings

ng add @angular-architects/native-federation \
  --project=meetings \
  --port=20001 \
  --type=remote
```

Repeat for `reporting` (port 20002) and `admin` (port 20003).

---

## Phase 5 — Configure tsconfig.base.json

Create/update `tsconfig.base.json` at the repo root:

```json
{
  "compilerOptions": {
    "moduleResolution": "bundler",
    "target": "ES2022",
    "module": "ES2022",
    "lib": ["ES2022", "dom"],
    "strict": true,
    "strictTemplates": true,
    "noImplicitOverride": true,
    "noPropertyAccessFromIndexSignature": true,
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

Each app's `tsconfig.app.json` should extend this:
```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "outDir": "../../out-tsc/app",
    "types": []
  }
}
```

---

## Phase 6 — Configure angular.json

Update `angular.json` for each app. Key settings:

**host-app** (no baseHref, no servePath):
```json
"host-app": {
  "architect": {
    "build": {
      "options": {
        "outputPath": "dist/host-app",
        "baseHref": "/",
        "assets": [
          { "glob": "**/*", "input": "projects/host-app/public", "output": "/" }
        ],
        "polyfills": ["zone.js"]
      },
      "configurations": {
        "production": {
          "outputHashing": "all",
          "budgets": [
            { "type": "initial", "maximumWarning": "1MB", "maximumError": "2MB" },
            { "type": "anyComponentStyle", "maximumWarning": "4kB", "maximumError": "8kB" }
          ],
          "fileReplacements": [{
            "replace": "projects/host-app/src/environments/environment.ts",
            "with":    "projects/host-app/src/environments/environment.prod.ts"
          }]
        },
        "local": {
          "optimization": false,
          "sourceMap": true,
          "fileReplacements": []
        }
      },
      "defaultConfiguration": "production"
    },
    "serve": {
      "options": {
        "port": 20000,
        "proxyConfig": "projects/host-app/proxy.conf.json"
      },
      "configurations": {
        "production": { "buildTarget": "host-app:build:production" },
        "local":      { "buildTarget": "host-app:build:local" }
      },
      "defaultConfiguration": "local"
    }
  }
}
```

**Remote (meetings)** — note `baseHref` and `servePath`:
```json
"meetings": {
  "architect": {
    "build": {
      "options": {
        "outputPath": "dist/meetings",
        "baseHref": "/meetings/remote/",
        "assets": [
          { "glob": "**/*", "input": "projects/meetings/public", "output": "/" }
        ],
        "polyfills": ["zone.js"]
      },
      "configurations": {
        "production": {
          "outputHashing": "all",
          "fileReplacements": [{
            "replace": "projects/meetings/src/environments/environment.ts",
            "with":    "projects/meetings/src/environments/environment.prod.ts"
          }]
        },
        "local": { "optimization": false, "sourceMap": true, "fileReplacements": [] }
      },
      "defaultConfiguration": "production"
    },
    "serve": {
      "options": {
        "port": 20001,
        "servePath": "/meetings/remote/",
        "proxyConfig": "projects/meetings/proxy.conf.json"
      },
      "configurations": {
        "production": { "buildTarget": "meetings:build:production" },
        "local":      { "buildTarget": "meetings:build:local" }
      },
      "defaultConfiguration": "local"
    }
  }
}
```

---

## Phase 7 — Set up shared libraries

Create the lib structure:

```bash
mkdir -p libs/auth/src/lib
mkdir -p libs/entitlements/src/lib
mkdir -p libs/api/src/lib
mkdir -p libs/shared-models/src/lib
mkdir -p libs/shared-utils/src/lib
mkdir -p libs/ui/src/lib
mkdir -p libs/deliverables/src/lib
mkdir -p libs/event-bus/src/lib

# Create index.ts barrel for each lib
touch libs/auth/src/index.ts
touch libs/entitlements/src/index.ts
touch libs/api/src/index.ts
touch libs/shared-models/src/index.ts
touch libs/shared-utils/src/index.ts
touch libs/ui/src/index.ts
touch libs/deliverables/src/index.ts
touch libs/event-bus/src/index.ts
```

See `shared-libs-guide.md` for the ApiService, EntitlementsService, and shared model implementations.

---

## Phase 8 — Configure Jest

Create `jest.preset.js` at the repo root:

```javascript
// jest.preset.js
const { pathsToModuleNameMapper } = require('ts-jest');
const { compilerOptions } = require('./tsconfig.base.json');

module.exports = {
  testEnvironment: 'jsdom',
  transform: {
    '^.+\\.(ts|mjs|js|html)$': [
      'jest-preset-angular',
      {
        tsconfig: '<rootDir>/tsconfig.spec.json',
        stringifyContentPathRegex: /\.(html|svg)$/,
      },
    ],
  },
  moduleNameMapper: pathsToModuleNameMapper(compilerOptions.paths, { prefix: '<rootDir>/../../' }),
  moduleFileExtensions: ['ts', 'html', 'js', 'json', 'mjs'],
  transformIgnorePatterns: ['node_modules/(?!.*\\.mjs$)'],
  coverageReporters: ['html', 'lcov', 'text-summary'],
};
```

Per-app `jest.config.ts` (e.g. `projects/meetings/jest.config.ts`):

```typescript
import type { Config } from 'jest';

const config: Config = {
  displayName: 'meetings',
  preset:      '../../jest.preset.js',
  setupFilesAfterEach: ['<rootDir>/src/test-setup.ts'],
  coverageDirectory: '../../coverage/meetings',
};

export default config;
```

`projects/meetings/src/test-setup.ts`:
```typescript
import 'jest-preset-angular/setup-jest';
```

Root `jest.config.ts`:
```typescript
import type { Config } from 'jest';

const config: Config = {
  projects: [
    '<rootDir>/projects/host-app/jest.config.ts',
    '<rootDir>/projects/meetings/jest.config.ts',
    '<rootDir>/projects/reporting/jest.config.ts',
    '<rootDir>/projects/admin/jest.config.ts',
  ],
};

export default config;
```

---

## Phase 9 — Configure Helm charts

Each app's Helm chart uses **identical templates**. Only `values.yaml` differs.

Create `projects/host-app/helm/`:

```
helm/
├── Chart.yaml
├── values.yaml
└── templates/
    ├── deployment.yaml
    ├── service.yaml
    └── route.yaml
```

**Chart.yaml** (identical for all apps):
```yaml
apiVersion: v2
name: mfe-app
description: Angular MFE application
type: application
version: 0.1.0
```

**deployment.yaml** (identical for all apps):
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Values.appName }}
  labels:
    app: {{ .Values.appName }}
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app: {{ .Values.appName }}
  template:
    metadata:
      labels:
        app: {{ .Values.appName }}
    spec:
      containers:
        - name: {{ .Values.appName }}
          image: "{{ .Values.image.repository }}/{{ .Values.appName }}:{{ .Values.image.tag }}"
          ports:
            - containerPort: {{ .Values.service.port }}
          resources:
            {{- toYaml .Values.resources | nindent 12 }}
```

**service.yaml** (identical for all apps):
```yaml
apiVersion: v1
kind: Service
metadata:
  name: {{ .Values.appName }}-svc
spec:
  selector:
    app: {{ .Values.appName }}
  ports:
    - port: {{ .Values.service.port }}
      targetPort: {{ .Values.service.port }}
```

**route.yaml** (identical for all apps — conditional path):
```yaml
apiVersion: route.openshift.io/v1
kind: Route
metadata:
  name: {{ .Values.appName }}
spec:
  host: {{ .Values.route.host }}
  {{- if .Values.route.path }}
  path: {{ .Values.route.path }}
  {{- end }}
  to:
    kind: Service
    name: {{ .Values.appName }}-svc
    weight: 100
  port:
    targetPort: {{ .Values.service.port }}
  tls:
    termination: {{ .Values.route.tls.termination }}
    insecureEdgeTerminationPolicy: Redirect
```

**host-app values.yaml** (no `route.path` = catch-all Route):
```yaml
appName:     host-app
contextRoot: ROOT

image:
  repository: enterprise-registry.internal/myorg
  tag: "latest"

replicaCount: 1
service:
  port: 8080
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "500m"

route:
  host: app.example.com
  # route.path intentionally absent — host-app is the catch-all
  tls:
    termination: edge
```

**meetings values.yaml** (`route.path` present):
```yaml
appName:     meetings
contextRoot: meetings/remote

image:
  repository: enterprise-registry.internal/myorg
  tag: "latest"

replicaCount: 1
service:
  port: 8080
resources:
  requests:
    memory: "256Mi"
    cpu: "100m"
  limits:
    memory: "512Mi"
    cpu: "500m"

route:
  host: app.example.com
  path: /meetings/remote
  tls:
    termination: edge
```

---

## Phase 10 — Set up the Tekton CI/CD pipeline

This workspace uses a **single parameterized Tekton Pipeline** at the repo root. Tekton triggers are **org-managed** — a git push to any `release/*` branch automatically fires a PipelineRun. On success, **Harness deploys** the new image (release branches only).

**Lib note:** The pipeline does not auto-merge main into your release branch. Ensure your release branch has the lib version you intend to ship before pushing.

### 10a. Create the root pipeline.yaml

```yaml
apiVersion: tekton.dev/v1
kind: Pipeline
metadata:
  name: mfe-build-deploy
  namespace: your-namespace
spec:
  params:
    - name: APP_NAME
      type: string
    - name: CONTEXT_ROOT
      type: string
    - name: BUILD_SCRIPT
      type: string
    - name: GIT_REPO
      type: string
    - name: GIT_REVISION
      type: string
    - name: IMAGE_TAG
      type: string
      default: "$(params.GIT_REVISION)"

  workspaces:
    - name: source

  tasks:

    - name: clone
      taskRef:
        name: git-clone
        kind: ClusterTask
      params:
        - name: url
          value: $(params.GIT_REPO)
        - name: revision
          value: $(params.GIT_REVISION)
      workspaces:
        - name: output
          workspace: source

    - name: npm-install
      runAfter: [clone]
      taskSpec:
        workspaces:
          - name: source
        steps:
          - name: install
            image: node:22-alpine
            workingDir: $(workspaces.source.path)
            script: npm ci --prefer-offline
      workspaces:
        - name: source
          workspace: source

    - name: ng-build
      runAfter: [npm-install]
      taskSpec:
        params:
          - name: BUILD_SCRIPT
        workspaces:
          - name: source
        steps:
          - name: build
            image: node:22-alpine
            workingDir: $(workspaces.source.path)
            script: npm run $(params.BUILD_SCRIPT)
      params:
        - name: BUILD_SCRIPT
          value: $(params.BUILD_SCRIPT)
      workspaces:
        - name: source
          workspace: source

    # After this succeeds, Harness detects the new image tag and deploys.
    - name: docker-build-push
      runAfter: [ng-build]
      taskRef:
        name: buildah
        kind: ClusterTask
      params:
        - name: IMAGE
          value: "enterprise-registry.internal/myorg/$(params.APP_NAME):$(params.IMAGE_TAG)"
        - name: DOCKERFILE
          value: "projects/$(params.APP_NAME)/Dockerfile"
        - name: CONTEXT
          value: "."
        - name: BUILD_EXTRA_ARGS
          value: "--build-arg CONTEXT_ROOT=$(params.CONTEXT_ROOT)"
      workspaces:
        - name: source
          workspace: source
```

### 10b. Apply to OpenShift

```bash
# Apply the pipeline definition (once, or when pipeline.yaml changes)
oc apply -f pipeline.yaml
```

Org Tekton triggers fire automatically when you push to `release/*`. Harness handles deployment.

### Verify Phase 10

```bash
oc get pipeline mfe-build-deploy
```

---

## Phase 11 — Release branches and first deployment

```bash
# Create release branch for host-app
git checkout -b release/host-app
git push -u origin release/host-app
git checkout main

# Create release branches for remotes
git checkout -b release/meetings
git push -u origin release/meetings
git checkout main

# Repeat for reporting, admin
```

Pushing to `release/host-app` automatically fires the Tekton pipeline → builds image → Harness deploys.

---

## Phase 12 — Adding future remote apps

```bash
# 1. Scaffold the new remote
npm run add-remote -- surveys "Survey event type management"

# 2. Verify output
cat projects/host-app/src/app/app.routes.ts
cat projects/host-app/public/federation.manifest.json
cat projects/host-app/public/federation.manifest.local.json

# 3. Commit
git add -A
git commit -m "feat: add surveys remote"
git push

# 4. Create release branch (org Tekton auto-fires on push)
git checkout -b release/surveys
git push -u origin release/surveys
git checkout main
```

---

## Phase 13 — ESLint boundary rules

Configure `.eslintrc.json` at the repo root. The `add-remote.js` script maintains this automatically when adding new remotes.

```json
{
  "root": true,
  "overrides": [
    {
      "files": ["*.ts"],
      "plugins": ["import"],
      "rules": {
        "import/no-restricted-paths": ["error", {
          "zones": [
            {
              "target": "projects/meetings",
              "from": ["projects/host-app", "projects/reporting", "projects/admin"],
              "message": "Remotes must not import from other remotes. Use @myorg/event-bus or URL params."
            },
            {
              "target": "projects/reporting",
              "from": ["projects/host-app", "projects/meetings", "projects/admin"],
              "message": "Remotes must not import from other remotes."
            },
            {
              "target": "projects/admin",
              "from": ["projects/host-app", "projects/meetings", "projects/reporting"],
              "message": "Remotes must not import from other remotes."
            },
            {
              "target": "projects/host-app",
              "from": ["projects/meetings", "projects/reporting", "projects/admin"],
              "message": "host-app must not import from remotes directly."
            }
          ]
        }]
      }
    }
  ]
}
```

---

## Phase 14 — package.json scripts

```json
{
  "scripts": {
    "serve:host-app":  "ng serve host-app --configuration=local",
    "serve:meetings":  "ng serve meetings  --configuration=local",
    "serve:reporting": "ng serve reporting --configuration=local",
    "serve:admin":     "ng serve admin     --configuration=local",
    "serve:all": "concurrently -n host-app,meetings,reporting,admin \"npm run serve:host-app\" \"npm run serve:meetings\" \"npm run serve:reporting\" \"npm run serve:admin\"",
    "build:host-app":  "ng build host-app  --configuration=production",
    "build:meetings":  "ng build meetings  --configuration=production",
    "build:reporting": "ng build reporting --configuration=production",
    "build:admin":     "ng build admin     --configuration=production",
    "test":            "jest",
    "test:host-app":   "jest --projects projects/host-app/jest.config.ts",
    "test:meetings":   "jest --projects projects/meetings/jest.config.ts",
    "test:coverage":   "jest --coverage",
    "lint":            "ng lint",
    "lint:fix":        "ng lint --fix",
    "add-remote":      "node scripts/add-remote.js"
  }
}
```

---

## Checklist: workspace is ready when...

- [ ] `ng version` shows Angular 20.x
- [ ] `npm run serve:host-app` starts on port 20000
- [ ] `npm run serve:meetings` starts on port 20001
- [ ] `curl http://localhost:20001/meetings/remote/remoteEntry.json` returns JSON
- [ ] Navigating to `http://localhost:20000/meetings` loads the meetings remote inside the host-app
- [ ] `npm test` passes
- [ ] `npm run lint` passes with zero errors
- [ ] `npm run build:meetings` produces `dist/meetings/` with `remoteEntry.json`
- [ ] `grep 'base href' dist/meetings/index.html` shows `/meetings/remote/`
- [ ] `oc get pipeline mfe-build-deploy` returns the pipeline in OpenShift
