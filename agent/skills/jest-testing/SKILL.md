---
name: jest-testing
description: >
  Mandatory for all unit tests. Use whenever writing, editing, or reviewing
  any .spec.ts file, and during Dev Loop iterations (tests ship in the same
  iteration as the code they cover). Jest is the ONLY test runner —
  no Karma, Jasmine, Vitest, or Cypress unit tests.
---

# Jest Testing Standards (Angular 20)

## Ground rules

- Jest via `jest-preset-angular` under Nx. Run scoped: `nx affected -t test`
  (or `nx test <project> --testPathPattern=...` while iterating).
- Tests live beside the code: `thing.ts` → `thing.spec.ts`.
- Plan test scenarios (Given/When/Then in plan.md) are the contract —
  every scenario becomes at least one named test; test names should be
  traceable to scenarios.
- Test behavior through the public surface (inputs, DOM, outputs, service
  API). Reaching into private members or asserting internal call order is
  a review finding.

## Component tests

- `TestBed.configureTestingModule({ imports: [TheComponent] })` — standalone
  components are imported, not declared.
- Set signal inputs with `fixture.componentRef.setInput('name', value)`,
  never by assigning to the property.
- After state changes, `fixture.detectChanges()`; assert on rendered DOM
  (`fixture.nativeElement.querySelector(...)`, `By.css`) or emitted outputs.
- Replace heavy child components (esp. Enterprise UI composites) only when
  necessary, via TestBed overrides — prefer testing with the real framework
  components so the Enterprise-UI contract is exercised.
- Cover every plan-named state: loading, empty, error, success.

## Services, signals, HTTP

- Pure logic (mappers, computed derivations, lifecycle-state unions) gets
  direct function-level tests — cheapest, fastest, most stable.
- HTTP: `provideHttpClient()` + `provideHttpClientTesting()` with
  `HttpTestingController`; always `verify()` in `afterEach`. Assert both
  success and error paths.
- Time-dependent code: `fakeAsync`/`tick` or Jest fake timers — pick one
  per file, don't mix.

## Mocking

- Mock at architectural boundaries (HTTP, injected services), not language
  boundaries. Provide mocks through TestBed `providers`, typed as the real
  interface (`jest.Mocked<MyService>` / factory helpers).
- `jest.mock()` of whole modules is a last resort; it hides DI wiring bugs.
- No mocking of the thing under test. If you need to, the unit is too big.

## Quality bar

- A test must be able to FAIL for the reason its name states. Snapshot
  tests of whole component DOM are forbidden (they fail for every reason).
- No `xit`/`skip` committed. No asserting `toBeTruthy()` on complex objects.
- Deterministic: no real timers, real HTTP, `Math.random`, or `Date.now()`
  without control.

## Review checklist (Dev Loop step 3 / PR Review pass d)

- [ ] Every plan test scenario has a traceable, passing test
- [ ] Failure/empty/loading paths tested, not just happy path
- [ ] Signal inputs set via `setInput`; assertions on DOM/outputs
- [ ] `HttpTestingController.verify()` present where HTTP is tested
- [ ] No snapshot-the-world tests, no skipped tests, no private access
- [ ] Mocks typed against real interfaces; no module-level mock sprawl
