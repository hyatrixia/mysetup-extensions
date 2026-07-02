# Micro Frontend Monorepo Manifesto

*The standards behind our Angular 20 + Nx + Native Federation workspace. If a decision isn't covered here, propose an amendment — don't invent a local exception.*

---

## 1. Why this exists

Our legacy frontend was one massive codebase in one Docker image. A build took ~an hour, and a failure at minute 55 wasted the entire run. This architecture exists to make **the unit of build, deploy, and failure a single app**, not the whole product.

Everything below serves four principles:

1. **Apps are sovereign.** Every `apps/*` project builds, tests, ships, and fails independently.
2. **Libs are shared source, not packages.** Code reuse happens through the monorepo graph, not an internal registry.
3. **Build once, deploy everywhere.** Environment differences live in Helm values and runtime manifests — never in the image.
4. **Uniformity is a feature.** Every app's Dockerfile, Helm templates, and pipeline are structurally identical. Deviation requires a manifesto amendment, not a local hack.

## 2. Workspace anatomy

```
<root>/
├── apps/
│   ├── shell/            # THE host. Entry point, top-level routing, loads remotes.
│   │   ├── src/
│   │   ├── federation.config.js
│   │   ├── Dockerfile
│   │   ├── helm/         # Chart.yaml + values.yaml differ; templates/ identical
│   │   └── project.json
│   └── <remote>/         # Remote apps. Same shape as shell, --type remote.
├── libs/
│   ├── shared/
│   │   ├── ui/           # dumb/presentational components
│   │   ├── util/         # pure functions, guards, interceptors, pipes
│   │   └── data-access/  # API clients, state, models
│   └── <domain>/...      # domain-scoped libs when a domain grows
├── agent/                # agent instructions, skills, prompts, rules
├── docs/
├── pipeline.yaml         # Tekton pipeline; release branches set context=<app>
├── nx.json / package.json / tsconfig.base.json / jest.preset.js
```

## 3. The rules

### R1 — App sovereignty
- An app **never imports from another app**. Not a component, not a type, not a constant. Enforced by `@nx/enforce-module-boundaries`; a violation is a build failure, not a code-review nitpick.
- If two apps need the same thing, it moves to `libs/`.
- Runtime composition between apps happens **only** through Native Federation (`loadRemoteModule` in the host) — never through imports.

### R2 — One host, N remotes
- Exactly one app is the **host** (`apps/shell`). It owns top-level routing, the layout chrome, authentication bootstrap, and the federation manifest.
- Every other app is a **remote**: it exposes routes/components via `federation.config.js` and must also run standalone (its own `main.ts` bootstraps it for local dev and isolated testing).
- Remotes never know about each other or about the host's internals.

### R3 — Libs are source, versioned by commit
- Libs are **never packaged, published, or version-numbered**. They are compiled into each consuming app at that app's build time.
- The "version" of a lib inside a deployed app = the git SHA the app was built from. Trace it via the image label `org.opencontainers.image.revision`.
- Consequence you must accept: two deployed apps may run different vintages of the same lib until each rebuilds. This is by design. If a lib change is breaking, `nx affected` on the main PR runs every impacted app's tests — you fix consumers *in the same PR*.
- Lib taxonomy (pick one `type` tag): `ui`, `util`, `data-access`, `feature`. Dependency direction: `feature → data-access → util`, `feature → ui → util`. Never upward.

### R4 — Shared dependencies are singletons
- All apps share one root `package.json`. There are no per-app dependency versions. This is the version contract that makes `shareAll({ singleton: true, strictVersion: true })` safe.
- Adding a dependency means adding it for everyone — justify it in the PR. Prefer `libs/shared/util` wrappers over sprinkling third-party imports.

### R5 — Identical delivery skeleton
- `apps/*/Dockerfile` follows the enterprise base-image template and differs from it in exactly **one line**: the hardcoded app name in the `COPY dist/apps/<app>/browser` instruction. The context root arrives as the `context_root` build arg from the pipeline. If you think your app needs anything else special in its Dockerfile, you're wrong or the template needs a versioned change for everyone.
- `apps/*/helm/templates/**` is byte-identical across apps. Only `Chart.yaml` (name/version) and `values.yaml` vary. The `normalize-helm` agent skill converts legacy charts into this shape.
- Root `pipeline.yaml` is generic. A release branch's copy sets `context: <app_name>` and nothing else.

### R6 — Branching & release
- `main` is trunk. All feature work lands on `main` via PR (`feat/…`, `fix/…` branches).
- Each app owns `release/<app>`. Deployments only happen from release branches.
- Allowed sustained diff on a release branch vs. main: `pipeline.yaml` context, `apps/<app>/helm/values.yaml`, `apps/<app>/helm/Chart.yaml`. **Nothing else.** Promote code main → release by merge; never commit feature code directly to a release branch.
- Chart `version`/`appVersion` bumps happen on the release branch as part of a release, following semver at the app level.

### R7 — Build once, deploy everywhere
- Images contain no environment-specific values. Remote URLs live in `federation.manifest.json`, which the host chart mounts from a ConfigMap over the baked asset. API base URLs and feature flags follow the same pattern (`assets/env-config.json` + ConfigMap).
- Changing a remote's URL in an environment = edit values → `helm upgrade`. No rebuild, ever.

### R8 — Quality gates are per-app
- Jest is the only unit test runner. Coverage gate: 80% on changed lines (Sonar quality gate), enforced in the pipeline.
- Every pipeline run scans with SonarQube (per-app Sonar project) and emits a CycloneDX SBOM (Syft) as an artifact for Black Duck / audit.
- A red gate blocks image build. There is no manual override in DEV pipelines; overrides above DEV require a documented approval.

### R9 — Decide app vs. lib deliberately
Before creating anything, run the decision flow (agent skill `app-or-lib-decision`). Summary heuristic:

| Signal | Points to |
|---|---|
| Needs its own URL/route section, deployed on its own cadence, owned by one team | **App (remote)** |
| Reused visual or logic building block, meaningless to deploy alone | **Lib** |
| Domain logic used by 2+ apps | **Lib** (`libs/<domain>/data-access`) |
| "It's big" | Not a reason for an app. Size ≠ sovereignty. |
| Already exists (check `nx graph` / `nx show projects`) | **Extend, don't duplicate** |

### R10 — The agent works here too
- `agent/` is source of truth for automated workflows. Agents (Devin/Claude/etc.) follow `agent/agent-instructions.md`; engineers own decisions, agents execute and propose with tradeoffs.
- New recurring workflow → new skill file under `agent/skills/`, PR-reviewed like code.

## 4. Naming standards

- App names: short, kebab-case, business-meaningful (`shell`, `orders`, `billing`). No `-app` suffix, no team names.
- Lib import paths: `@<org>/shared-ui`, `@<org>/orders-data-access` (mapped in `tsconfig.base.json`).
- Federation exposure keys: `./Routes` for the routes entry; additional exposures documented in the app's README.
- Docker image: `<registry>/<org>/<app>:<git-sha>` plus a moving `:<env>` tag applied at deploy.
- Routes (OpenShift): **one shared host per environment** (e.g. `myapp-<env>.apps.<cluster-domain>`), path-based per app. Shell owns `/`; each remote owns `/<app>` (single segment — matches its Tomcat `context_root`); backend owns `/api`. Reserved namespaces: Angular client-side routes must never collide with `/<app>` names or `/api`.

## 5. Amendments

This document is versioned in-repo. Change it via PR labeled `manifesto`, requiring approval from two senior engineers. Skills and templates must be updated in the same PR that amends the rule they implement.
