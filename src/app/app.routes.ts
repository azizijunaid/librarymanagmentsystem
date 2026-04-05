import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { librarianGuard } from './guards/librarian.guard';

export const routes: Routes = [
  { path: '', redirectTo: '/books', pathMatch: 'full' },
  {
    path: 'auth',
    children: [
      { path: '', redirectTo: 'login', pathMatch: 'full' },
      {
        path: 'login',
        loadComponent: () =>
          import('./auth/login/login.component').then(m => m.LoginComponent),
      },
      {
        path: 'signup',
        loadComponent: () =>
          import('./auth/signup/signup.component').then(m => m.SignupComponent),
      },
    ],
  },
  {
    path: 'books',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./books/book-list/book-list.component').then(m => m.BookListComponent),
      },
      {
        path: ':id',
        loadComponent: () =>
          import('./books/book-details/book-details.component').then(m => m.BookDetailsComponent),
      },
    ],
  },
  {
    path: 'borrower',
    canActivate: [authGuard],
    children: [
      {
        path: '',
        loadComponent: () =>
          import('./borrower/borrowed-books/borrowed-books.component').then(m => m.BorrowedBooksComponent),
      },
      {
        path: 'summary/:id',
        loadComponent: () =>
          import('./borrower/book-summary/book-summary.component').then(m => m.BookSummaryComponent),
      },
    ],
  },
  {
    path: 'librarian',
    canActivate: [authGuard, librarianGuard],
    loadComponent: () =>
      import('./librarian/book-crud/book-crud.component').then(m => m.BookCrudComponent),
  },
  { path: '**', redirectTo: '/books' },
];
