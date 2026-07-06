---
jira: JIRA-0000
title:
status: draft            # draft | approved  ← Dev Loop refuses unless approved
approved_by:
approved_date:
---

# Plan — JIRA-0000 [title]

## 1. Goal
One paragraph: user-visible outcome and why.

## 2. Out of scope
Explicit list. Empty = not thought through.

## 3. Component tree & Enterprise UI mapping

```
CreateMeetingPage
├── PageHeader
├── MeetingForm
│   ├── name field
│   ├── date/time picker
│   └── participants selector
└── FooterActions
```

| UI element | Enterprise UI component | Inventory ref | Notes |
|---|---|---|---|
| | | references/components-inventory.md#... | |
| *(no match?)* | **ESCALATION** | | describe gap + closest considered |

## 4. Data structures (fully written out — no "define appropriate types")

```ts
// DTOs (API shape)

// View models

// Lifecycle/state unions (use Exclude<> for per-variant subsets)

// Mapping function signatures
```

## 5. State ownership
Which signals live in which component/service; what is computed vs
writable; what crosses component boundaries and how.

## 6. API contracts & UI states
Endpoints, request/response, and the named states the UI can be in:
loading / empty / error(s) / success. Every state listed here MUST have
a template branch and a test scenario below.

## 7. MFE / federation impact
Remote this lands in; anything exposed/consumed via Native Federation;
federation.config or shared-dependency changes (⚠ flag for human review).

## 8. Test scenarios (written BEFORE implementation)
- [ ] S1 — Given … When … Then …
- [ ] S2 — Given … When … Then …

## 9. Implementation checklist (one item ≈ one loop iteration)
Ordered: types → services/state → leaf components → composition/routing →
edge states. Each item has a verifiable done condition.

- [ ] I1 — … (done when: …)
- [ ] I2 — … (done when: …)

## 10. Risks & open questions
| Question | Owner | Blocking items |
|---|---|---|

## Proposed scope changes
*(Dev Loop appends here; humans approve. Loop never implements these
unapproved.)*
