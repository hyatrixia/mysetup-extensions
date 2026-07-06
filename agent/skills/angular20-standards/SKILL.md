---
name: angular20-standards
description: >
  Mandatory for all Angular code — components, services, routing, templates,
  and refactors. Use whenever writing or reviewing any .ts or .html file in
  an Angular project. Encodes the team's Angular 20 conventions.
---

# Angular 20 Standards

## Components

- Standalone only (the default in v20 — never add NgModules for new code;
  do not write `standalone: true`, it's redundant).
- `changeDetection: ChangeDetectionStrategy.OnPush` on every component.
  Signals make this safe; it also keeps us zoneless-ready.
- DI via `inject()` at field initializers, not constructor parameters.
- Inputs/outputs/queries via the signal APIs:
  `input()`, `input.required()`, `output()`, `model()` for two-way,
  `viewChild()`/`contentChild()` — never the decorators.
- Host bindings/listeners via the `host: {}` object in the decorator,
  not `@HostBinding`/`@HostListener`.
- Keep components thin: presentation + local UI state. Data fetching,
  cross-component state, and business rules live in services.

## Templates

- New control flow only: `@if` / `@for` / `@switch`. `@for` MUST have
  `track` (prefer a stable id, not `$index` unless the list is static).
  `*ngIf`/`*ngFor`/`ngSwitch` are review findings.
- `@defer` for heavy below-the-fold or conditional subtrees — but in MFE
  remotes verify chunking behaves under Native Federation before relying
  on it.
- Prefer `[class.x]` / `[style.y]` bindings over `ngClass`/`ngStyle`.
- Every plan-named state (loading / empty / error / success) has an
  explicit template branch. No implicit blank screens.

## State & reactivity

- Signals are the default: `signal()` for writable state, `computed()` for
  derivation, `linkedSignal()` for resettable-derived state.
- `effect()` is a last resort (DOM/third-party sync, logging). An `effect`
  that writes other signals is a design smell — use `computed`/`linkedSignal`.
- RxJS stays at async boundaries (HTTP, streams, router events); convert at
  the edge with `toSignal()`/`toObservable()`. Don't build new state
  machines out of Subjects.
- Prefer `async`-free templates: expose signals, not observables.

## Services & data

- `providedIn: 'root'` (or route-level providers) — no provider arrays in
  components without a documented reason.
- HTTP via `provideHttpClient()` setup; interceptors are functional
  (`HttpInterceptorFn`).
- Typed reactive forms only; `FormGroup` shapes declared with interfaces.
  Template-driven forms are not used.
- API DTO ↔ view model mapping is explicit and pure-function tested.

## Micro-frontend / Nx

- Respect Nx module boundary tags; no relative imports across projects.
- Remotes never import from other remotes; shared code goes through libs
  or federation-exposed modules per the plan.
- Lazy-load routes by default (`loadComponent` / `loadChildren`).

## Naming & structure

- File naming follows the repo's established convention — check
  neighboring files; do not import a new convention mid-project.
- One component per file. Inline templates only under ~15 lines.

## Review checklist (Dev Loop step 3 / PR Review pass c)

- [ ] OnPush on all new/edited components
- [ ] No NgModules, no `standalone: true`, no constructor-param DI
- [ ] Signal-based `input()`/`output()`/`model()`/queries (no decorators)
- [ ] New control flow only; every `@for` has a sane `track`
- [ ] No `effect()` writing signals; no new Subject-based state
- [ ] Typed forms; no `any` leaking through DTO boundaries
- [ ] Loading/empty/error states implemented per plan
- [ ] No cross-project relative imports; boundaries lint clean
- [ ] `ngClass`/`ngStyle` absent from new templates
