# MFE Workspace Kit — Angular 20 · Nx 21 · Native Federation

Everything needed to stand up the micro frontend monorepo and run it as a team: execution plan, standards, templates, and agent automation.

## What's here

```
mfe-kit/
├── EXECUTION-PLAN.md            # Phased roadmap to first successful DEV deployment
├── docs/
│   ├── manifesto.md             # The pattern + standards (rules R1–R10)
│   ├── developer-guide.md       # Hands-on: federation wiring, local dev, CI, prompts, troubleshooting
│   └── decisions.md             # ADR-style log (same-origin routing, enterprise image, open items)
├── templates/                   # Source of truth for delivery artifacts — copy, never rewrite
│   ├── Dockerfile.template      # Enterprise base image, single-stage; only the COPY dist path is per-app
│   ├── tomcat/                  # OPTIONAL SPA fallback — only for path-based Angular routing
│   ├── federation.config.host.js / federation.config.remote.js
│   ├── federation.manifest.json # Local-dev manifest (deployed = ConfigMap with relative paths)
│   ├── main.ts.template
│   ├── environments/            # environment.ts (deployed) + environment.development.ts (local)
│   ├── proxy.conf.json.template # /api -> local or deployed backend
│   ├── package.json.template    # scripts (start:*, test, build, format), husky, lint-staged, dep split
│   ├── husky/                   # pre-commit (format+lint affected), pre-push (test affected)
│   ├── README-repo.md           # Repo README template with local-run instructions
│   ├── helm/                    # Normalized chart: templates/ identical per app; shared route host,
│   │                            #   per-app route.path; only Chart.yaml + values.yaml differ
│   └── pipeline.yaml            # Generic Tekton pipeline; release branches set context + context-root
└── agent/
    ├── agent-instructions.md    # Read-first file for any AI agent session
    ├── rules/                   # architecture-rules.md (boundaries/tags), workflow-rules.md (branching/CI)
    ├── skills/                  # setup-workspace, add-remote-app, add-shared-lib,
    │                            #   app-or-lib-decision, normalize-helm, setup-release-branch
    └── prompts/                 # Copy-paste starters matching each skill
```

## How to use it

1. **Read** `docs/manifesto.md` (10 min) — the four principles and rules everything else implements.
2. **Bootstrap** the repo: hand `agent/prompts/setup-workspace.prompt.md` (filled in) to your agent, or follow `EXECUTION-PLAN.md` Phases 1–2 manually.
3. **Ship to DEV** via Phases 3–6: Dockerfile → Helm → Tekton → release branches.
4. **Day-to-day**: developers use `docs/developer-guide.md`; anything repetitive goes through a skill in `agent/skills/`.

## Core design decisions (summary)

- **Apps are sovereign** — build/deploy/fail independently; never import each other; composed only at runtime via Native Federation.
- **Libs are source, versioned by commit** — built into each consuming app, never packaged. `nx affected` protects consumers on main.
- **Build once, deploy everywhere** — `federation.manifest.json` and `env-config.json` are ConfigMaps mounted over baked assets; images contain zero environment specifics.
- **Same origin by design** — one route host per environment, path-routed (`/` shell, `/<app>` remotes, `/api` backend): no CORS, one SSO session, relative manifest URLs.
- **Uniform delivery skeleton** — identical Dockerfile/helm-templates/pipeline across apps; per-app variance limited to `values.yaml`, `Chart.yaml`, the COPY dist line, and the pipeline `context`/`context-root` params on release branches.
- **Quality gates per app** — Jest + SonarQube gate before image build; CycloneDX SBOM (Syft) after.

Placeholders to replace before use: `__APP_NAME__`, `registry.example.com`, `apps.cluster.example.com`, `@org/`, Sonar host.
