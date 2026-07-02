---
name: normalize-helm
description: Convert a legacy app's helm chart into the workspace's normalized shape, where helm/templates/ is byte-identical to the shared templates and ALL app-specific content lives in values.yaml + Chart.yaml. Use whenever a developer provides legacy helm charts, migrates an app into the monorepo, says "onboard this chart", "normalize helm", or an app's helm/templates/ has drifted from templates/helm/templates/.
---

# Skill: normalize-helm

## Goal invariant
After this skill: `diff -r apps/<app>/helm/templates templates/helm/templates` → empty. The only app-specific files are `Chart.yaml` and `values.yaml`.

`templates/helm/` is the canon — if the org has mandated enterprise templates, run `skills/adopt-enterprise-templates.md` FIRST so this skill normalizes toward the enterprise-derived version, not the kit default. Check the `# canon-version:` header; if it's missing and enterprise templates exist, stop and run adoption first.

## Inputs (BLOCKED if missing)
- The legacy chart (files pasted, attached, or a path)
- Target `app_name` and role (`host`/`remote`)
- Jira ID

## Steps

### 1. Inventory the legacy chart
Build a table of every rendered Kubernetes object and every configurable knob:

| Legacy source | Kind / setting | Value |
|---|---|---|

Include: Deployment (image, replicas, resources, probes, env vars, volumes, securityContext), Service, Route/Ingress, ConfigMaps, Secrets references, HPA, PDB, NetworkPolicy, annotations (Prometheus, sidecars), anything in `_helpers.tpl`.

### 2. Map every knob to the normalized chart
Classification for each row — exactly one of:
- **M (maps)** → target key in normalized `values.yaml` (e.g. legacy `deployment.replicas` → `replicaCount`).
- **D (default)** → normalized templates already handle it identically; drop with note.
- **E (env-config)** → runtime app config → goes into `envConfig` (served as `/assets/env-config.json`). Frontend env vars baked at build time are a red flag: call them out — they violate build-once-deploy-everywhere and must move to env-config.
- **S (secret)** → does NOT belong in a frontend chart at all (static SPA needs no secrets). Flag for removal; if genuinely needed, escalate BLOCKED.
- **U (unmapped)** → no home in the normalized chart. NEVER silently drop or hack into templates. Collect in the Unmapped Report with a proposal per item:
  - genuinely needed by many apps → propose a versioned change to `templates/helm/` (workspace-wide PR, syncs to all apps), or
  - app-specific infra oddity → challenge whether it's needed post-migration (e.g. sticky sessions, servlet context paths, JVM opts for an old app server).

### 3. Produce the normalized chart
1. Copy `templates/helm/` → `apps/<app>/helm/` (templates verbatim).
2. Fill `Chart.yaml`: name = app, carry over `version`/`appVersion` if the legacy chart had meaningful ones, else start `0.1.0`.
3. Fill `values.yaml` from the M/E rows. Set `app.role`. For hosts, translate any legacy remote-URL config into `federationManifest`.
4. Keep the legacy chart in the PR under `apps/<app>/helm-legacy/` (delete in a follow-up once DEV is verified) so reviewers can diff intent.

### 4. Prove equivalence
```bash
helm lint apps/<app>/helm
helm template <app> apps/<app>/helm -f apps/<app>/helm/values.yaml > /tmp/new.yaml
helm template <app> <legacy-chart-path> -f <legacy-values> > /tmp/old.yaml
```
Diff the rendered objects kind-by-kind. Every difference must be explained by a row in the mapping table (D or intentional normalization). Unexplained diffs = not done.

## Verification
- Templates dir byte-identical to shared templates.
- `helm lint` clean; rendered diff fully accounted for.
- No secrets, no environment URLs outside values.yaml, no build-time env vars remaining.

## Report
1. Mapping table (all rows with M/D/E/S/U classification).
2. **Unmapped Report**: each U item + proposal + who decides.
3. Rendered-diff summary.
4. What the developer must still fill in per environment (route hosts, image repo, federationManifest URLs on the release branch).
