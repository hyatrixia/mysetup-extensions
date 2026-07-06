# Agentic SDLC Workflow

Extends the existing `agent/` framework. Core principles still apply:
agents propose with tradeoffs, engineers decide; phases are stateless;
repo files are the source of truth; planning precedes execution.

## Phase map

| # | Phase | Runtime | Human gate | Output artifact |
|---|-------|---------|-----------|-----------------|
| 1 | Task Discovery | Claude / Copilot chat | Engineer selects | Candidate task list |
| 2 | Task Breakdown | Claude / Copilot chat | Engineer approves in Jira | Jira subtasks + `overview.md` |
| 3 | Planning | Claude (deep session) | **HARD GATE — plan sign-off** | `agent/tasks/{JIRA-ID}/plan.md` |
| 4 | Dev Loop | **Agent** (default: Devin) | None during loop | PR + `progress.md` trail |
| 5 | Agent PR Review | **Agent** (fresh session) | Humans review after | PR review report comment |
| 6 | Debugging / RCA | Any agent | Engineer approves fix approach | RCA note + regression test |

## Non-negotiable rules (apply to every phase)

1. **Enterprise UI only.** Every rendered UI element uses the Enterprise UI
   framework. See `agent/skills/enterprise-ui/SKILL.md`. If no component
   exists for a need, STOP and escalate — never substitute raw HTML,
   third-party libs, or hand-rolled CSS components.
2. **Angular 20 standards.** See `agent/skills/angular20-standards/SKILL.md`.
3. **Jest only** for unit tests. See `agent/skills/jest-testing/SKILL.md`.
4. **No phase starts without its input artifact.** The Dev Loop refuses to
   run without a signed-off `plan.md`.
5. Commit format: `JIRA-1234 short description`.
6. Scope changes discovered mid-phase are *proposed* in the artifact,
   never silently implemented.
7. **No phase ends without a handoff; no phase starts without reading one.**
   See `agent/skills/handoffs/SKILL.md` + `agent/templates/handoffs/`.
   The consuming session restates STATE + NEXT in its own words before
   working (same resume discipline as `progress-logging`).

## Skills index

| Skill | Used in phases |
|---|---|
| `brainstorming` | 1, 3 — option generation before any convergence |
| `task-creation` | 2 |
| `planning` | 3 — the craft; `03-planning.md` is the process |
| `enterprise-ui` | 3, 4, 5 — all UI work, absolute rule |
| `angular20-standards` | 4, 5 |
| `jest-testing` | 4, 5 |
| `progress-logging` | 4, 6 — every iteration; every resume |
| `handoffs` | end/start of every phase |

## Why the hard gate at Planning

The Dev Loop self-reviews *against the plan*, not against vibes. A weak
plan makes the loop confidently build the wrong thing. The plan is the
loop's fitness function — invest there.

## File layout per task

```
agent/tasks/{JIRA-ID}/
├── overview.md          # from Phase 2 (breakdown)
├── plan.md              # from Phase 3 — the loop's contract
├── progress.md          # written by the loop, one entry per iteration
├── pr-review-report.md  # from Phase 5
├── phase-N/
│   └── handoff.md       # exit doc of phase N (templates/handoffs/)
└── rca/                 # only if Phase 6 was needed
    └── {slug}.md
```

## Runtime setup (current default: Devin)

The workflow files are agent-agnostic; any capable coding agent can run
them. For the current default (Devin): point Knowledge at this directory
and register playbooks:
- Dev Loop → `04-dev-loop.md`
- PR Review → `05-agent-pr-review.md`
- Debugging → `06-debugging-rca.md`

Activation phrase for the loop remains: `STACK CLEARED — GO`.

All kickoff prompts for every phase live in `agent/PROMPTS.md` — the
developer prompt book. Handoff NEXT sections end with the filled-in next
prompt so phase transitions are pure copy-paste.
