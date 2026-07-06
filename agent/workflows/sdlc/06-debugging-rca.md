# Phase 6 — Systematic Debugging & Root Cause Analysis

**Runtime:** any coding agent (Devin, Claude Code, Copilot agent mode)
**Trigger:** Dev Loop stall guard, failed pipeline, reported defect
**Output:** `agent/tasks/{JIRA-ID}/rca/{slug}.md` + fix PR with regression test

## Prime directive

Debug by hypothesis, never by mutation. Changing code to "see if it helps"
without a stated hypothesis is forbidden — it destroys evidence and
produces fixes nobody can explain in review.

## Protocol

### 1. REPRODUCE
- Get a deterministic reproduction. If it only fails in SIT/CI, capture the
  exact command, env, node version, and inputs.
- Reduce to a **minimal repro**: smallest component/test/input that still
  fails. Most "mystery" bugs die during minimization.
- If it cannot be reproduced after honest effort, the RCA note says so
  with evidence gathered — do not ship a speculative fix.

### 2. GATHER EVIDENCE (before theorizing)
- Exact error text, stack trace, first-bad line
- `git log` / `git bisect` if it's a regression — find the breaking commit
- `nx graph` / import chain if it smells like module/federation resolution
- Browser: network tab, framework component versions, console warnings
  (Angular's NG0xxx codes are precise — look them up, don't guess)
- Distinguish what is KNOWN (observed) from what is ASSUMED. Write both down.

### 3. HYPOTHESIZE
- State up to **3 ranked hypotheses**. Each must be falsifiable:
  "if H is true, then doing X will show Y."
- Rank by (likelihood × cheapness to test). Test the cheapest
  discriminating experiment first.

### 4. VERIFY
- One variable at a time. Every experiment's outcome is recorded, including
  the failed ones — dead hypotheses are the most reusable knowledge.
- A hypothesis is confirmed when you can flip the bug on/off predictably.

### 5. FIX THE ROOT CAUSE
- Fix the cause, not the symptom. If the true fix is out of scope (e.g.,
  upstream lib, another team's service), implement the narrowest mitigation
  and file the real fix as a discovered task (Phase 1 input).
- **Regression test is mandatory** — a Jest test that fails on the old code
  and passes on the fix. No regression test, no fix PR.

### 6. DOCUMENT
`rca/{slug}.md`:

```
# RCA — [one-line symptom]
- Impact / detected by:
- Timeline (introduced → detected → fixed):
- Root cause (mechanism, not "bad code"):
- Why it wasn't caught (missing test? gap in plan? env drift?):
- Fix: [PR link] + regression test file
- Dead hypotheses (what it WASN'T, with evidence):
- Prevention: checklist/skill/plan-template change proposed, if any
```

## Guardrails

- Timebox: 2 hours of session time per hypothesis round; then report
  status to a human rather than thrash.
- Never disable, skip, or loosen a failing test to make CI green.
- If the root cause implicates shared infra (federation config, shared
  libs, pipeline), STOP after diagnosis and hand to a human — the fix has
  cross-team blast radius.
- Known team gotchas worth checking early: internal npm libs pinned to
  older Angular majors (peer-dep and Black Duck noise), ng-select version
  pinning, PrimeNG-era CSS overrides during the UI framework transition.
