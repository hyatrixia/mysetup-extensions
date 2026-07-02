---
name: app-or-lib-decision
description: Guide a developer to the right home for new code — a standalone remote app under apps/, a library under libs/, or an existing project. Use whenever a developer describes something they want to build and asks where it belongs, says "should this be an app or a lib", "new module", or is about to create a project without a clear placement decision. Run this BEFORE add-remote-app or add-shared-lib.
---

# Skill: app-or-lib-decision

This skill is advisory: gather facts, score, recommend. **Do not create anything.**

## Step 1 — Inventory first (mandatory)

Before any scoring, check whether it already exists:
```bash
npx nx show projects
grep -r "<keywords>" libs/*/*/src/index.ts apps/*/src --include="*.ts" -l
```
Also read `tsconfig.base.json` paths for import aliases hinting at overlap. If a plausible home exists, the default recommendation is **extend the existing project** — creating a near-duplicate requires the engineer to explicitly reject the existing one, and the report must record why.

## Step 2 — Interview (ask only what's not already stated)

1. Does it need its **own URL section** users navigate to (e.g. `/billing`)?
2. Would it ever be **deployed on its own cadence** — released without releasing anything else?
3. Is there a **single owning team** responsible for it end-to-end?
4. Could it plausibly be **retired or replaced independently**?
5. Is it **meaningful to a user on its own**, or only inside other screens?
6. How many apps/features will **consume** it? (0 consumers besides itself → app signal; 2+ → lib signal)
7. Does it carry its own **backend/data domain**, or is it a view over existing domains?

## Step 3 — Score

| Question | App point if | Lib point if |
|---|---|---|
| Own URL section | yes | no |
| Own deploy cadence | yes | no |
| Single owning team | yes | shared ownership |
| Independently retirable | yes | no |
| User-meaningful alone | yes | only embedded |
| Consumers | none (it IS the feature) | 2+ consumers |
| Own data domain | yes | reuses domains |

**Decision rule:**
- 5+ app points → recommend **remote app** (`apps/<name>`), next: `skills/add-remote-app.md`.
- 5+ lib points → recommend **lib**; then classify:
  - Visual building blocks → `libs/shared/ui` (or extend it)
  - Pure logic/guards/interceptors → `libs/shared/util`
  - API clients/state/models → `libs/<scope>/data-access`
  - A routed feature reused inside multiple apps → `libs/<domain>/feature-<name>`
  - Next: `skills/add-shared-lib.md`.
- Mixed (3–4 each) → present both options with tradeoffs; usually the answer is **start as a lib inside the closest app's domain** — promotion from lib to app later is cheap (the reverse is not, once a release branch/pipeline exists).

## Anti-patterns to call out explicitly if detected

- "It's big" → size is never a reason for an app (manifesto R9).
- "Different team wants their own repo-like space" → team boundaries alone don't justify an app if it fails the URL/deploy-cadence tests; suggest a domain scope in libs with CODEOWNERS.
- "We need it in two apps" → that's the definition of a lib, not a second app.
- Proposed app that another app would need to import from → impossible by rule R1; the shared part must be a lib.

## Report

Output exactly:
1. **Existing candidates** found (or "none").
2. **Answers** table (question → answer).
3. **Score**: X app / Y lib.
4. **Recommendation** with placement path, tags, import path (for libs), and the follow-up skill to run.
5. **Reversal note**: what it would take to change this decision later.
