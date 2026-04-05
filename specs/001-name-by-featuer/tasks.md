# Tasks: Library Management System

**Input**: Design documents from `/specs/001-name-by-featuer/`
**Prerequisites**: plan.md ✅ | spec.md ✅ | research.md ✅ | data-model.md ✅ | contracts/ ✅

**Tests**: Not explicitly requested in spec — no test tasks generated. Unit tests included only in Polish phase as optional.

**Organization**: Tasks grouped by user story. Each story is independently testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no conflicting dependencies)
- **[Story]**: User story label (US1–US4)
- Paths are relative to repo root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create TypeScript models and declare directory structure. No logic yet — pure type definitions that all stories depend on.

- [x] T001 [P] Create `src/app/models/user.model.ts` with `User`, `UserRole`, `AuthCredentials`, `SignupPayload` interfaces (from data-model.md)
- [x] T002 [P] Create `src/app/models/book.model.ts` with `Book`, `BookCategory`, `BorrowedBook`, `BookFormPayload` interfaces (from data-model.md)

**Checkpoint**: All TypeScript types are defined. Zero runtime code yet.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Services, guards, and app routing. MUST be complete before any component wiring.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T003 Create `src/app/services/auth.service.ts`: `Injectable({providedIn:'root'})`, `BehaviorSubject<User|null>` for `currentUser$`, `isLoggedIn$` derived observable, `login()`, `signup()`, `logout()`, `getCurrentUser()` using `localStorage` key `lms_session`; seed 2 mock users (`borrower@lib.com/password123`, `librarian@lib.com/admin123`)
- [x] T004 Create `src/app/services/book.service.ts`: `Injectable({providedIn:'root'})`, `BehaviorSubject<Book[]>` seeded with 10 mock books covering all `BookCategory` values; `getBooks()`, `getBook(id)`, `borrowBook(bookId,userId)`, `returnBook(borrowRecordId)`, `addBook()`, `updateBook()`, `deleteBook()`; maintain separate `BehaviorSubject<BorrowedBook[]>` for borrow records
- [x] T005 Create `src/app/services/borrow.service.ts`: `Injectable({providedIn:'root'})`, inject `BookService`, expose `getBorrowedBooks(userId)` returning `Observable<BorrowedBook[]>` filtered by userId, `renewBook(borrowRecordId)` enforcing max 2 renewals
- [x] T006 Create `src/app/guards/auth.guard.ts`: implement `CanActivateFn`; read session from `AuthService.getCurrentUser()`; if null navigate to `/auth/login` and return `false`; otherwise return `true`
- [x] T007 Create `src/app/guards/librarian.guard.ts`: implement `CanActivateFn`; check `currentUser.role === 'librarian'`; if not navigate to `/books` and return `false`
- [x] T008 Update `src/app/app.module.ts`: add guards to providers array; update routes to apply `authGuard` on `/books`, `/borrower`, and `authGuard + librarianGuard` on `/librarian`; add child route `/books/:id` inside BooksModule and `/borrower/summary/:id` inside BorrowerModule

**Checkpoint**: Foundation complete — `ng build` must pass with no type errors. All routes are guarded. Services compile.

---

## Phase 3: User Story 1 — Authentication (Priority: P1) 🎯 MVP

**Goal**: Borrowers can sign up and log in; librarians can log in. Both are redirected to the correct dashboard post-login. Unauthenticated access is blocked.

**Independent Test**: Navigate to `http://localhost:4200/books` without logging in → redirected to `/auth/login`. Log in as `borrower@lib.com/password123` → redirected to `/books`. Log in as `librarian@lib.com/admin123` → redirected to `/librarian`. Sign up with a new email → redirected to `/books`.

- [x] T009 [US1] Wire `src/app/auth/login/login.component.ts` to `AuthService.login()`: inject `AuthService` and `Router`; in `onSubmit()` call `authService.login(credentials)`, on success navigate to `/librarian` if role is `'librarian'` else `/books`, on `AuthError` display inline error message below the form
- [x] T010 [US1] Wire `src/app/auth/signup/signup.component.ts` to `AuthService.signup()`: inject `AuthService` and `Router`; in `onSubmit()` call `authService.signup(payload)`, on success navigate to `/auth/login` with a success query param, on `AuthError` (EMAIL_EXISTS or PASSWORD_MISMATCH) display inline error
- [x] T011 [US1] Update `src/app/auth/auth.module.ts` routing: add routes `{ path: 'login', component: LoginComponent }` and `{ path: 'signup', component: SignupComponent }`; add redirect `{ path: '', redirectTo: 'login', pathMatch: 'full' }`
- [x] T012 [US1] Add logout button to `src/app/app.component.html` and wire to `AuthService.logout()` followed by `Router.navigate(['/auth/login'])`; show logout button only when `authService.isLoggedIn$ | async` is true

**Checkpoint**: Full auth flow works end-to-end. Guards block unauthenticated routes.

---

## Phase 4: User Story 2 — Book Discovery (Priority: P2)

**Goal**: Authenticated users can browse all books with search/filter, view book details in a dedicated route, and borrow an available book.

**Independent Test**: Log in as borrower → `/books` shows 10 books. Type in search box → list filters in real time. Click category dropdown → list filters. Click "View Details" → navigates to `/books/:id` showing full book info. Click "Borrow" on an available book → book becomes unavailable in the list.

- [x] T013 [US2] Wire `src/app/books/book-list/book-list.component.ts` to `BookService`: inject `BookService`; replace hardcoded `books` array with `bookService.getBooks()` subscription in `ngOnInit()`; fix `filterBooks()` to be triggered from `ngOnInit()` (remove broken `ngOnChanges()`); use `ngModel` with `(ngModelChange)` on search/filter inputs to call `filterBooks()`; update `viewDetails(id)` to `router.navigate(['/books', id])`
- [x] T014 [US2] Wire `src/app/books/book-details/book-details.component.ts` to `BookService`: inject `ActivatedRoute`, `BookService`, `BorrowService`, `AuthService`, `Router`; in `ngOnInit()` read `:id` param and call `bookService.getBook(id)`; display all `Book` fields; show "Borrow" button only when `book.isAvailable && currentUser.role === 'borrower'`; on borrow click call `bookService.borrowBook(bookId, userId)` and refresh view; show error on failure
- [x] T015 [P] [US2] Update `src/app/books/books.module.ts` routing: add `{ path: '', component: BookListComponent }` and `{ path: ':id', component: BookDetailsComponent }`

**Checkpoint**: Book catalog and detail pages fully functional with real service data.

---

## Phase 5: User Story 3 — Borrower Dashboard (Priority: P3)

**Goal**: Borrowers can see all their currently borrowed books with due dates, return them, and read summaries.

**Independent Test**: Borrow a book in the catalog. Navigate to `/borrower` → borrowed book appears with due date. Click "Read Summary" → navigates to `/borrower/summary/:id` showing the book's summary text. Click "Return" → book disappears from borrowed list and becomes available in the catalog.

- [x] T016 [US3] Wire `src/app/borrower/borrowed-books/borrowed-books.component.ts` to `BorrowService` and `BookService`: inject both services and `AuthService`; in `ngOnInit()` call `borrowService.getBorrowedBooks(currentUser.id)` and join with `bookService.getBook()` to display title, author, borrow date, due date; add "Return" button calling `bookService.returnBook(borrowRecord.id)` then refresh list; add "Read Summary" button navigating to `/borrower/summary/:bookId`; show empty state when no borrows exist
- [x] T017 [US3] Wire `src/app/borrower/book-summary/book-summary.component.ts`: inject `ActivatedRoute` and `BookService`; read `:id` param; call `bookService.getBook(id)` and display `book.title`, `book.author`, and `book.summary` in a clean readable layout; add back navigation to `/borrower`
- [x] T018 [P] [US3] Update `src/app/borrower/borrower.module.ts` routing: add `{ path: '', component: BorrowedBooksComponent }` and `{ path: 'summary/:id', component: BookSummaryComponent }`

**Checkpoint**: Complete borrower lifecycle works: borrow → view in dashboard → read summary → return.

---

## Phase 6: User Story 4 — Librarian Book Management (Priority: P4)

**Goal**: Librarians can create, update, and delete books from the `/librarian` dashboard.

**Independent Test**: Log in as librarian@lib.com. Navigate to `/librarian` → all 10 books listed. Fill in the "Add Book" form and submit → new book appears in list. Click "Edit" on a book → form pre-fills with existing data; submit → list updates. Click "Delete" on a book → confirmation prompt appears; confirm → book removed from list and from catalog.

- [x] T019 [US4] Wire `src/app/librarian/book-crud/book-crud.component.ts` to `BookService`: inject `BookService` and `FormBuilder`; subscribe to `bookService.getBooks()` in `ngOnInit()`; build a reactive `BookFormPayload` form with all fields and validators (title/author required, isbn 13-digit pattern, pageCount min 1); implement "Add Book" calling `bookService.addBook(payload)` on submit; implement "Edit" that pre-fills form from selected book and calls `bookService.updateBook(id, payload)` on submit; implement "Delete" showing a native `confirm()` dialog then calling `bookService.deleteBook(id)`; reset form after each operation
- [x] T020 [P] [US4] Update `src/app/librarian/librarian.module.ts` routing: add `{ path: '', component: BookCrudComponent }`; ensure `ReactiveFormsModule` is imported in the module

**Checkpoint**: Librarian CRUD fully functional. Changes to books are immediately reflected in the borrower's book catalog.

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Error handling, accessibility, shared navigation, and build verification.

- [x] T021 [P] Add a shared navigation bar to `src/app/app.component.html`: show "Books" link always; show "My Borrowed Books" link only when role is `'borrower'`; show "Manage Library" link only when role is `'librarian'`; show "Logout" button when authenticated; use Tailwind classes consistent with existing indigo color scheme
- [x] T022 [P] Add loading and empty states across all list components (`book-list`, `borrowed-books`, `book-crud`): show a Tailwind spinner div while data loads and a "No results" message when arrays are empty
- [x] T023 [P] Add `aria-label` attributes to all icon-only buttons (search icon, delete icon); ensure all form `<input>` elements have associated `<label>` elements; verify color contrast ratios meet WCAG 2.1 AA in `src/app/auth/login/login.component.ts`, `signup.component.ts`, `book-list.component.ts`, `book-crud.component.ts`
- [x] T024 [P] Add global error display: create an `ErrorService` in `src/app/services/error.service.ts` with a `BehaviorSubject<string|null>`; display error messages in `app.component.html` as a dismissible Tailwind alert banner; wire `AuthError` and `BookError` catch blocks in all components to emit via `ErrorService`
- [x] T025 Run `ng build` and resolve any TypeScript strict-mode errors across all modified files; confirm zero compilation errors
- [x] T026 [P] Update `src/app/app.routes.ts` (standalone route file) to match the routes defined in `app.module.ts` for consistency (or remove the empty file if `app.module.ts` is the sole router source)

**Checkpoint**: `ng build` succeeds. All routes are accessible. Auth flow, catalog, borrower dashboard, and librarian CRUD all work end-to-end.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately. T001 and T002 run in parallel.
- **Phase 2 (Foundational)**: Depends on Phase 1. T003–T008 run sequentially (services before guards before routing). **Blocks all user stories.**
- **Phase 3 (US1)**: Depends on Phase 2 — specifically T003 (AuthService) and T008 (routing).
- **Phase 4 (US2)**: Depends on Phase 2 — specifically T004 (BookService) and T008. Can run in parallel with Phase 3.
- **Phase 5 (US3)**: Depends on Phase 2 + Phase 4 (US2 must be complete to borrow books for testing).
- **Phase 6 (US4)**: Depends on Phase 2 — specifically T004 (BookService). Can run in parallel with Phase 3 and 4.
- **Phase 7 (Polish)**: Depends on all story phases.

### User Story Dependencies

```
Phase 1 (T001,T002)
    ↓
Phase 2 (T003→T004→T005→T006→T007→T008)
    ↓
┌───────────┬───────────┬───────────┐
Phase 3     Phase 4     Phase 6
(US1 Auth)  (US2 Books) (US4 CRUD)
    └───────────┴───────────┘
                ↓
           Phase 5 (US3 Borrower)
                ↓
           Phase 7 (Polish)
```

### Within Each User Story

- Models → Services → Guards → Routing → Components (strictly sequential)
- Within a phase, tasks marked `[P]` can run in parallel

### Parallel Opportunities

- T001 ‖ T002 (different model files)
- T015 ‖ T013+T014 can start once T004 and T008 done (T015 is just routing)
- T018 ‖ T016+T017 (routing vs component logic)
- T021 ‖ T022 ‖ T023 ‖ T024 ‖ T026 (all polish tasks touch different files)

---

## Parallel Example: Phase 2 Start

```
# Once Phase 1 (T001, T002) is done, run in sequence:
Task T003: AuthService (depends on user.model.ts from T001)
Task T004: BookService (depends on book.model.ts from T002)
Task T005: BorrowService (depends on T004)
Task T006: AuthGuard (depends on T003)
Task T007: LibrarianGuard (depends on T003)
Task T008: App routing (depends on T006, T007)
```

---

## Implementation Strategy

### MVP First (US1 + US2 only — Phases 1–4)

1. Complete Phase 1: Models
2. Complete Phase 2: Services + Guards + Routing
3. Complete Phase 3: Auth (login/signup)
4. Complete Phase 4: Book catalog + details
5. **STOP and VALIDATE**: `ng serve`, log in, browse books, borrow a book
6. Demo-ready MVP at this point

### Full Delivery (all stories — Phases 1–7)

1. MVP (above)
2. Phase 5: Borrower dashboard
3. Phase 6: Librarian CRUD
4. Phase 7: Polish + build verification

### Task Count Summary

| Phase | Tasks | Parallelizable |
|-------|-------|---------------|
| Phase 1: Setup | 2 | 2 |
| Phase 2: Foundational | 6 | 0 |
| Phase 3: US1 Auth | 4 | 0 |
| Phase 4: US2 Books | 3 | 1 |
| Phase 5: US3 Borrower | 3 | 1 |
| Phase 6: US4 Librarian | 2 | 1 |
| Phase 7: Polish | 6 | 5 |
| **Total** | **26** | **10** |

---

## Notes

- No tests generated (not requested in spec). Add with `/sp.tasks --tdd` if TDD is desired later.
- All components already have templates — tasks focus on service injection, logic, and routing only.
- `[P]` = safe to parallelize (different files, no state overlap).
- Commit after each phase checkpoint to enable easy rollback.
- Run `ng build --strict` after Phase 2 to catch type errors early.
