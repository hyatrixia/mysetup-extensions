---
name: add-shared-lib
description: Create a new library under libs/ with correct taxonomy, tags, import path, and boundary compliance. Use whenever code needs to be shared across apps, someone says "extract this", "shared component/service/util", or app-or-lib-decision concluded "lib".
---

# Skill: add-shared-lib

## Preconditions
- Confirm no existing lib covers this: `npx nx show projects --type lib` + grep tsconfig.base.json paths. If a candidate exists, propose extending it instead (report and stop).

## Inputs (BLOCKED if missing)
- `scope`: `shared` or a domain name (2+ apps using domain logic → domain scope)
- `type`: `ui` | `util` | `data-access` | `feature` (definitions in docs/manifesto.md R3)
- `name`, Jira ID

## Steps
1. Generate:
   `npx nx g @nx/angular:library libs/<scope>/<name> --standalone --unit-test-runner=jest --importPath=@org/<scope>-<name>`
   (For pure TS utils with no Angular: `@nx/js:library` with the same conventions.)
2. Tag: `["type:<type>", "scope:<scope>"]`.
3. Verify the dependency direction is legal for this type (architecture-rules constraint table). If the intended consumers would violate it, BLOCKED with the conflict spelled out.
4. Barrel discipline: everything public exits via `src/index.ts`; keep internals unexported.
5. No package.json inside the lib. Libs are source-built and versioned by commit — never add build/publish targets.
6. If extracting existing code from an app: move code, update imports to the new alias, run `nx affected -t test lint` and include the output in the report.
7. Commit: `feat(<scope>-<name>): create <type> lib [<JIRA-ID>]`.

## Verification
- `npx nx test <project>` + `npx nx lint <project>` green.
- `npx nx affected -t test lint` green if code was moved.
- Illegal-import smoke check: boundaries lint still enforced.

## Report
Project name, import path, tags, consumers updated, affected results.
