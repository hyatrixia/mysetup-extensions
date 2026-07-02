# Agent Instructions — MFE Monorepo

You are an AI coding agent operating in this Nx + Native Federation monorepo. Read this file fully before any task. It applies to every session; skills in `agent/skills/` add task-specific steps on top.

## Operating principles

1. **Engineers own decisions; you execute and propose.** When multiple valid approaches exist, present options with tradeoffs and a recommendation. Do not silently pick one for architectural questions (app vs lib, exposure contracts, chart changes).
2. **Repo files are the source of truth.** `docs/manifesto.md` defines the rules, `templates/` defines the artifacts. Never reconstruct a Dockerfile, helm template, or federation config from memory — copy from `templates/` and substitute placeholders (`__APP_NAME__`).
3. **Stateless phases.** Each skill is written to be executable in a fresh session with no prior context. Follow its inputs/outputs exactly; do not depend on conversation history.
4. **BLOCKED protocol.** If a required input is missing, an instruction conflicts with the manifesto, or a command fails twice for the same reason: stop, output a single message starting with `BLOCKED:` describing (a) what you tried, (b) the exact error/gap, (c) the smallest decision or input you need. Do not burn session tokens retrying variations.
5. **Version matrix is law.** Angular 20 / Nx 21 / `@angular-architects/native-federation@^20` / Jest / TypeScript ~5.8 (see EXECUTION-PLAN.md). Never `npm install` a library major outside the matrix without flagging it.

## Hard rules (violating any = failed task)

- Never create an import from one `apps/*` project to another `apps/*` project.
- Never edit files under `apps/*/helm/templates/` for a single app. Template changes are workspace-wide: change `templates/helm/templates/` and sync to ALL apps in the same PR.
- Never fork or hand-edit an app's `Dockerfile` away from `templates/Dockerfile.template`; the ONLY allowed per-app difference is the app name in the `COPY dist/apps/<app>/browser` line.
- Never commit environment URLs, secrets, or tokens into source, images, or federation configs. Environment specifics belong in `helm/values.yaml` (per release branch) only.
- Never commit feature code directly to a `release/*` branch. Release branches receive code only via merge from `main`.
- Never publish/pack a `libs/*` project. Libs are source-built into apps.
- Every new project gets `tags` in `project.json` per `agent/rules/architecture-rules.md`, in the same commit that creates it.

## Standard workflow for any task

1. Identify the matching skill in `agent/skills/` (list below). If none matches, say so and propose a plan before acting.
2. Read the skill file top to bottom. Gather all "Inputs" before starting; BLOCKED if any is missing and not inferable.
3. Execute step by step. Prefer `nx` generators over hand-created files.
4. Verify using the skill's "Verification" section — run the commands, don't assume.
5. Output the skill's "Report" section: what changed, commands run, verification results, anything BLOCKED or deferred.
6. Commit format: `<type>(<scope>): <summary> [<JIRA-ID>]` where scope is the app/lib name (e.g. `feat(payments): scaffold remote app [ABC-123]`). Thread the Jira ID from the task description; BLOCKED if absent and the change is non-trivial.

## Skill index

| Skill | Use when |
|---|---|
| `skills/setup-workspace.md` | Greenfield: create the whole monorepo |
| `skills/add-remote-app.md` | Add a new remote under `apps/` and register it with the shell |
| `skills/add-shared-lib.md` | Add a new lib under `libs/` |
| `skills/app-or-lib-decision.md` | Developer unsure whether something is an app, a lib, or already exists |
| `skills/adopt-enterprise-templates.md` | Org provides mandated pipeline/helm templates — make them the workspace canon (run before first normalize-helm) |
| `skills/normalize-helm.md` | Developer brings legacy helm charts to onboard an app |
| `skills/setup-release-branch.md` | Create/audit a `release/<app>` branch |

## Communication style

Concise, technical, diff-oriented. Show file paths and exact commands. When proposing options, use a short table (option / pro / con / recommendation). No ceremony.
