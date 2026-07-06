# Phase 3 — Planning (System Design & Data Structuring)

**Runtime:** conversational agent deep session with repo context (e.g. Claude) — NOT the loop runtime.
Planning benefits from dialogue and pushback; execution benefits from autonomy.
**Input:** `overview.md`, relevant repo code, Enterprise UI skill
**Output:** `agent/tasks/{JIRA-ID}/plan.md` (template: `agent/templates/plan.md`)
**Gate:** Engineer signs off by setting `status: approved` in plan.md
frontmatter. The Dev Loop MUST refuse to start otherwise.

## Protocol

1. **Read before designing.** Inspect the actual repo: existing components,
   shared types, routing, Nx project graph, federation config. Plans built
   on assumed code fail in iteration 1.
2. **Component tree.** Every node maps to an Enterprise UI component or a
   thin wrapper around one. Fill the mapping table in plan.md — a UI element
   with no framework mapping is an ESCALATION, not a workaround.
3. **Data structuring.** Define TypeScript types first-class:
   - String literal unions + `Exclude<>` for per-variant subsetting
     (established team pattern for lifecycle states)
   - Distinguish API DTOs from view models; name the mapping functions
   - State ownership: which signals live where, what's a `computed`,
     what belongs in a service vs the component
4. **Contracts.** API endpoints consumed, request/response shapes, error
   states, loading states, empty states. Every state the UI can be in
   gets named here — the loop implements states, it doesn't invent them.
5. **Test scenarios before implementation.** Write the Jest scenario list
   (Given/When/Then) into plan.md. The loop turns these into tests; the
   PR review checks every scenario has a corresponding test.
6. **Implementation checklist.** Ordered, small, verifiable items. Each
   item = one loop iteration target. Order by: types → services/state →
   components (leaf to root) → wiring/routing → edge states.
7. **Risks & open questions.** Anything unresolved is listed with a named
   human owner. The loop treats open questions as scope walls.

## Quality bar (self-check before requesting sign-off)

- [ ] Could a competent engineer with no context implement from this plan alone?
- [ ] Does every UI element have an Enterprise UI mapping or an escalation?
- [ ] Are all types fully written out (not "define appropriate interfaces")?
- [ ] Does every checklist item have a verifiable done condition?
- [ ] Are test scenarios concrete enough to fail if implemented wrong?

## Micro-frontend specifics

- Declare which MFE remote this lands in and what (if anything) is exposed
  via Native Federation. Cross-MFE imports are forbidden; shared code goes
  through published libs or federation-exposed modules only.
- Note any `federation.config` / shared-dependency changes explicitly —
  these are high-blast-radius and get flagged for human attention.
