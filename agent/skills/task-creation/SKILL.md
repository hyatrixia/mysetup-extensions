---
name: task-creation
description: >
  Use whenever creating or editing Jira stories/subtasks, writing
  overview.md, or converting brainstorm/discovery output into trackable
  work. Encodes how this team writes tickets that both humans and agents
  can pick up cold.
---

# Task Creation

## Principles

- **A ticket is a promise of an outcome, not a description of activity.**
  Title with the outcome: "Create-New meeting page submits valid form to
  API", not "Work on meeting form".
- **Split along delivery boundaries, not code layers.** Each subtask should
  be independently demonstrable and PR-able (team precedent: local setup /
  CI-CD to SIT / page UI). Never split into HTML-task, TS-task, test-task.
- **Sized for one Dev Loop session.** If a subtask plausibly needs more
  than one session (> ~10 checklist items), it's a story — split again.
- **Cold-readable.** Assume the assignee (human or agent) has zero context.
  Link the repo paths, designs, API specs, and `agent/tasks/{JIRA-ID}/`
  folder directly in the ticket.

## Required fields per subtask

1. **Outcome title** (imperative, user/system-visible result)
2. **Acceptance criteria** — Given/When/Then, each one testable.
   Banned phrases: "works correctly", "as expected", "properly",
   "user-friendly", "performant" (without a number).
3. **Dependencies** — blocked-by / blocks, mirrored in overview.md
4. **Skills that apply** — enterprise-ui / angular20-standards /
   jest-testing / others
5. **Planning required?** — yes (default) / no (config-only or docs-only),
   with one line of justification when "no"
6. **Out of scope** — at least one line; forces boundary thinking

## Jira ↔ repo contract

- Jira is the human source of truth; `agent/tasks/{JIRA-ID}/overview.md`
  is the agent source of truth. They must agree; when they diverge,
  fix both in the same change.
- Commit format `JIRA-1234 short description` links everything back.
- Discovered work mid-task NEVER becomes silent extra scope — it becomes
  a new ticket via this skill, referenced from `Proposed scope changes`.

## Definition of Ready (a subtask may enter Planning/Dev Loop only if)

- [ ] Acceptance criteria are testable and banned-phrase-free
- [ ] Dependencies identified; nothing blocked-by-unknown
- [ ] Designs/API contracts linked or explicitly marked "not needed"
- [ ] Fits one Dev Loop session
- [ ] Out-of-scope line present

## Anti-patterns

- The epic in disguise: "Set up the project" as one subtask
- The mystery: acceptance criteria that restate the title
- The layer cake: parallel HTML/TS/test subtasks for the same feature
- The orphan: a ticket with no overview.md (agents can't pick it up)
