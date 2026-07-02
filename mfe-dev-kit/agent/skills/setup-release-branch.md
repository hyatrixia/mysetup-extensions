---
name: setup-release-branch
description: Create or audit a release/<app> branch — the only place deployment config (pipeline context, helm values, Chart versions) may differ from main. Use when a new app needs its release branch, when preparing an app's first deployment, or when someone asks to "check release branch drift".
---

# Skill: setup-release-branch

## Inputs (BLOCKED if missing)
- `app_name` (must exist under apps/ on main)
- Environment values for DEV at minimum: image repository, route host, envConfig.apiBaseUrl; for the shell also the federationManifest remote URLs
- Jira ID; confirmation that pushing a branch is approved

## Create

1. From up-to-date main: `git checkout -b release/<app_name>`.
2. Edit ONLY these files:
   - `pipeline.yaml`: set `context` default to `<app_name>`, `context-root` default to `<app_name>` (or `ROOT` for the shell), `git-revision` default to `release/<app_name>`. Cross-check: helm `route.path` must be `/<context-root>` (or `/` for ROOT).
   - `apps/<app_name>/helm/values.yaml`: fill real DEV values (image repo, route host, envConfig; shell: federationManifest with real remote routes).
   - `apps/<app_name>/helm/Chart.yaml`: set initial `version`/`appVersion`.
3. Commit: `ci(<app_name>): initialize release branch [<JIRA-ID>]`. Push only after engineer confirms.
4. Tekton: verify/request a trigger binding push on `release/<app_name>` → PipelineRun with `context=<app_name>` (if trigger manifests live in this repo, add them; else output the request for the platform team).

## Audit (drift check)

```bash
git fetch origin
git diff origin/main...origin/release/<app_name> --stat
```
Allowed diff set: `pipeline.yaml` (context, context-root, git-revision defaults only), `apps/<app_name>/helm/values.yaml`, `apps/<app_name>/helm/Chart.yaml`. Also verify route.path ↔ context-root consistency. Anything else = drift:
- Feature code on the release branch → propose cherry-pick to main + rebase/merge cleanup plan. Do not force-push without approval.
- Other apps' files modified → flag as violation, propose revert.
Also verify staleness: how far behind main is the branch (`git rev-list --count`), and list unmerged main changes affecting `apps/<app_name>` or `libs/` (its blast radius via `nx graph`).

## Verification
- `helm lint` + `helm template` with the branch's values renders cleanly.
- Pipeline param default correct.
- Drift check clean (create) or fully reported (audit).

## Report
Branch state, files changed, drift findings, trigger status, next step: run the pipeline for DEV and execute the smoke checklist (EXECUTION-PLAN Phase 7).
