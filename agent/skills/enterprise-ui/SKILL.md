---
name: enterprise-ui
status: SCAFFOLD — run the ingestion runbook below to populate references/
description: >
  Mandatory for ALL work that renders UI. Use this skill whenever creating,
  editing, or reviewing components, templates, styles, forms, tables,
  dialogs, layouts, or any visual element — even a single button. The
  Enterprise UI framework is the ONLY permitted source of UI components;
  this skill is the authority on what exists and how to use it.
---

# Enterprise UI Framework Skill

## The rule (absolute, no exceptions without human sign-off)

Every UI element uses the Enterprise UI framework when a suitable component
exists. Forbidden without written human approval:
- Raw HTML controls where a framework equivalent exists (`<button>`,
  `<select>`, `<table>`, `<input>`, `<dialog>`, …)
- Any third-party UI library (PrimeNG is legacy-only; never in new code)
- Hand-rolled CSS reimplementing framework components or design tokens
- Hardcoded colors, spacing, typography — use framework tokens/utilities

**If no framework component fits:** STOP. Record the gap in plan.md
`Proposed scope changes` (or progress.md blocker), describe the need and
the closest framework component considered, and escalate. Do not build
a substitute "temporarily."

## How to use this skill

1. Before implementing any UI element, find it in
   `references/components-inventory.md`. Use the documented import path,
   inputs/outputs, and canonical usage snippet.
2. For composition patterns (forms, page layout, table + toolbar, dialogs),
   read `references/patterns.md`.
3. For colors/spacing/typography, read `references/theming.md`.
4. Anything listed in `references/forbidden.md` is an automatic BLOCKER
   in PR review.

## Review checklist (used by Dev Loop step 3 and PR Review pass b)

- [ ] Every rendered element maps to an inventory entry (or has an
      approved escalation reference)
- [ ] Imports come from the framework package paths listed in the
      inventory — no deep/undocumented imports
- [ ] No new third-party UI dependency in any package.json
- [ ] No hardcoded color/spacing/font values; tokens only
- [ ] Component inputs used as documented (no `any`-casting past the
      framework's types, no reaching into internals via ViewChild)
- [ ] Nothing from `references/forbidden.md` present in the diff

---

# INGESTION RUNBOOK (delete this section once references/ is populated)

Docs live behind the company network, but code examples live in repos the
agent can reach — so ingestion is split:

## Step A — Automated repo mining (run as an agent task)

Prompt the agent with:

> Task: Populate `agent/skills/enterprise-ui/references/components-inventory.md`.
> 1. In repos [LIST REPOS HERE], find all imports from
>    [FRAMEWORK NPM SCOPE, e.g. @acme/ui] and from its type definitions
>    in node_modules.
> 2. For each component/directive/service found, produce an entry:
>    name, import path, selector, inputs/outputs with types (from the
>    .d.ts files — they are ground truth), and ONE minimal usage snippet
>    taken from real repo usage (sanitize any business data).
> 3. Group entries: Forms & Inputs / Data Display / Layout / Navigation /
>    Feedback (toasts, dialogs, spinners) / Utilities.
> 4. Flag components that appear in .d.ts but never in repo usage as
>    `UNVERIFIED — confirm with docs`.
> 5. Also produce `references/patterns.md` draft: the 5–10 most repeated
>    composition patterns you observed (form layout, table page, dialog
>    flow), each as a trimmed real example.

## Step B — Manual docs excerpts (human, inside the network)

Paste into the skill from the internal docs/KB:
- Theming: token names, spacing scale, typography classes → `theming.md`
- Deprecation/do-not-use lists, a11y requirements → `forbidden.md`
- Any official "getting started"/setup steps the mining can't see
- Corrections to anything the mining marked `UNVERIFIED`

## Step C — Validation (agent task)

> Build one throwaway page using only inventory entries: a form with
> validation, a data table, and a confirmation dialog. Every friction
> point (wrong input name, missing import, undocumented requirement)
> is a bug in the inventory — fix the inventory, then delete the page.

## Maintenance

Re-run Step A after every framework version bump. PR Review findings of
type "inventory was wrong" are inventory bugs — fix the skill, not just
the PR.
