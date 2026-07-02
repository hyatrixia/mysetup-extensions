# Architecture Rules (enforced)

Machine-checkable rules. The ESLint config below is the source of truth for boundaries; this file explains and extends it.

## Project tags (mandatory, set in project.json on creation)

| Project kind | tags |
|---|---|
| Host app | `type:app`, `scope:shell`, `role:host` |
| Remote app | `type:app`, `scope:<app>`, `role:remote` |
| Shared UI lib | `type:ui`, `scope:shared` |
| Shared util lib | `type:util`, `scope:shared` |
| Shared data-access lib | `type:data-access`, `scope:shared` |
| Domain lib | `type:<ui|util|data-access|feature>`, `scope:<domain>` |

## Boundary constraints (root eslint.config.mjs)

```js
'@nx/enforce-module-boundaries': ['error', {
  enforceBuildableLibDependency: true,
  allow: [],
  depConstraints: [
    // Apps may depend on libs only — never on other apps.
    { sourceTag: 'type:app', onlyDependOnLibsWithTags: ['type:feature', 'type:ui', 'type:data-access', 'type:util'] },
    { sourceTag: 'type:feature', onlyDependOnLibsWithTags: ['type:feature', 'type:ui', 'type:data-access', 'type:util'] },
    { sourceTag: 'type:ui', onlyDependOnLibsWithTags: ['type:ui', 'type:util'] },
    { sourceTag: 'type:data-access', onlyDependOnLibsWithTags: ['type:data-access', 'type:util'] },
    { sourceTag: 'type:util', onlyDependOnLibsWithTags: ['type:util'] },
    // Domain scoping: a domain lib may use shared + its own domain only.
    { sourceTag: 'scope:shared', onlyDependOnLibsWithTags: ['scope:shared'] },
  ],
}]
```

## Additional invariants

- Runtime app-to-app composition ONLY via `loadRemoteModule` in the host. Remotes never load other remotes.
- Every remote exposes exactly `./Routes`. Additional exposures require a manifesto amendment PR.
- One root `package.json`. No nested package.json in apps or libs.
- `shareAll({ singleton: true, strictVersion: true, requiredVersion: 'auto' })` in every federation.config.js. Deviations per-package go through `share()` overrides with a comment explaining why.
- Import paths: apps import libs via `@org/*` aliases from tsconfig.base.json — never relative paths crossing project roots.
