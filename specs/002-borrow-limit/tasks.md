# Tasks: Borrow Limit Enforcement

**Input**: Design documents from `/specs/002-borrow-limit/`  
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅, quickstart.md ✅  
**Branch**: `002-borrow-limit`  
**Date**: 2026-04-02

**Tests**: Not requested in spec — no test tasks generated.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup

**Purpose**: Confirm working branch and environment — no new files or project initialization needed (existing Angular 21.2 project).

- [x] T001 Confirm active branch is `002-borrow-limit` and `ng serve` starts without errors

**Checkpoint**: Dev server running — implementation can begin.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Export the limit constant, extend the error union, and expose the reactive count observable. All three user stories depend on these.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T002 Export `BORROW_LIMIT = 3` constant at module scope in `src/app/services/book.service.ts` (add `export const BORROW_LIMIT = 3;` before the `@Injectable` decorator)
- [x] T003 Add `'BORROW_LIMIT_REACHED'` to the `BookError` code union in `src/app/services/book.service.ts` (extend the existing `| 'MAX_RENEWALS'` line)
- [x] T004 [P] Add `getActiveBorrowCount$(userId: string): Observable<number>` method to `src/app/services/borrow.service.ts` — derives from `bookService.borrowedBooks$`, filters `r.userId === userId && !r.returnDate`, maps to `.length`

**Checkpoint**: Foundation ready — T002/T003 provide the constant and error type; T004 provides the reactive count stream. User story phases can now begin.

---

## Phase 3: User Story 1 — Block Borrow When Limit Reached (Priority: P1) 🎯 MVP

**Goal**: The system prevents a borrower from acquiring more than 3 active borrows. The prevention fires at the service layer (not just the UI) and the Borrow button is visually disabled when the limit is reached.

**Independent Test**: Log in as `borrower@lib.com`, borrow 3 books, then attempt to borrow a 4th. The Borrow button on all remaining books must be disabled and no 4th borrow record must be created.

### Implementation for User Story 1

- [x] T005 [US1] Add borrow-limit guard to `borrowBook()` in `src/app/services/book.service.ts`: after the `ALREADY_BORROWED` check, count active borrows for `userId` via `this.borrowedSubject.getValue().filter(r => r.userId === userId && !r.returnDate).length`; if count `>= BORROW_LIMIT` throw `new BookError('Borrow limit reached. You can have at most 3 active borrows.', 'BORROW_LIMIT_REACHED')` (depends on T002, T003)
- [x] T006 [P] [US1] Subscribe to `borrowService.getActiveBorrowCount$(currentUser.id)` via `async` pipe in `src/app/books/book-details/book-details.component.ts`; expose `atLimit$` observable; bind `[disabled]="(atLimit$ | async)"` and `[attr.aria-disabled]="(atLimit$ | async)"` on the Borrow button (depends on T004)
- [x] T007 [P] [US1] Subscribe to `borrowService.getActiveBorrowCount$(currentUser.id)` via `async` pipe in `src/app/books/book-list/book-list.component.ts`; expose `atLimit$` observable; bind `[disabled]="(atLimit$ | async)"` on each Borrow button in the book card (depends on T004; parallel with T006 — different file)
- [x] T008 [US1] Handle `BORROW_LIMIT_REACHED` error code in `src/app/books/book-details/book-details.component.ts` `borrowBook()` catch block: if `err instanceof BookError && err.code === 'BORROW_LIMIT_REACHED'` set `errorMessage` to `"You have reached the 3-book borrow limit. Return a book to borrow another."` (depends on T006, same file)

**Checkpoint**: US1 fully functional — service blocks the 4th borrow, Borrow button is disabled at the limit, error message shown on `BORROW_LIMIT_REACHED`.

---

## Phase 4: User Story 2 — Real-Time Limit Indicator (Priority: P2)

**Goal**: Borrowers always see their current borrow count ("X of 3 books borrowed") without navigating away, so they can make informed decisions before clicking Borrow.

**Independent Test**: Log in as `borrower@lib.com` with 2 active borrows. Open the Borrowed Books page — the counter reads "2 of 3 books borrowed". Borrow one more; counter updates to "3 of 3 books borrowed" without page reload.

### Implementation for User Story 2

- [x] T009 [P] [US2] Add "X of 3 books borrowed" counter to `src/app/borrower/borrowed-books/borrowed-books.component.ts`: subscribe to `borrowService.getActiveBorrowCount$(currentUser.id)` via `async` pipe; render `"{{ (count$ | async) }} of {{ BORROW_LIMIT }} books borrowed"` at the top of the component template; import `BORROW_LIMIT` from `book.service.ts` (depends on T004)
- [x] T010 [P] [US2] Add borrow count label to `src/app/books/book-details/book-details.component.ts`: reuse the `atLimit$` observable already subscribed in T006; add a count display showing `"{{ (count$ | async) }} of {{ BORROW_LIMIT }} books borrowed"` visible only when the logged-in user is a borrower; import `BORROW_LIMIT` (depends on T006)

**Checkpoint**: US2 fully functional — counter visible on Borrowed Books page and Book Detail view, updates reactively on every borrow/return.

---

## Phase 5: User Story 3 — Return a Book to Free Up a Slot (Priority: P3)

**Goal**: After returning a book, the borrower can immediately borrow again in the same session — borrow buttons re-enable reactively without page reload.

**Independent Test**: Log in as `borrower@lib.com`, borrow 3 books (buttons now disabled). Return one from Borrowed Books. Without reloading, navigate to Book Catalog — a Borrow button on an available book is now enabled and a borrow succeeds.

### Implementation for User Story 3

- [x] T011 [US3] Verify that `src/app/books/book-list/book-list.component.ts` re-enables Borrow buttons reactively after a return: open the component and confirm the `async` pipe binding from T007 is on the component-level `atLimit$` stream (not a one-time snapshot); if the component uses `ngOnInit` to subscribe manually instead of `async` pipe, refactor to use `async` pipe so the stream stays live
- [x] T012 [P] [US3] Verify that `src/app/books/book-details/book-details.component.ts` correctly reflects the updated count after returning a book and navigating back: confirm the `async` pipe from T006 auto-unsubscribes on `ngOnDestroy` and re-subscribes on re-entry; no stale `atLimit` state should persist across navigation

**Checkpoint**: US3 fully functional — the complete return-then-borrow cycle works within a single session without a page reload.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Accessibility and manual end-to-end validation.

- [x] T013 [P] Add `title="You have reached the 3-book borrow limit"` to the disabled Borrow button in `src/app/books/book-details/book-details.component.ts` so sighted users have a tooltip explaining the disabled state
- [x] T014 [P] Add `title="Borrow limit reached (3/3)"` to each disabled Borrow button in `src/app/books/book-list/book-list.component.ts`
- [x] T015 Run the manual validation steps from `specs/002-borrow-limit/quickstart.md`: borrow 3 books → verify all Borrow buttons disabled → verify counter shows "3 of 3" → return 1 → verify counter updates to "2 of 3" → verify Borrow button re-enables → borrow again to confirm

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 — **BLOCKS all user stories**
- **Phase 3 (US1)**: Depends on Phase 2 (T002 → T005; T003 → T005; T004 → T006, T007)
- **Phase 4 (US2)**: Depends on Phase 2 (T004 → T009) and Phase 3 (T006 → T010)
- **Phase 5 (US3)**: Depends on Phase 3 (T007 → T011; T006 → T012)
- **Phase 6 (Polish)**: Depends on all user story phases complete

### User Story Dependencies

- **US1 (P1)**: Depends on Foundational (T002, T003, T004)
- **US2 (P2)**: Depends on Foundational (T004) and US1 (T006 for book-details label)
- **US3 (P3)**: Depends on US1 (T006, T007 — verifying their reactive binding is live)

### Within Each User Story

- T006 and T007 can run in parallel (different files)
- T009 and T010 can run in parallel (different files)
- T011 and T012 can run in parallel (different files)
- T013 and T014 can run in parallel (different files)

---

## Parallel Example: Phase 2 (Foundational)

```text
# T002 and T003 are in the same file — sequential:
Task T002: Export BORROW_LIMIT in book.service.ts
Task T003: Add BORROW_LIMIT_REACHED to BookError union in book.service.ts

# T004 is a different file — parallel with T002+T003:
Task T004: Add getActiveBorrowCount$ to borrow.service.ts
```

## Parallel Example: Phase 3 (US1)

```text
# T006 and T007 are different files — launch together:
Task T006: Disable Borrow button in book-details.component.ts
Task T007: Disable Borrow buttons in book-list.component.ts

# T008 depends on T006 (same file) — after T006:
Task T008: Handle BORROW_LIMIT_REACHED error in book-details.component.ts
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001)
2. Complete Phase 2: Foundational (T002 → T003 → T004)
3. Complete Phase 3: User Story 1 (T005 → T006 ‖ T007 → T008)
4. **STOP and VALIDATE**: Borrow 3 books, confirm 4th is blocked, button is disabled
5. Demo/review — this is the core safety constraint delivered

### Incremental Delivery

1. MVP (Phase 1–3): Core borrow limit enforcement
2. Add Phase 4 (US2): Borrowers can see their count at a glance
3. Add Phase 5 (US3): Verify return-then-reborrow reactive flow
4. Polish (Phase 6): Accessibility tooltip + full end-to-end validation

---

## Notes

- No new files, modules, or entities are introduced — all changes are additive edits to 5 existing files
- `BORROW_LIMIT` constant should be imported (not re-declared) in components that display "of 3" labels
- The `async` pipe handles subscription lifecycle; avoid manual `subscribe()` calls in these components
- `BookService.borrowBook()` guard uses synchronous `getValue()` — safe for in-memory store; must be revisited if a real backend is added
- Commit after each checkpoint (end of Phase 2, end of each user story phase)

---

## Task Count Summary

| Phase | Tasks | Parallelizable |
|---|---|---|
| Phase 1: Setup | 1 | 0 |
| Phase 2: Foundational | 3 | 1 (T004 ‖ T002+T003) |
| Phase 3: US1 (P1) | 4 | 2 (T006 ‖ T007) |
| Phase 4: US2 (P2) | 2 | 2 (T009 ‖ T010) |
| Phase 5: US3 (P3) | 2 | 2 (T011 ‖ T012) |
| Phase 6: Polish | 3 | 2 (T013 ‖ T014) |
| **Total** | **15** | **9** |
