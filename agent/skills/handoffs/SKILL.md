---
name: handoffs
description: >
  Use at the END of every phase (SDLC phases 1–6 and any phase-N of a task)
  to write the handoff doc, and at the START of every phase to consume one.
  Phases are stateless by design — the handoff doc is the ONLY context that
  survives the transition. No phase ends without one; no phase starts
  without reading one.
---

# Handoffs

## Why this exists

The framework's core principle — stateless phases — only works if each
phase's exit produces everything the next phase's entry needs. A handoff
is not a summary of what you did; it is a **briefing for what the next
agent must do**, written for a reader with zero context and possibly a
different tool (e.g. Claude → Devin → human, or any agent mix).

## Locations

- Per SDLC phase transition: `agent/tasks/{JIRA-ID}/phase-N/handoff.md`
  (N = the phase that just ENDED)
- Templates per transition: `agent/templates/handoffs/`
  (use the matching one; generic fallback: `agent/templates/handoff.md`)

## The five sections every handoff has

1. **STATE** — what is true now: artifacts produced (paths), branch names,
   ticket status, what's merged/approved/pending. Facts only, verifiable.
2. **DECISIONS** — choices made this phase + one-line rationale each, and
   which are one-way doors. The next phase must not re-open these
   accidentally — or unknowingly build on them.
3. **OPEN** — unresolved questions WITH owners, and what each one blocks.
   An open item with no owner is not allowed to enter a handoff.
4. **NEXT** — the receiving phase's first three concrete actions, in order.
   Where possible, end NEXT with the ready-to-paste kickoff prompt from
   `agent/PROMPTS.md` with variables filled — the handoff then doubles
   as the next session's prompt.
   If you can't write these, the phase isn't actually done.
5. **TRAPS** — the things a cold reader will get wrong: gotchas hit,
   dead ends already explored, "looks like X but is actually Y",
   environment quirks. This section pays for the whole document.

## Rules

- **Written by the phase that ends, consumed by the phase that starts.**
  The consumer's first act is to restate STATE + NEXT in its own words
  (same discipline as progress-logging resume). Failure to restate =
  defective handoff = fix it before working.
- **Links over prose.** Point to plan.md sections, progress entries,
  PR URLs, inventory refs — don't paraphrase them into drift.
- **Short.** A handoff over ~1 page usually means the phase artifacts
  are incomplete and the handoff is compensating. Fix the artifact.
- **Honest.** "Tests are green except two I couldn't fix" is a valid
  handoff; hiding it is the only invalid one.
- Human-gate transitions (plan approval, PR review → merge) still get a
  handoff — humans forget context too, and the next agent session reads
  it either way.

## Anti-patterns

- The victory lap: three paragraphs of what went well, no NEXT
- The mystery novel: decisions listed without rationale
- The ghost: phase ended, branch pushed, no handoff — the next session
  now re-derives context from raw diffs (expensive, error-prone)
- The encyclopedia: restating the plan instead of linking it
