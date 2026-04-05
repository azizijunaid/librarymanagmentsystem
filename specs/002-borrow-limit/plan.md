# Implementation Plan: Borrow Limit Enforcement

**Branch**: `002-borrow-limit` | **Date**: 2026-04-02 | **Spec**: [spec.md](./spec.md)  
**Input**: Feature specification from `/specs/002-borrow-limit/spec.md`

## Summary

Enforce a hard cap of 3 concurrent active borrows per borrower. The guard fires inside `BookService.borrowBook()` (the single authoritative write path), throws a typed `BORROW_LIMIT_REACHED` error on violation, and is surfaced reactively in the UI via a new `getActiveBorrowCount$()` observable in `BorrowService`.

---

## Technical Context

**Language/Version**: TypeScript 5.9 / Angular 21.2  
**Primary Dependencies**: RxJS 7.8, Angular Router, ReactiveFormsModule, Tailwind CSS 3.4  
**Storage**: In-memory `BehaviorSubject` stores; `localStorage` for auth session only (no backend this sprint)  
**Testing**: Angular TestBed / Jasmine (unit); no integration or E2E suite configured yet  
**Target Platform**: Web (browser, modern — Chrome, Firefox, Safari, Edge)  
**Project Type**: Web application (single Angular SPA)  
**Performance Goals**: Synchronous count check on `BehaviorSubject.getValue()` snapshot — O(n) where n = total borrow records; negligible at in-memory scale  
**Constraints**: No backend calls; all state lives in `BookService`/`BorrowService`; no persistence across page reload (acceptable for this sprint)  
**Scale/Scope**: Single-user session, in-memory mock data; ~10 seed books

---

## Constitution Check

Constitution file is an unfilled template — applying project-level standards from `CLAUDE.md` instead:

| Gate | Status | Notes |
|---|---|---|
| Smallest viable diff | PASS | 5 files touched; no new files or modules needed |
| No hardcoded secrets | PASS | No credentials; `BORROW_LIMIT` is a domain constant, not a secret |
| No unrelated refactors | PASS | Only borrow-limit logic is modified |
| Typed error codes | PASS | `BORROW_LIMIT_REACHED` added to existing `BookError` union |
| Reactive pattern (async pipe) | PASS | Count derived from existing `borrowedBooks$` stream |

No violations. Complexity Tracking section not required.

---

## Project Structure

### Documentation (this feature)

```text
specs/002-borrow-limit/
├── plan.md              ← This file
├── research.md          ← Phase 0 output ✅
├── data-model.md        ← Phase 1 output ✅
├── quickstart.md        ← Phase 1 output ✅
├── contracts/
│   └── service-contracts.md  ← Phase 1 output ✅
└── tasks.md             ← Phase 2 output (run /sp.tasks)
```

### Source Code (changed files only)

```text
src/app/
├── services/
│   ├── book.service.ts          ← Add BORROW_LIMIT, BORROW_LIMIT_REACHED, guard
│   └── borrow.service.ts        ← Add getActiveBorrowCount$()
├── books/
│   ├── book-details/
│   │   └── book-details.component.ts  ← Disable button, show count, handle error
│   └── book-list/
│       └── book-list.component.ts     ← Disable borrow buttons when at limit
└── borrower/
    └── borrowed-books/
        └── borrowed-books.component.ts  ← Show "X of 3" counter
```

**Structure Decision**: Existing Angular module/service layout. No new files, modules, or components required.

---

## Phase 0: Research — Complete

See [`research.md`](./research.md) for full analysis. Key decisions:

| Decision | Chosen |
|---|---|
| Enforcement point | `BookService.borrowBook()` (synchronous guard via `getValue()`) |
| Error signalling | New `'BORROW_LIMIT_REACHED'` code on `BookError` |
| Reactive count | `BorrowService.getActiveBorrowCount$(userId)` using `borrowedBooks$` |
| Constant | `export const BORROW_LIMIT = 3` at module scope in `book.service.ts` |
| UI binding | `async` pipe → template-local `atLimit` boolean |
| Librarian exemption | Naturally exempt (different code path) — no extra code needed |

---

## Phase 1: Design — Complete

### 1. Data model

See [`data-model.md`](./data-model.md).

- **No new entities.** `BorrowedBook` (existing) is the source of truth.
- Active borrow = `BorrowedBook` where `returnDate === undefined`.
- New exported constant: `BORROW_LIMIT = 3`.
- New `BookError` code: `'BORROW_LIMIT_REACHED'`.

### 2. Service contracts

See [`contracts/service-contracts.md`](./contracts/service-contracts.md).

**`BookService.borrowBook()` — updated guard sequence:**
1. Book not found → `NOT_FOUND`
2. Book unavailable → `ALREADY_BORROWED`
3. **Active borrows ≥ 3 → `BORROW_LIMIT_REACHED`** ← new
4. Guards pass → create record

**`BorrowService.getActiveBorrowCount$(userId)`— new:**
```typescript
getActiveBorrowCount$(userId: string): Observable<number>
// Derives from borrowedBooks$; emits on every borrow/return
```

### 3. Component changes

| Component | Change |
|---|---|
| `book-details` | Disable Borrow button when `atLimit`; show "X of 3" label; show message on `BORROW_LIMIT_REACHED` error |
| `book-list` | Disable all Borrow buttons when `atLimit` |
| `borrowed-books` | Add "X of 3 books borrowed" counter |

### 4. Error message (user-facing)

> "You have reached the 3-book borrow limit. Return a book to borrow another."

---

## Implementation sequence

Tasks to be generated by `/sp.tasks`. Recommended order:

1. `book.service.ts` — add constant, error code, guard (pure logic, testable in isolation)
2. `borrow.service.ts` — add `getActiveBorrowCount$` (derived observable, testable)
3. `borrowed-books.component.ts` — show counter (display only, lowest risk)
4. `book-list.component.ts` — disable borrow buttons reactively
5. `book-details.component.ts` — disable button + handle `BORROW_LIMIT_REACHED` error

---

## Risks and mitigations

- **Stale snapshot**: `borrowBook()` reads `borrowedSubject.getValue()` synchronously — safe for in-memory store; would require a real transaction for a backend.
- **Librarian UI**: Librarian CRUD currently has no borrow path — if a future sprint adds one, it must explicitly skip the limit check or respect it per product decision.
- **No persistence**: State resets on page reload; limit enforcement is session-scoped. Acceptable for this sprint per assumptions in spec.
