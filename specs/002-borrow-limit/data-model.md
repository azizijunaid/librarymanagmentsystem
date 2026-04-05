# Data Model: Borrow Limit Enforcement

**Feature**: 002-borrow-limit  
**Date**: 2026-04-02

---

## No new entities

This feature introduces no new data entities. The constraint is enforced over the **existing** `BorrowedBook` entity in `src/app/models/book.model.ts`.

---

## Existing Entity: BorrowedBook (unchanged)

```typescript
// src/app/models/book.model.ts (line 26-34) — no changes needed
export interface BorrowedBook {
  id: string;
  userId: string;       // links the record to a borrower
  bookId: string;       // links to the borrowed book
  borrowDate: string;   // ISO date string
  dueDate: string;      // ISO date string
  returnDate?: string;  // ISO date — undefined/null = ACTIVE borrow
  renewalCount: number;
}
```

**Active borrow definition** (used in all limit checks):
```
active borrow = BorrowedBook where returnDate === undefined
```

---

## New Constant: BORROW_LIMIT

```typescript
// src/app/services/book.service.ts — new export at module scope
export const BORROW_LIMIT = 3;
```

- Consumed by `BookService.borrowBook()` to guard new borrows.
- May be imported by components to render "X of 3" labels without hardcoding `3` in templates.

---

## Updated Entity: BookError (discriminant extension)

```typescript
// src/app/services/book.service.ts — add 'BORROW_LIMIT_REACHED' to union
export class BookError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'NOT_FOUND'
      | 'ALREADY_BORROWED'
      | 'HAS_ACTIVE_BORROWS'
      | 'MAX_RENEWALS'
      | 'BORROW_LIMIT_REACHED'   // ← NEW
  ) { ... }
}
```

---

## State transitions: BorrowedBook lifecycle (unchanged)

```
[No record]
    │
    ▼ borrowBook(bookId, userId)  ← limit check fires HERE
[Active]  returnDate = undefined
    │
    ▼ returnBook(borrowRecordId)
[Returned]  returnDate = ISO date string
```

The limit check reads the snapshot of `borrowedSubject` at call time and counts records where `userId === currentUser.id && returnDate === undefined`. If count >= 3, the transition to `[Active]` is blocked.

---

## Derived observable: activeBorrowCount$

Not a stored entity, but a derived stream used across multiple components:

```
BorrowService.getActiveBorrowCount$(userId)
  = borrowedBooks$.pipe(
      map(records => records.filter(r => r.userId === userId && !r.returnDate).length)
    )
```

Emits a new `number` value whenever any borrow or return occurs. Components subscribe via `async` pipe.
