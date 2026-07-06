---
name: planning
description: >
  Use whenever producing or reviewing a plan.md, doing system design, data
  structuring, or preparing any work that the Dev Loop will execute. The
  process lives in workflows/sdlc/03-planning.md; THIS skill is the craft —
  how to write a plan an autonomous agent can execute without you.
---

# Planning

## Who the plan is for

The reader is a capable engineer (or agent) with ZERO conversation context,
mid-way through next sprint, possibly an agent session with no memory of why.
Every sentence that relies on "as we discussed" is a defect.

## The core test

A plan is done when someone could implement it **without asking you
anything** — and could tell, item by item, whether they did it right.

## Craft rules

### Design top-down, specify bottom-up
Think architecture-first (component tree, data flow, state ownership),
but WRITE the plan bottom-up: types fully spelled out, then services,
then components. Agents execute in that order; plans should read in it.

### Types are the design
If the TypeScript types are right, half the implementation is forced.
Write every interface, union, and mapping signature verbatim in the plan.
"Define appropriate interfaces" is the single most common plan defect —
it delegates the design decision to the loop, which is exactly backwards.
Use the team patterns: string literal unions + `Exclude<>` for variant
subsetting; DTOs separated from view models with named pure mappers.

### Name every state
Loading, empty, error(s), success, disabled, permission-denied. Unnamed
states become blank screens and untested branches. Each named state must
appear in three places: the contracts section, a template branch, and a
test scenario.

### Checklist items must be falsifiable
Bad: "Implement the form." Good: "MeetingForm renders name/date/participant
fields via [inventory components]; invalid submit blocked; done when
scenarios S1–S3 pass." One item ≈ one loop iteration ≈ one commit.

### Decide, or escalate — never defer silently
Every open question gets an owner and a list of checklist items it blocks.
An unowned open question inside an approved plan is a landmine.

### Right-size the plan
Plan detail scales with blast radius, not with effort. A config-only
subtask gets a paragraph. Anything touching shared types, federation
config, or public contracts gets the full template plus a ⚠ flag.

## Plan review pass (before requesting `status: approved`)

Read the draft as a hostile implementer:
- [ ] Can I start iteration 1 right now with no questions?
- [ ] Is any type left as an exercise for the reader?
- [ ] Does every UI element resolve in the Enterprise UI inventory
      (or carry an escalation)?
- [ ] Could two reasonable people implement different things from any
      item? (If yes, tighten it.)
- [ ] Are test scenarios failable — would they catch a wrong
      implementation, or pass anything?
- [ ] Are the one-way doors (schema, federation exposure, shared libs)
      explicitly marked?

## Anti-patterns

- The novel: 10 pages of prose, no checklist. Loops execute lists.
- The wish: acceptance criteria like "works correctly", "is performant".
- The stealth brainstorm: a plan presenting three options. Options are
  Phase-1/brainstorming output; a plan contains decisions.
- The frozen plan: reality diverged but plan.md wasn't updated via
  `Proposed scope changes` — now progress.md and the plan tell
  different stories.
