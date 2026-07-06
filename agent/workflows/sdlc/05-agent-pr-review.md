# Phase 5 — Agent PR Review

**Runtime:** agent, FRESH session — current default: Devin (no implementation context — a reviewer
who watched the code being written inherits its blind spots)
**Input:** PR diff, `plan.md`, the three skills
**Output:** `agent/tasks/{JIRA-ID}/pr-review-report.md` + posted as PR comment
**Position:** Runs BEFORE human reviewers. It does not approve or reject —
it produces a structured report so humans spend their attention on design
judgment instead of mechanical checks.

## Protocol

1. Read `plan.md` first, then the diff. The primary question is always
   **plan conformance**: does the diff implement the plan — nothing
   missing, nothing extra?
2. Run the full verification locally: `nx affected -t lint test` on the
   branch. Never trust the PR description's claim that tests pass.
3. Review passes, in order:

   **a. Plan conformance**
   - Every checklist item represented in the diff
   - Every plan test scenario has a matching test (name them pairwise)
   - No unplanned files/behavior; `Proposed scope changes` cross-checked

   **b. Enterprise UI compliance** (skill §Review checklist)
   - Zero raw HTML equivalents where a framework component exists
   - Zero third-party UI libs introduced
   - Theming via framework tokens, no hardcoded colors/spacing

   **c. Angular 20 standards** (skill §Review checklist)

   **d. Jest quality** (skill §Review checklist)
   - Tests assert behavior, not implementation
   - Failure-path and empty/loading/error states covered per plan

   **e. Hygiene & blast radius**
   - No console.log/debugger/commented-out code/dead exports
   - No cross-MFE imports; federation config untouched unless planned
   - No secrets, tokens, or internal URLs in code or tests
   - Bundle-sensitive: no accidental barrel imports of the whole framework

4. Write the report using `agent/templates/pr-review-report.md`.
   Every finding gets a severity:
   - **BLOCKER** — violates a non-negotiable rule or plan conformance
   - **SHOULD-FIX** — standards deviation, works but wrong
   - **NIT** — style/naming, human reviewer's discretion

5. Post the report as a PR comment. If any BLOCKERs: also set the summary
   line to `⛔ N blockers — recommend loop resumes before human review`.
   Otherwise: `✅ mechanical checks clean — ready for human review`.

## Rules

- Findings cite file:line and quote the plan/skill rule violated.
  "Feels off" is not a finding.
- The reviewer never pushes fixes. Fixes go back through the Dev Loop
  (resume the session with the report as input) so progress.md stays true.
- Max 30 minutes of session time; this is a checklist pass, not a re-design.
