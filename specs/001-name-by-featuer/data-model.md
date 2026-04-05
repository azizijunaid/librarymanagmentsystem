# Data Model: Library Management System

**Feature**: 001-name-by-featuer | **Date**: 2026-04-02

---

## Entities

### UserRole (enum)

```typescript
export type UserRole = 'borrower' | 'librarian';
```

### User

```typescript
export interface User {
  id: string;            // UUID
  fullName: string;
  email: string;         // unique; used as login identifier
  passwordHash: string;  // bcrypt hash (mock: plain comparison in dev)
  role: UserRole;
  registrationDate: string;  // ISO 8601
  isActive: boolean;
}
```

**Validation rules**:
- `email`: required, valid email format, unique across users
- `fullName`: required, min 2 chars
- `passwordHash`: source password min 6 chars
- `role`: default `'borrower'`; only `'librarian'` set by admin seeding

**State transitions**: `isActive: false` → account disabled (future use; all new accounts start active)

---

### Book

```typescript
export interface Book {
  id: string;            // UUID
  title: string;
  author: string;
  isbn: string;          // 13-digit ISBN
  pageCount: number;
  description: string;
  category: BookCategory;
  publicationDate: string;  // ISO 8601 date (YYYY-MM-DD)
  publisher: string;
  isAvailable: boolean;  // false when all copies are borrowed
  summary: string;       // text content for summary page
  coverColor?: string;   // Tailwind bg color class for placeholder cover
}

export type BookCategory =
  | 'Fiction'
  | 'Non-Fiction'
  | 'Science'
  | 'History'
  | 'Biography'
  | 'Mystery'
  | 'Romance'
  | 'Technology';
```

**Validation rules**:
- `title`, `author`: required, max 200 chars
- `isbn`: required, must match `/^\d{13}$/`
- `pageCount`: required, integer > 0
- `category`: required, must be one of `BookCategory`
- `summary`: required for borrow flow; min 50 chars recommended

---

### BorrowedBook

```typescript
export interface BorrowedBook {
  id: string;        // UUID of borrow record
  userId: string;    // FK → User.id
  bookId: string;    // FK → Book.id
  borrowDate: string;   // ISO 8601
  dueDate: string;      // ISO 8601; borrowDate + 14 days default
  returnDate?: string;  // ISO 8601; null until returned
  renewalCount: number; // max 2 renewals allowed
}
```

**Validation rules**:
- `dueDate` = `borrowDate` + 14 days
- `renewalCount` max 2; each renewal extends `dueDate` by 14 days
- A book can only be borrowed once per user at a time (no duplicate active borrows)

**State transitions**:

```
[Available] → borrow() → [Borrowed, Book.isAvailable=false]
[Borrowed]  → return() → [Returned, Book.isAvailable=true]
[Borrowed]  → renew()  → [Borrowed, dueDate+14d, renewalCount++]
```

---

### AuthCredentials (form payload)

```typescript
export interface AuthCredentials {
  email: string;
  password: string;
  role: UserRole;
}
```

### SignupPayload (form payload)

```typescript
export interface SignupPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}
```

### BookFormPayload (librarian CRUD form)

```typescript
export interface BookFormPayload {
  title: string;
  author: string;
  isbn: string;
  pageCount: number;
  description: string;
  category: BookCategory;
  publicationDate: string;
  publisher: string;
  summary: string;
}
```

---

## Relationships

```
User (1) ──── (0..*) BorrowedBook
Book (1) ──── (0..*) BorrowedBook
```

`BorrowedBook.userId` → `User.id`
`BorrowedBook.bookId` → `Book.id`

One user may have many active borrows (one per distinct book). One book maps to at most one active `BorrowedBook` at a time (single-copy model).

---

## Seed Data

### Users (mock)

| id | fullName | email | password | role |
|----|----------|-------|----------|------|
| `u1` | Alice Reader | borrower@lib.com | password123 | borrower |
| `u2` | Bob Librarian | librarian@lib.com | admin123 | librarian |

### Books (mock — 10 books)

Seeded in `BookService` constructor covering categories: Fiction, Non-Fiction, Science, History, Biography, Mystery.
