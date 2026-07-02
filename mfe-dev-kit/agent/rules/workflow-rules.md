# Workflow Rules (enforced)

## Branching
- `main` = trunk. Feature branches: `feat/<jira-id>-<slug>`, `fix/<jira-id>-<slug>`.
- `release/<app>` per app under `apps/`. Deployments run ONLY from release branches.
- Sustained diff allowed on a release branch vs main: `pipeline.yaml` (`context` + `context-root` defaults), `apps/<app>/helm/values.yaml`, `apps/<app>/helm/Chart.yaml`. Anything else on the diff = drift; fix via the setup-release-branch audit.
- Direction of flow: main -> release (merge). Never release -> main for deployment config; cherry-pick hotfixes back to main explicitly.

## Commits & PRs
- Commit: `<type>(<scope>): <summary> [<JIRA-ID>]`. Types: feat, fix, chore, refactor, test, docs, ci.
- PR title mirrors the primary commit. PR description: what/why, verification evidence (command output), affected apps (`nx affected` output for lib changes).
- A lib change PR must show green `nx affected -t test lint` covering every consuming app.

## CI/CD
- Pipeline is generic; per-app behavior comes ONLY from `context=<app_name>` and `context-root` (`ROOT` for the shell, app name for remotes — must match the app's helm `route.path`).
- Quality gates (lint, jest, Sonar quality gate) block image build. SBOM generation is mandatory post-build.
- Image tag = short git SHA. Moving env tags applied at deploy time by helm values, not by rebuilds.
- `helm upgrade --atomic` always; failed deploys must self-rollback.

## Versioning
- Libs: no versions — commit SHA is the version (image label `org.opencontainers.image.revision`).
- Apps: semver in `Chart.yaml` (`version` + `appVersion`), bumped on the release branch per release.
- Dependencies: single root package.json; upgrades are workspace-wide PRs on main using Nx migrations.
