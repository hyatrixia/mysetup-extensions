# Handoff — Phase 3 Planning → Phase 4 Dev Loop (agent)
JIRA: | Date: | From: [tool] | To: agent (loop runtime)

> This handoff crosses the HUMAN GATE and a TOOL BOUNDARY. The loop agent starts
> cold: this doc + plan.md + skills are its entire world.

## STATE
- plan.md `status: approved` by [name] on [date] ✓/✗  ← loop refuses if ✗
- Branch to create: `feat/{JIRA-ID}-{slug}` from `develop`
- Baseline expectation: `nx affected -t lint test` green on develop ✓/✗
- Enterprise UI inventory covers all mapped components ✓ /
  escalations pending: [list]

## DECISIONS (from planning — do NOT re-open in the loop)
- Key design decisions + plan.md section refs:
- One-way doors in this plan (⚠): [federation exposure / shared types / none]

## OPEN (must be empty or explicitly non-blocking to start the loop)
1. [question — owner — blocks items I? / non-blocking]

## NEXT (loop agent's first 3 actions)
1. Verify preconditions per workflows/sdlc/04-dev-loop.md (approved plan,
   branch, green baseline) — refuse and report if any fail
2. Resume-read per progress-logging skill; write session-start entry
3. Begin iteration 1 on checklist item I1

## TRAPS
- Repo-specific quirks planning discovered (build flags, flaky specs,
  internal lib peer-dep warnings that are known-noise):
- Inventory entries marked UNVERIFIED that this plan touches:

`STACK CLEARED — GO`
