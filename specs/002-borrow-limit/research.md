# Research: Borrow Limit Enforcement

**Feature**: 002-borrow-limit  
**Branch**: `002-borrow-limit`  
**Date**: 2026-04-02  
**Status**: Complete — No NEEDS CLARIFICATION markers

---

## 1. Where borrow enforcement currently lives

**Decision**: Add the borrow-limit guard inside `BookService.borrowBook()`, which is the single authoritative write path for all borrow operations.

**Rationale**: `BookService` already owns borrow state via `borrowedSubject` (a `BehaviorSubject<BorrowedBook[]>`). The guard can read the current snapshot synchronously (`getValue()`), count active records for the `userId`, and throw before any mutation occurs. This is the same pattern used for the `ALREADY_BORROWED` and `HAS_ACTIVE_BORROWS` checks that already exist in the service.

**Alternatives considered**:
- Guard in `BorrowService` — rejected: `BorrowService` is a thin wrapper and does not currently call `borrowBook`; adding the check there would bypass the check for any direct `BookService` callers.
- Guard in the component — rejected: UI-only guards are bypassable; spec FR-001 requires enforcement at the action level.
- A separate `BorrowLimitService` — rejected: unnecessary indirection for a one-line constant check.

---

## 2. Error code for limit exceeded

**Decision**: Add `'BORROW_LIMIT_REACHED'` to the `BookError` discriminated union (`code` field) in `book.service.ts`.

**Rationale**: All borrow-related domain errors already use `BookError` with a typed `code` discriminant (`NOT_FOUND`, `ALREADY_BORROWED`, `HAS_ACTIVE_BORROWS`, `MAX_RENEWALS`). Adding `BORROW_LIMIT_REACHED` keeps the pattern consistent and allows components to pattern-match on the error code for UI messaging.

**Alternatives considered**:
- Generic `Error` — rejected: components cannot reliably distinguish domain errors from unexpected errors without a typed code.

---

## 3. Reactive count observable for UI

**Decision**: Add `getActiveBorrowCount$(userId: string): Observable<number>` to `BorrowService`.

**Rationale**: `BorrowService.getBorrowedBooks()` already derives active borrows from `borrowedBooks$`. A count observable uses the same stream and automatically updates when a borrow or return occurs, enabling the "X of 3" counter and the disabled-button state to react without manual refresh.

**Alternatives considered**:
- Derive count in each component individually — rejected: duplicated logic across `book-details`, `book-list`, and `borrowed-books` components.
- Synchronous getter — rejected: synchronous reads from `BehaviorSubject.getValue()` in templates break Angular's change detection model and do not auto-update.

---

## 4. Constant placement

**Decision**: Define `export const BORROW_LIMIT = 3` in `book.service.ts` (at module scope, exported).

**Rationale**: The constant is consumed only within `BookService` for the guard, and optionally imported by components for display labels (e.g., "X of 3"). Exporting it from the service avoids a separate constants file for a single value and keeps related logic co-located.

**Alternatives considered**:
- Hardcoded `3` inline — rejected: violates the "named constant" principle; future changes would require grep across files.
- Separate `constants.ts` — rejected: over-engineering for a single constant this sprint; explicitly out of scope per spec.

---

## 5. Disabled-button reactivity in templates

**Decision**: Use `| async` pipe bound to `getActiveBorrowCount$` in `book-details` and `book-list` components; pass the count into a template-local `atLimit` boolean to drive `[disabled]` and `[attr.aria-disabled]`.

**Rationale**: Existing components already use the `async` pipe for book observables. Using it for the count observable follows the established pattern, avoids manual subscriptions, and ensures the component unsubscribes automatically on destroy.

**Alternatives considered**:
- `combineLatest` in the component class — acceptable, but adds boilerplate for a simple derived boolean; the async-pipe approach is simpler here.
- `ChangeDetectorRef.detectChanges()` manually — rejected: unnecessary with the reactive observable approach.

---

## 6. Librarian exemption

**Decision**: The borrow-limit check applies **only inside `BookService.borrowBook()`**, which is the self-service borrow path. Librarian CRUD (add/update borrow records directly via admin) does not go through `borrowBook()` today and is therefore naturally exempt.

**Rationale**: Spec FR-006 states librarians are exempt. Current architecture already separates the paths. No additional exemption logic is required.

---

## Summary table

| Decision | Chosen Approach | Key Reason |
|---|---|---|
| Enforcement point | `BookService.borrowBook()` | Single write path, synchronous `getValue()` available |
| Error signalling | New `BORROW_LIMIT_REACHED` code on `BookError` | Consistent with existing discriminated union |
| Reactive count | `BorrowService.getActiveBorrowCount$()` | Reuses `borrowedBooks$` stream, auto-updates |
| Constant | `export const BORROW_LIMIT = 3` in `book.service.ts` | Co-located, exportable, avoids constants file |
| UI binding | `async` pipe + template-local `atLimit` | Follows existing patterns in the codebase |
| Librarian exemption | No additional code | Different code path by existing architecture |
