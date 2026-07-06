# Handoff — Phase 6 Debugging & RCA (entry / exit)
JIRA: | Date: | From: [tool/phase] | To: [tool/phase]

> Use twice: ENTRY (whoever hits the bug → debugging session) and
> EXIT (debugging session → Dev Loop resume or human).

## ENTRY

### STATE
- Symptom (exact error text / observed behavior):
- Where it reproduces: local ✓/✗ | CI ✓/✗ | SIT ✓/✗ — exact command/env:
- Trigger: stall guard / pipeline failure / reported defect [link]
- Last known-good: commit/date if known

### Already tried (dead ends — do NOT repeat)
1. [attempt → result → evidence]

### OPEN
- Hypotheses already ranked in progress.md blocker entry: [link]

### NEXT (debugging session's first 3 actions)
1. Reproduce + minimize per workflows/sdlc/06-debugging-rca.md §1
2. Evidence pass §2 (bisect / nx graph / NG-code lookup as applicable)
3. Write ranked hypotheses BEFORE changing any code

---

## EXIT

### STATE
- Root cause (mechanism):
- RCA note: `agent/tasks/{JIRA-ID}/rca/{slug}.md` ✓
- Fix: [PR/commit] + regression test [file::test name] ✓/✗
- If mitigation-only: real fix filed as [ticket]

### DECISIONS
- Why this fix over alternatives; blast radius assessment:

### NEXT
1. [Resume Dev Loop at item I? / hand to human because shared-infra]
2. Prevention change proposed (skill/template/checklist): [ref or none]

### TRAPS
- Dead hypotheses with evidence (the most reusable knowledge here):
