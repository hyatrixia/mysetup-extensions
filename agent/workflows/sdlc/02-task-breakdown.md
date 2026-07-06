# Phase 2 — Task Creation & Breakdown

**Runtime:** Claude / Copilot chat session
**Input:** Selected discovery card(s) from Phase 1
**Output:** Jira-ready story + subtasks, and `agent/tasks/{JIRA-ID}/overview.md`

## Protocol

1. Draft the parent story: user-facing outcome, acceptance criteria
   (Given/When/Then), definition of done.
2. Break into subtasks along **delivery boundaries**, not code layers.
   Good split: "local setup", "CI/CD to SIT", "Create-New page UI".
   Bad split: "write HTML", "write TS", "write tests".
3. Each subtask gets:
   - Acceptance criteria (testable, not "works correctly")
   - Dependency ordering (which subtask blocks which)
   - Which skills apply (`enterprise-ui`, `angular20-standards`, `jest-testing`)
   - A note on whether it needs a Phase 3 plan or is trivial enough to skip
     (config-only or docs-only subtasks may skip planning; anything that
     renders UI or touches shared types does not)
4. Write `agent/tasks/{JIRA-ID}/overview.md`:

   ```
   # JIRA-1234 — [title]
   ## Outcome
   ## Acceptance criteria
   ## Subtasks & ordering
   ## Out of scope
   ## Open questions for humans
   ```

## Rules

- Subtasks must be completable in ≤ 1 Dev Loop session. If a subtask
  needs multiple loop sessions, it's a story, not a subtask — split again.
- "Out of scope" is mandatory. An empty out-of-scope section means the
  breakdown wasn't thought through.
- Blocked-by relationships go in Jira AND in overview.md (repo is source
  of truth for agents; Jira is source of truth for humans).
