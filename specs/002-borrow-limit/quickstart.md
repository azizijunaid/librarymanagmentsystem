# Quickstart: Borrow Limit Enforcement

**Feature**: 002-borrow-limit  
**Date**: 2026-04-02

---

## Prerequisites

- Node.js 18+
- Angular CLI (`npm install -g @angular/cli`)
- Repo cloned and dependencies installed (`npm install`)

---

## Running the app

```bash
ng serve
# App available at http://localhost:4200
```

---

## Test accounts

| Role | Email | Password |
|---|---|---|
| Borrower | borrower@lib.com | password123 |
| Librarian | librarian@lib.com | admin123 |

---

## Manually testing the borrow limit

1. Log in as `borrower@lib.com`
2. Borrow 3 books from the catalog (click Borrow on any 3 available books)
3. After the 3rd borrow:
   - The "Borrow" button on all remaining books should be **disabled**
   - The button tooltip / label should indicate the limit is reached
   - The "X of 3 books borrowed" counter should read "3 of 3"
4. Attempt to borrow a 4th book via the detail view:
   - The button is disabled; no error dialog should appear (disabled prevents the call)
5. Go to Borrowed Books, return one book
6. The counter should update to "2 of 3" and the Borrow button should re-enable on book cards

---

## Files to modify (implementation guide)

| File | Change |
|---|---|
| `src/app/services/book.service.ts` | Export `BORROW_LIMIT = 3`; add `'BORROW_LIMIT_REACHED'` to `BookError`; add guard in `borrowBook()` |
| `src/app/services/borrow.service.ts` | Add `getActiveBorrowCount$(userId)` observable |
| `src/app/books/book-details/book-details.component.ts` | Subscribe to count, disable button, show error on `BORROW_LIMIT_REACHED` |
| `src/app/books/book-list/book-list.component.ts` | Subscribe to count, disable borrow buttons when at limit |
| `src/app/borrower/borrowed-books/borrowed-books.component.ts` | Show "X of 3 books borrowed" counter |

---

## Running tests (once written)

```bash
ng test --watch=false
```
