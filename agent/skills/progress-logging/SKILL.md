---
name: progress-logging
description: >
  Use during EVERY Dev Loop iteration and any multi-step agent session when
  recording work to progress.md. Also use when resuming a session — the
  first act of any resumed session is reading progress.md per this skill.
  progress.md is the loop's memory; sloppy entries make the loop amnesiac.
---

# Progress Logging (progress.md)

## What progress.md is

The append-only working memory for a task. Sessions are stateless; this
file is what makes the NEXT session (or iteration) smart. It is written
for a reader with zero context — most importantly, future-you-the-agent.

## What it is not

- Not a diary ("worked on the form today")
- Not a duplicate of `git log` (commits say WHAT changed; progress.md
  says what was verified, decided, and what's next)
- Not a place to relitigate the plan

## Entry format (one per iteration / work session, append-only)

```
## Iteration N — 2026-07-06 14:32
ITEM: I4 — MeetingForm validation wiring
DID: added validators + error display; files: meeting-form.ts,
     meeting-form.spec.ts
VERIFIED: lint ✓ | tests 14/14 ✓ | enterprise-ui ✓ | ng20 ✓ | jest ✓
DECISIONS: used framework inline-error slot instead of toast — matches
     patterns.md §forms; toast reserved for submit failures
BLOCKED: none
NEXT: I5 — submit action + loading state (scenario S4)
```

## Rules

1. **Append-only.** Never edit or delete past entries. A wrong past entry
   gets a correction in a NEW entry ("Correction to Iteration 3: …").
2. **Every field, every entry.** `DECISIONS: none` and `BLOCKED: none`
   are written explicitly — absence is ambiguity.
3. **VERIFIED means executed.** Only claim checks that actually ran this
   iteration, with real numbers. "Should pass" is a lie with extra steps.
4. **DECISIONS capture the why**, and cite the authority when one exists
   (plan section, skill rule, inventory entry). Decisions with no
   authority are candidates for `Proposed scope changes`.
5. **NEXT must be actionable by a cold reader** — name the checklist item
   and scenario, not "continue".
6. **Blockers get detail proportional to their cost:** what was attempted,
   exact error text, hypotheses ranked (feeds Phase 6 directly).
7. Special entries use the same format with STATUS lines:
   `STATUS: PR OPENED — [url]`, `STATUS: BLOCKED — stall guard`,
   `STATUS: RESUMED after review — fixing findings 1,3`.

## On resume (any session picking up a task)

Read plan.md fully, then progress.md fully, THEN:
- Write a resume entry restating (a) last completed item, (b) current
  NEXT, (c) any open blockers — in your own words. If you can't restate
  it, the previous entries were defective; say so before proceeding.

## Anti-patterns (PR review checks for these)

- Iterations in the git history with no matching entry
- VERIFIED claims with no test counts
- A NEXT that says "continue implementation"
- Decisions discoverable only by diffing code
