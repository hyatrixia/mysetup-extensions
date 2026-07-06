# PROMPTS.md — Developer Prompt Book

Every kickoff prompt for the agentic SDLC, in one place. Copy, fill the
`{VARIABLES}`, paste into any agent (Devin, Claude, Copilot agent mode).
The prompts are thin on purpose: the real instructions live in the repo
files they reference — repo is the source of truth, prompts just point.

**Self-prompting note:** within one loop session the agent re-prompts
itself (ORIENT step re-reads plan.md + progress.md every iteration), so
P4 is pasted ONCE per subtask. Across phases/sessions, agents cannot start
new sessions of themselves — that's what these prompts + handoffs are for.
Each phase's handoff NEXT section should end with the next prompt from
this file, variables filled, so kicking off the next phase is pure paste.

---

## P0 — Universal resume (any interrupted session, any phase)

> Resume task {JIRA-ID}. Read, in order: `agent/tasks/{JIRA-ID}/plan.md`,
> `agent/tasks/{JIRA-ID}/progress.md`, and the latest
> `agent/tasks/{JIRA-ID}/phase-N/handoff.md`. Per
> `agent/skills/progress-logging/SKILL.md`, write a resume entry restating
> the last completed item, current NEXT, and open blockers in your own
> words BEFORE doing any work. If you cannot restate them, report the gap
> and stop.

---

## P1 — Task Discovery

> Run Phase 1 per `agent/workflows/sdlc/01-task-discovery.md`, using
> `agent/skills/brainstorming/SKILL.md` for option generation.
> Sprint goal: {SPRINT_GOAL}. Inputs: {BACKLOG_LINK / PASTED ITEMS},
> repos {REPO_LIST} (scan TODO/FIXME + recent PR history).
> Output discovery cards ranked by sprint-goal alignment × unblocking
> power, plus a separate debt register and a "not proposed" list.
> Propose only — do not create tickets.

## P2 — Task Creation & Breakdown

> Run Phase 2 per `agent/workflows/sdlc/02-task-breakdown.md` and
> `agent/skills/task-creation/SKILL.md` for the selected discovery
> card(s): {CARD_NAMES}. Draft the parent story, split along delivery
> boundaries, apply the Definition of Ready, and produce
> `agent/tasks/{JIRA-ID}/overview.md`. Every subtask must fit one Dev
> Loop session. Flag anything that fails Definition of Ready instead of
> papering over it. End by writing the Phase-2 handoff from
> `agent/templates/handoffs/02-breakdown-to-planning.md`.

## P3 — Planning

> Run Phase 3 for {JIRA-ID} per `agent/workflows/sdlc/03-planning.md`,
> applying `agent/skills/planning/SKILL.md` (the craft rules) and
> `agent/skills/enterprise-ui/SKILL.md` (component mapping is mandatory).
> Read `agent/tasks/{JIRA-ID}/overview.md` and the Phase-2 handoff, then
> inspect the ACTUAL repo state before designing. Produce plan.md from
> `agent/templates/plan.md` with all types written verbatim and all UI
> states named. Run the planning skill's hostile-implementer review pass,
> then present the plan for my sign-off — leave `status: draft`; I set
> `approved`. Where design choices are non-obvious, use
> `agent/skills/brainstorming/SKILL.md`: options + recommendation, I decide.

## P4 — Dev Loop kickoff (paste ONCE per subtask; agent self-loops after)

> You are the Dev Loop runtime for {JIRA-ID}. Protocol:
> `agent/workflows/sdlc/04-dev-loop.md` — follow it exactly, including
> preconditions (refuse on unapproved plan or red baseline), the
> per-iteration ORIENT → GENERATE → REVIEW → RECORD → PLAN NEXT cycle,
> the scope wall, stall guard (3), and iteration cap (15).
> Inputs: `agent/tasks/{JIRA-ID}/plan.md` (must be `status: approved`),
> the Phase-3 handoff, and skills: enterprise-ui, angular20-standards,
> jest-testing, progress-logging. Branch: `feat/{JIRA-ID}-{SLUG}` from
> `develop`. Loop until DONE termination criteria, then open the PR and
> write the Phase-4 handoff from
> `agent/templates/handoffs/04-devloop-to-review.md`.
>
> STACK CLEARED — GO

## P4b — Dev Loop resume after review findings

> Resume the Dev Loop for {JIRA-ID} on branch {BRANCH}. Input: the review
> report at `agent/tasks/{JIRA-ID}/pr-review-report.md` (and human PR
> comments: {LINK}). Run P0's resume ritual first, then write a
> `STATUS: RESUMED after review — fixing findings {N,N}` entry. Treat each
> BLOCKER/accepted SHOULD-FIX as a checklist item through the normal
> iteration cycle. Do not touch findings humans marked as won't-fix.
> Push and note in the PR when done.

## P5 — Agent PR Review (FRESH session — never the implementer's)

> You are a fresh reviewer with no implementation context for {JIRA-ID}.
> Protocol: `agent/workflows/sdlc/05-agent-pr-review.md`. PR: {PR_URL}.
> Read `agent/tasks/{JIRA-ID}/plan.md` FIRST, then the diff. Re-run
> `nx affected -t lint test` locally — trust nothing claimed. Execute
> review passes a–e against the skill checklists (enterprise-ui,
> angular20-standards, jest-testing), write the report from
> `agent/templates/pr-review-report.md`, post it as a PR comment, and
> write the Phase-5 handoff from
> `agent/templates/handoffs/05-review-to-merge.md`. You recommend;
> humans decide.

## P6 — Debugging & RCA

> Run Phase 6 per `agent/workflows/sdlc/06-debugging-rca.md` for:
> {ONE_LINE_SYMPTOM}. Entry context:
> `agent/tasks/{JIRA-ID}/phase-6/handoff.md` (ENTRY section) — includes
> dead ends already tried; do not repeat them. Hypothesis-driven only:
> reproduce → minimize → evidence → ≤3 ranked falsifiable hypotheses →
> cheapest discriminating test first. No code changes without a stated
> hypothesis. Deliver: RCA note in `agent/tasks/{JIRA-ID}/rca/`, fix with
> a mandatory regression test, and the EXIT handoff. If the root cause is
> shared infra (federation config, shared libs, pipeline), stop after
> diagnosis and hand to me.

---

## Ingestion prompts (Enterprise UI skill — run once, then on version bumps)

### I-A — Repo mining

> Populate `agent/skills/enterprise-ui/references/components-inventory.md`
> and draft `references/patterns.md` per the ingestion runbook Step A in
> `agent/skills/enterprise-ui/SKILL.md`. Repos: {REPO_LIST}. Framework
> package scope: {NPM_SCOPE}. The package's .d.ts files are ground truth
> for inputs/outputs; real repo usage supplies the snippets (sanitize
> business data). Mark anything present in types but absent in usage as
> `UNVERIFIED — confirm with docs`.

### I-C — Inventory validation

> Validate the enterprise-ui inventory per runbook Step C: build one
> throwaway page using ONLY inventory entries — a validated form, a data
> table, and a confirmation dialog. Every friction point (wrong input
> name, missing import, undocumented requirement) is an inventory bug:
> fix the inventory file, log the fix, then delete the throwaway page.

---

## Cheat sheet

| I want to… | Prompt | Precondition |
|---|---|---|
| Find what to work on | P1 | sprint goal known |
| Turn a card into tickets | P2 | card selected by human |
| Design a subtask | P3 | overview.md exists |
| Build it | P4 | plan `status: approved` |
| Fix review findings | P4b | report exists |
| Review a PR | P5 | PR open, fresh session |
| Chase a bug | P6 | ENTRY handoff filled |
| Resume anything | P0 | progress.md exists |
| Ingest UI framework | I-A → (docs paste) → I-C | repo access |
