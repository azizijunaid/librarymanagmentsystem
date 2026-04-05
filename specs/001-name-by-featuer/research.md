# Research: Library Management System (001-name-by-featuer)

All clarifications resolved based on existing codebase inspection and spec review.

---

## Language / Version

- **Decision**: TypeScript 5.9 with Angular 21.2
- **Rationale**: Already scaffolded in the repo (`package.json` confirms `@angular/core: ^21.2.0`, `typescript: ~5.9.2`). No migration cost.
- **Alternatives considered**: React 18, Vue 3 — excluded by spec constraint.

---

## Primary Framework / Dependencies

- **Decision**: Angular 21 (NgModule-based, lazy-loaded feature modules) + Tailwind CSS 3.4
- **Rationale**: `app.module.ts` and feature modules (`auth.module.ts`, `books.module.ts`, etc.) are already in place. Tailwind is configured via `tailwind.config.js`.
- **Alternatives considered**: Standalone components (Angular 17+) — the existing code uses NgModules; migrating mid-feature adds churn with no gain.
- **Additional libs confirmed**: `@angular/forms` (ReactiveFormsModule), `@angular/router`, `rxjs ~7.8`, `HttpClientModule`.

---

## Storage / Backend

- **Decision**: In-memory mock services + `localStorage` for session persistence (no real backend in scope for this sprint).
- **Rationale**: Spec assumption: "Backend API will be developed separately." All existing components use hardcoded arrays. Services will use `BehaviorSubject`-backed stores and `localStorage` for auth tokens/role.
- **Alternatives considered**: JSON Server, Firebase — out of scope per spec.
- **Future path**: Services are coded against interfaces; replacing mock implementation with real HTTP calls requires changing only the service layer.

---

## Testing

- **Decision**: Karma + Jasmine for unit/component tests (`ng test`); no E2E framework added in this sprint.
- **Rationale**: Angular CLI default; no additional tooling install required. E2E (Cypress/Playwright) deferred to a later sprint per spec's "out of scope" list for current deliverable.
- **Alternatives considered**: Jest (requires Angular builder swap), Vitest (not yet stable for Angular 21 NgModules).

---

## Performance Goals

- **Decision**: Page load < 3 s on 4G; route navigation < 500 ms; book list renders < 200 ms for ≤ 1 000 items.
- **Rationale**: Taken directly from spec NFRs. Achieved via lazy-loaded modules (already wired), `trackBy` in `*ngFor`, and OnPush change detection where feasible.

---

## Constraints

- **Decision**: Angular 21, Tailwind 3, TypeScript strict mode, WCAG 2.1 AA, Chrome/Firefox/Safari/Edge support.
- **Rationale**: Spec constraints + existing `tsconfig` (assumed strict; to be verified on first build).

---

## Scale / Scope

- **Decision**: Demo/classroom scale — up to 100 concurrent borrowers, library of ≤ 1 000 books, single librarian account.
- **Rationale**: Spec success criterion: "handles at least 100 simultaneous users." No server-side pagination needed for mock data; client-side filtering is sufficient.

---

## Architecture Pattern

- **Decision**: Feature-module architecture with shared services injected at root (`providedIn: 'root'`).
- **Rationale**: Existing scaffolding uses NgModules. Three domain modules: `AuthModule`, `BooksModule` (shared browsing), `BorrowerModule`, `LibrarianModule`. Services live in `src/app/services/`; models in `src/app/models/`.
- **Alternatives considered**: Micro-frontend, monorepo with Nx — over-engineered for current scale.

---

## Auth Strategy

- **Decision**: Simulated JWT-style auth using `localStorage` (role + fake token). `AuthGuard` blocks route access; `AuthService` exposes `currentUser$` observable.
- **Rationale**: No real backend. Keeps the contract identical to a future real JWT flow; swap is a service-layer change only.
- **Alternatives considered**: Cookie session, in-memory only (lost on refresh) — localStorage gives persistence without backend dependency.
