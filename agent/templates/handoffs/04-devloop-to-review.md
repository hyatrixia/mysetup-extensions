# Handoff — Phase 4 Dev Loop → Phase 5 Agent PR Review
JIRA: | Date: | From: agent (impl session) | To: agent (FRESH session)

> Reviewer session must NOT inherit implementation context. This handoff
> deliberately contains pointers, not explanations — the reviewer forms
> its own reading of the diff.

## STATE
- PR: [url] — into `develop`, title `JIRA-1234 …`
- progress.md final entry: `STATUS: PR OPENED` ✓/✗
- Loop exit: all items checked ✓ / stall-guard ✗ / iteration-cap ✗
- Proposed scope changes pending human approval: none / [plan.md link]

## DECISIONS
(None to transfer — reviewer judges the diff against plan.md and skills,
not against the implementer's reasoning. Rationale lives in progress.md
DECISIONS lines if the reviewer chooses to consult them AFTER forming
findings.)

## OPEN
1. [anything the implementer flags as needing reviewer attention —
   e.g., "I2 interpretation was ambiguous, chose X"]

## NEXT (reviewer's first 3 actions)
1. Read plan.md fully, then the diff — in that order
2. Run `nx affected -t lint test` locally on the branch (trust nothing)
3. Execute review passes a–e per workflows/sdlc/05-agent-pr-review.md;
   write report from agent/templates/pr-review-report.md

## TRAPS
- Files in the diff that LOOK unplanned but are covered by plan item: [ref]
- Known-noise warnings the reviewer should not report as findings: [list]
