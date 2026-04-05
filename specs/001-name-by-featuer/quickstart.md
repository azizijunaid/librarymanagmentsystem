# Quickstart: Library Management System

**Branch**: `001-name-by-featuer` | **Updated**: 2026-04-02

---

## Prerequisites

| Tool | Version |
|------|---------|
| Node.js | 20 LTS or 22 LTS |
| npm | 11+ |
| Angular CLI | 21.x (`npm install -g @angular/cli@21`) |

---

## Install & Run

```bash
# Clone the repo (if not already)
git clone <repo-url>
cd libraryManagmentSystem

# Install dependencies
npm install

# Start the dev server
npm start
# → http://localhost:4200
```

---

## Test Accounts

| Role | Email | Password |
|------|-------|----------|
| Borrower | borrower@lib.com | password123 |
| Librarian | librarian@lib.com | admin123 |

---

## Application Routes

| URL | Description | Who |
|-----|-------------|-----|
| `/auth/login` | Sign in | All |
| `/auth/signup` | Register as borrower | Unauthenticated |
| `/books` | Browse book catalog | Authenticated |
| `/books/:id` | Book details + borrow | Authenticated |
| `/borrower` | My borrowed books | Borrower |
| `/borrower/summary/:id` | Read book summary | Borrower |
| `/librarian` | Manage book catalog (CRUD) | Librarian only |

---

## Development Workflow

```bash
# Run unit tests (watch mode)
npm test

# Build for production
npm run build

# Lint
npm run lint
```

---

## Key Source Locations

| What | Where |
|------|-------|
| TypeScript models | `src/app/models/` |
| Services (auth, book, borrow) | `src/app/services/` |
| Route guards | `src/app/guards/` |
| Feature modules | `src/app/{auth,books,borrower,librarian}/` |
| Global styles (Tailwind entry) | `src/styles.scss` |
| Tailwind config | `tailwind.config.js` |

---

## Architecture in 30 seconds

1. **Auth**: `AuthService` validates against a seeded mock user list, stores `{ userId, role, token }` in `localStorage`, and exposes `currentUser$: Observable<User|null>`.
2. **Books**: `BookService` holds a `BehaviorSubject<Book[]>` seeded with 10 mock books. All CRUD mutates this subject.
3. **Guards**: `AuthGuard` → redirect to `/auth/login` if not logged in. `LibrarianGuard` → redirect to `/books` if role ≠ `'librarian'`.
4. **Components**: Inject services, subscribe via `async` pipe, call service methods on user actions.

---

## Adding a Real Backend Later

1. Replace `AuthService` implementation with `HttpClient` calls — interface stays the same (`IAuthService` in `specs/.../contracts/services.ts`).
2. Replace `BookService` mock with HTTP endpoints — same `IBookService` interface.
3. Remove `localStorage` token storage; switch to `HttpOnly` cookies or real JWT handling.
4. No component changes required if service interfaces are preserved.
