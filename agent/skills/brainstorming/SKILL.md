---
name: brainstorming
description: >
  Use at the START of anything open-ended: task discovery, design options,
  naming, architecture choices, "how should we approach X", or whenever the
  human says brainstorm/ideate/options/alternatives. Also use whenever an
  agent is about to commit to the FIRST idea it generated — that is the
  trigger to stop and run this skill instead.
---

# Brainstorming

## The rule

Diverge fully before converging at all. Generating one idea and defending
it is not brainstorming — it is anchoring. The first idea is a hypothesis,
not a decision.

## Protocol

### 1. Frame (2 minutes, in writing)
- Restate the problem in one sentence WITHOUT embedding a solution.
  ("Users can't find meetings" not "we need a search bar.")
- List hard constraints (Enterprise UI only, Angular 20, MFE boundaries,
  deadline) vs. soft preferences. Constraints prune later — not during
  generation.

### 2. Diverge
- Produce **at least 3 genuinely different options** (different mechanism,
  not the same idea with different styling). For architecture questions,
  aim for 4–5.
- Force variety with lenses: What would the simplest-possible version be?
  The version with zero new code? The version optimized for change later?
  What does the existing repo already do for a similar problem?
- No evaluation during generation. Weak ideas stay on the list — they
  often mutate into the winner.

### 3. Converge
- Score options against the constraints from step 1, in a table:
  | Option | Fits constraints | Effort | Risk | Reversibility |
- Prefer reversible decisions when scores are close. Note explicitly if a
  choice is a one-way door (schema, federation contract, public API).

### 4. Recommend, don't decide
Output = ranked options with tradeoffs + ONE recommendation and its
strongest counterargument. The engineer decides (core framework principle:
agents propose, engineers decide).

## Output format

```
## Problem (solution-free framing)
## Constraints (hard) / Preferences (soft)
## Options
### A — [name]: mechanism, effort, risk, reversibility
### B — ...
### C — ...
## Comparison table
## Recommendation + strongest counterargument
## Discarded early ideas (one line each — kept for the record)
```

## Anti-patterns (review findings)

- Only one option presented, or three options that are one option in
  costumes
- Constraints applied during generation ("we can't do that" mid-list)
- Recommendation with no counterargument
- Brainstorm output that silently becomes implementation without a human
  picking an option
