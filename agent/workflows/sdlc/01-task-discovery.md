# Phase 1 — Task Discovery

**Runtime:** Claude / Copilot chat session (cheap, conversational)
**Input:** Sprint goal, backlog export or Jira board state, repo state
**Output:** Candidate task list with context — engineer picks what proceeds

## Protocol

1. Ingest whatever context is provided: sprint objectives, backlog items,
   stakeholder notes, recent PR/commit history, TODO/FIXME scan of the repo,
   open bug reports.
2. For each candidate task, produce a **discovery card**:

   ```
   ### [short title]
   - Source: (backlog item / repo TODO / bug report / inferred gap)
   - Why now: 1–2 sentences tying it to the sprint goal
   - Rough size: XS / S / M / L (gut feel, not a commitment)
   - Depends on: known blockers or prerequisite tasks
   - Risk flags: unknowns, cross-team dependencies, missing designs
   ```

3. Rank candidates by (sprint-goal alignment × unblocking power).
   Tasks that unblock other tasks rank above larger isolated wins.
4. Explicitly list what was **not** proposed and why (out of sprint scope,
   blocked, needs product input) — this prevents silent gaps.

## Rules

- Discovery proposes, it never creates Jira tickets. That is Phase 2,
  and only after the engineer selects.
- If repo scanning surfaces tech debt, list it in a separate
  "debt register" section — don't mix it into feature candidates.
- No solutioning here. A discovery card that contains implementation
  detail is doing Phase 3's job badly.
