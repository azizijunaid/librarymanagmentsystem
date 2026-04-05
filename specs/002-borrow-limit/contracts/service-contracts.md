# Service Contracts: Borrow Limit Enforcement

**Feature**: 002-borrow-limit  
**Date**: 2026-04-02  
**Note**: This project uses in-memory `BehaviorSubject` stores — no HTTP API. Contracts describe TypeScript service interfaces.

---

## Modified: BookService

### `borrowBook(bookId, userId)` — updated

```typescript
// src/app/services/book.service.ts
async borrowBook(bookId: string, userId: string): Promise<BorrowedBook>
```

**Guard sequence** (in order):
1. Book not found → throws `BookError('Book not found', 'NOT_FOUND')`
2. Book not available → throws `BookError('Book is already borrowed', 'ALREADY_BORROWED')`
3. **NEW** Active borrow count ≥ `BORROW_LIMIT` → throws `BookError('Borrow limit reached. You can have at most 3 active borrows.', 'BORROW_LIMIT_REACHED')`
4. All guards pass → creates and returns `BorrowedBook` record

**Success**: Returns `BorrowedBook` with `returnDate = undefined`.  
**Side effects**: Marks book `isAvailable = false`; appends record to `borrowedSubject`.

---

## New: BorrowService

### `getActiveBorrowCount$(userId)` — new

```typescript
// src/app/services/borrow.service.ts
getActiveBorrowCount$(userId: string): Observable<number>
```

**Returns**: An observable that emits the current number of active borrows (no `returnDate`) for the given user. Emits a new value any time a borrow or return occurs.

**Implementation**:
```typescript
getActiveBorrowCount$(userId: string): Observable<number> {
  return this.bookService.borrowedBooks$.pipe(
    map(records => records.filter(r => r.userId === userId && !r.returnDate).length)
  );
}
```

**Usage**: Components subscribe via `async` pipe to derive:
- `atLimit` boolean: `count >= BORROW_LIMIT`
- Display label: `"${count} of ${BORROW_LIMIT} books borrowed"`

---

## Component interface changes

### BookDetailsComponent

| Before | After |
|---|---|
| Borrow button always enabled (conditional on `book.isAvailable`) | Borrow button also disabled when `activeBorrowCount >= BORROW_LIMIT` |
| No borrow count shown | Shows "X of 3 books borrowed" when user is a borrower |
| Generic error on borrow failure | Shows specific message on `BORROW_LIMIT_REACHED` error |

### BookListComponent

| Before | After |
|---|---|
| Borrow button enabled for all available books | Borrow button disabled for all available books when limit is reached |
| No count indicator | May show count badge (optional — see quickstart) |

### BorrowedBooksComponent

| Before | After |
|---|---|
| Lists active borrows only | Lists active borrows + shows "X of 3 books borrowed" counter at top |

---

## Error handling contract

Components that call `bookService.borrowBook()` MUST handle `BORROW_LIMIT_REACHED`:

```typescript
try {
  await this.bookService.borrowBook(bookId, userId);
} catch (err) {
  if (err instanceof BookError) {
    switch (err.code) {
      case 'BORROW_LIMIT_REACHED':
        this.errorMessage = `You have reached the ${BORROW_LIMIT}-book borrow limit. Return a book to borrow another.`;
        break;
      case 'ALREADY_BORROWED':
        this.errorMessage = 'This book is not available.';
        break;
      // ... existing cases
    }
  }
}
```

---

## Constant export

```typescript
// src/app/services/book.service.ts
export const BORROW_LIMIT = 3;
```

Import in components that need to display the limit value:
```typescript
import { BORROW_LIMIT } from '../../services/book.service';
```
