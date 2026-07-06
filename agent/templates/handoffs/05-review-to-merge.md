# Handoff — Phase 5 Agent Review → Human Reviewers → Merge
JIRA: | Date: | From: agent (review session) | To: Human reviewers

## STATE
- Review report: posted on PR ✓ + `agent/tasks/{JIRA-ID}/pr-review-report.md`
- Summary line: ✅ clean / ⛔ N blockers
- If blockers: loop resume recommended before human time is spent ✓/✗
- Verification re-run locally: lint ✓/✗ | tests N/N

## DECISIONS
- Findings classified BLOCKER vs SHOULD-FIX and the rule cited for each
  (humans may overrule — the report recommends, humans decide)

## OPEN (question — owner)
1. [items routed to "Notes for human reviewers" — design judgment calls]

## NEXT
1. Humans review with the report as a filter — focus on design judgment,
   naming, UX; mechanical checks are already covered
2. If changes requested → resume Dev Loop session with findings as input
   (progress.md gets `STATUS: RESUMED after review`); re-run Phase 5 on
   the new diff
3. On approval → merge to `develop`; close subtask; if this was the last
   subtask, archive `agent/tasks/{JIRA-ID}/` state in the ticket

## TRAPS
- SHOULD-FIX items deliberately deferred + tracking ticket: [IDs or none]
- Anything merged behind a flag / not yet visible in SIT: [notes]
