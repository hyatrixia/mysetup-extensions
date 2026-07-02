---
name: adopt-enterprise-templates
description: Take the enterprise's official pipeline yaml template and helm chart template and turn them into this workspace's canonical templates (templates/helm/ and templates/pipeline.yaml), preserving the workspace's values contract where possible. Use when the org provides mandated CI/CD or helm templates, when someone says "use our enterprise template", or BEFORE the first normalize-helm run so normalization targets the right canon. Run once per enterprise template version; re-run when the enterprise updates theirs.
---

# Skill: adopt-enterprise-templates

The enterprise template wins on **structure and mandated content** (security contexts, required labels/annotations, mandated tasks, naming conventions). The workspace wins on the **values contract** — the keys developers touch (`app.name`, `app.role`, `image.*`, `route.*`, `envConfig`, `federationManifest`) and the one-parameter pipeline (`context=<app_name>`). This skill reconciles the two.

## Inputs (BLOCKED if missing)
- Enterprise helm template (files pasted, attached, or path)
- Enterprise pipeline yaml template
- Statement of what is **mandatory vs. customizable** in them (if unknown, list your assumptions per item and get them confirmed — do not guess silently)
- Jira ID

## Part A — Helm

1. **Inventory** the enterprise chart: every template file, helper, required label/annotation, securityContext, and every values key it expects. Table it.
2. **Reconcile** against the current workspace chart (`templates/helm/`), row by row:
   - **Enterprise-mandated** → adopt verbatim into the new canonical templates.
   - **Workspace-required, missing in enterprise** → carry over, flagged: the MFE pattern needs (a) `envConfig` ConfigMap mounted as `/assets/env-config.json`, (b) host-only `federationManifest` ConfigMap mounted over `/assets/federation.manifest.json`, (c) checksum annotations so ConfigMap edits trigger rollouts, (d) readiness/liveness on the static index. If the enterprise template forbids additions, BLOCKED with exactly these four items and why each exists.
   - **Conflicts** (both define it differently, e.g. label schemes, helper names) → enterprise wins; update the workspace values contract mapping accordingly and record the rename.
3. **Preserve the values contract**: developers must still only touch `Chart.yaml` + `values.yaml`, with our key names. Where the enterprise template expects different key names, adapt the *templates* to read our keys — or if the enterprise values schema is mandated too, produce a documented key-mapping table and update `templates/helm/values.yaml` comments to match.
4. Write the result to `templates/helm/` (this replaces the previous canon). Bump a `# canon-version:` comment header in each file with date + enterprise template version.
5. **Ripple**: sync the new templates to every existing `apps/*/helm/templates/` in the same PR (manifesto R5 — byte-identical). Run `helm lint` + `helm template` per app with its current values; fix values fallout and list every changed key.

## Part B — Pipeline

1. Inventory the enterprise pipeline template: mandated tasks, task order, workspaces/secrets conventions, naming.
2. Map our stages onto it: install(cached) → lint → jest → sonar → `nx build $CONTEXT` → sbom → buildah with `apps/$CONTEXT/Dockerfile` → helm upgrade. Enterprise-mandated tasks slot in where required; our stages that already exist in the enterprise version (e.g. their own Sonar or SBOM task) **replace** ours — never duplicate scanning.
3. Preserve the single-parameter design: everything app-specific derives from `context`. If the enterprise template hardcodes per-app values elsewhere, flag it — that breaks the release-branch model (only `context` + helm values may vary) and needs an explicit decision.
4. Write result to `templates/pipeline.yaml` with the same `# canon-version:` header. Existing release branches: list them; each needs a follow-up PR applying the new pipeline with its `context` re-set (do not push to release branches in this skill).

## Downstream effect

`skills/normalize-helm.md` targets whatever is in `templates/helm/` — after this skill, all normalization automatically targets the enterprise-derived canon. No change needed there beyond re-running normalization for apps onboarded against the old canon (list them in the report).

## Verification
- `helm lint` + rendered `helm template` clean for the canonical chart and every synced app.
- Rendered output contains every enterprise-mandated label/annotation/securityContext (show grep evidence).
- Pipeline template passes `tkn`/kubectl dry-run validation if available; otherwise YAML-lint + manual task-order review.
- Values contract table complete: every old key → new key (or "unchanged").

## Report
1. Reconciliation table (adopted / carried-over / conflict-resolved, with reasons).
2. Values key-mapping table.
3. Apps synced + values fallout per app.
4. Release branches needing follow-up PRs.
5. Open BLOCKED items (mandatory-template conflicts needing a human decision with the platform/enterprise team).
