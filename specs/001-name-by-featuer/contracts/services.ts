/**
 * Service Interface Contracts — Library Management System
 * Feature: 001-name-by-featuer | Date: 2026-04-02
 *
 * These interfaces define the public API surface for each service.
 * Mock implementations live in src/app/services/.
 * Replacing mocks with real HTTP calls requires only changing the implementing class.
 */

import { Observable } from 'rxjs';
import {
  AuthCredentials,
  Book,
  BookFormPayload,
  BorrowedBook,
  SignupPayload,
  User,
} from '../../../src/app/models/user.model'; // adjust relative path as needed

// ---------------------------------------------------------------------------
// Auth Service Contract
// ---------------------------------------------------------------------------

export interface IAuthService {
  /** Emits the currently authenticated user, or null if not logged in. */
  currentUser$: Observable<User | null>;

  /** Emits true while a user is authenticated. */
  isLoggedIn$: Observable<boolean>;

  /**
   * Authenticate a user with email + password + role.
   * Resolves with the User on success; rejects with an error message on failure.
   */
  login(credentials: AuthCredentials): Promise<User>;

  /**
   * Register a new borrower account.
   * Rejects if email already exists or passwords do not match.
   */
  signup(payload: SignupPayload): Promise<User>;

  /** Clear session and emit null on currentUser$. */
  logout(): void;

  /**
   * Return the currently authenticated user synchronously (from localStorage).
   * Returns null if no session exists.
   */
  getCurrentUser(): User | null;
}

// ---------------------------------------------------------------------------
// Book Service Contract
// ---------------------------------------------------------------------------

export interface IBookService {
  /** Emits the full list of books (all roles). */
  books$: Observable<Book[]>;

  /** Retrieve all books. Returns the same observable as books$. */
  getBooks(): Observable<Book[]>;

  /**
   * Retrieve a single book by ID.
   * Throws/rejects if no book with that ID exists.
   */
  getBook(bookId: string): Observable<Book>;

  /**
   * Mark a book as borrowed (set isAvailable = false).
   * Creates a BorrowedBook record for the given user.
   * Rejects if book is already unavailable.
   */
  borrowBook(bookId: string, userId: string): Promise<BorrowedBook>;

  /**
   * Mark a book as returned (set isAvailable = true).
   * Sets BorrowedBook.returnDate to today.
   * Rejects if no active borrow record found.
   */
  returnBook(borrowRecordId: string): Promise<void>;

  // --- Librarian-only operations ---

  /**
   * Add a new book to the catalog.
   * Assigns a generated UUID; sets isAvailable = true.
   */
  addBook(payload: BookFormPayload): Promise<Book>;

  /**
   * Update an existing book's metadata.
   * Rejects if no book with that ID exists.
   */
  updateBook(bookId: string, payload: Partial<BookFormPayload>): Promise<Book>;

  /**
   * Remove a book from the catalog.
   * Rejects if the book currently has active borrows.
   */
  deleteBook(bookId: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Borrow Service Contract  (borrower-scoped view)
// ---------------------------------------------------------------------------

export interface IBorrowService {
  /**
   * Get all active (not yet returned) borrowed books for a specific user.
   */
  getBorrowedBooks(userId: string): Observable<BorrowedBook[]>;

  /**
   * Renew a borrowed book (extend due date by 14 days).
   * Rejects if renewal count >= 2.
   */
  renewBook(borrowRecordId: string): Promise<BorrowedBook>;
}

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

export class AuthError extends Error {
  constructor(
    message: string,
    public readonly code: 'INVALID_CREDENTIALS' | 'EMAIL_EXISTS' | 'PASSWORD_MISMATCH'
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

export class BookError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'ALREADY_BORROWED' | 'HAS_ACTIVE_BORROWS' | 'MAX_RENEWALS'
  ) {
    super(message);
    this.name = 'BookError';
  }
}
