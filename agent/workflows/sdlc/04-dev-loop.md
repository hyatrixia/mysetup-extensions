# Phase 4 — Development Loop (agent)

**Runtime:** agent session — any capable coding agent (current default: Devin), one session per subtask
**Input:** Approved `plan.md` (`status: approved` in frontmatter), skills
**Output:** PR + complete `progress.md` iteration trail
**Activation:** `STACK CLEARED — GO`

## Preconditions (check, then refuse if unmet)

1. `agent/tasks/{JIRA-ID}/plan.md` exists AND frontmatter `status: approved`.
2. Branch created from `develop`: `feat/{JIRA-ID}-{slug}` (or `chore/`, `fix/`).
3. `npm ci` (or workspace equivalent) succeeds; baseline `nx affected -t lint test`
   is green BEFORE any change. If baseline is red, STOP — write a blocker
   entry in progress.md and end the session. Never build on a red baseline.

If any precondition fails, do not "helpfully" proceed. Report and stop.

## The loop

Repeat until termination criteria met:

### 1. ORIENT
Read `plan.md` + `progress.md` in full. Identify the next unchecked
implementation-checklist item. If the previous iteration left a
`NEXT:` note, that takes priority.

### 2. GENERATE
Implement ONLY the current checklist item — the smallest vertical slice.
Write/update the Jest tests for the plan's test scenarios touched by
this item in the same iteration (tests are not a separate later item).

### 3. REVIEW (self, against artifacts — not vibes)
Run, in order:
- `nx affected -t lint`
- `nx affected -t test`
- Checklist pass against `agent/skills/enterprise-ui/SKILL.md` §Review checklist
- Checklist pass against `agent/skills/angular20-standards/SKILL.md` §Review checklist
- Checklist pass against `agent/skills/jest-testing/SKILL.md` §Review checklist
- Diff re-read: leftover console.log/debugger, commented-out code,
  accidental scope creep beyond the current item

Any failure → fix within this iteration before proceeding. Do NOT check
off the item with known failures.

### 4. RECORD
Append to `progress.md`:

```
## Iteration N — [timestamp]
ITEM: [checklist item]
DID: [what changed, files touched]
VERIFIED: [lint ✓/✗, tests X passed, checklists ✓/✗]
DECISIONS: [micro-decisions made + why, or "none"]
NEXT: [next item, or blocker]
```

Commit: `JIRA-1234 [item description]`. One commit per iteration.

### 5. PLAN NEXT STEP
Decide: continue loop / terminate (done) / terminate (blocked).

## Guardrails

- **Scope wall.** If work outside the plan seems necessary, do NOT do it.
  Write it under `## Proposed scope changes` in plan.md and continue with
  what's implementable, or stop if fully blocked. Humans approve scope.
- **Stall guard.** Same checklist item failing after **3 iterations** →
  stop. Write a blocker report in progress.md (what was tried, hypotheses,
  relevant errors). Switch to Phase 6 protocol only if explicitly asked.
- **Iteration budget.** Hard cap **15 iterations** per session. Hitting the
  cap with items remaining means the plan's items were too big — report
  this as plan feedback, don't grind.
- **Never** edit plan.md sections other than `Proposed scope changes`
  and checking off completed items.
- **Never** touch `federation.config.*`, shared type libs consumed by other
  MFEs, or CI pipeline files unless the plan explicitly lists them.
- **Enterprise UI rule is absolute.** A missing framework component is a
  blocker, not an invitation to hand-roll. Stall guard applies.

## Termination — DONE

All checklist items checked AND full `nx affected -t lint test` green AND
all plan test scenarios have corresponding passing tests. Then:

1. Final self-review of the complete diff against all three skill checklists.
2. Push branch, open PR into `develop`:
   - Title: `JIRA-1234 [story title]`
   - Body: plan summary, checklist of test scenarios ↔ test files,
     screenshots/GIFs if UI, link to `agent/tasks/{JIRA-ID}/`
   - Note any `Proposed scope changes` prominently
3. Final progress.md entry: `STATUS: PR OPENED — [url]`.
4. End session. PR review is Phase 5, in a FRESH session — never review
   your own implementation in the same context.
