import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { Observable, of, Subscription, map } from 'rxjs';
import { NgIf, NgFor, NgClass, AsyncPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookService, BORROW_LIMIT } from '../../services/book.service';
import { BorrowService } from '../../services/borrow.service';
import { AuthService } from '../../services/auth.service';
import { Book, BookCategory } from '../../models/book.model';

@Component({
  selector: 'app-book-list',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, FormsModule, AsyncPipe, RouterLink],
  template: `
    <div class="container mx-auto px-4 py-8">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Available Books</h1>
        <p class="text-gray-600">Browse our collection of books available for borrowing</p>
      </div>

      <div *ngIf="atLimit$ | async" class="mb-6 rounded-md bg-amber-50 border border-amber-200 p-4"
           role="status" aria-live="polite">
        <p class="text-sm text-amber-800 font-medium">
          You have reached the {{ BORROW_LIMIT }}-book borrow limit. Return a book from
          <a routerLink="/borrower" class="underline">My Borrowed Books</a> to borrow another.
        </p>
      </div>

      <div class="mb-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div class="relative w-full sm:w-1/3">
          <input
            type="text"
            placeholder="Search books..."
            class="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            [(ngModel)]="searchTerm"
            (ngModelChange)="filterBooks()"
            aria-label="Search books">
          <svg class="absolute left-3 top-2.5 h-5 w-5 text-gray-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fill-rule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clip-rule="evenodd" />
          </svg>
        </div>

        <div>
          <label for="categoryFilter" class="sr-only">Filter by category</label>
          <select
            id="categoryFilter"
            class="rounded-lg border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            [(ngModel)]="selectedCategory"
            (ngModelChange)="filterBooks()">
            <option value="">All Categories</option>
            <option *ngFor="let category of categories" [value]="category">{{ category }}</option>
          </select>
        </div>
      </div>

      <!-- Loading state -->
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <div *ngIf="!isLoading" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div
          *ngFor="let book of filteredBooks; trackBy: trackById"
          class="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow duration-300">
          <!-- Cover placeholder -->
          <div class="h-4 w-full" [ngClass]="book.coverColor || 'bg-indigo-400'"></div>
          <div class="p-6">
            <div class="flex justify-between items-start">
              <div class="flex-1 min-w-0 mr-2">
                <h3 class="text-xl font-semibold text-gray-900 truncate">{{ book.title }}</h3>
                <p class="text-gray-600 mt-1">by {{ book.author }}</p>
              </div>
              <span
                class="flex-shrink-0 inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                [ngClass]="book.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'">
                {{ book.isAvailable ? 'Available' : 'Borrowed' }}
              </span>
            </div>

            <p class="mt-3 text-gray-700 line-clamp-2">{{ book.description }}</p>

            <div class="mt-4 flex justify-between items-center">
              <div class="text-sm text-gray-500">
                <span>{{ book.pageCount }} pages</span>
                <span class="mx-2">•</span>
                <span>{{ book.category }}</span>
              </div>
              <button
                (click)="viewDetails(book.id)"
                class="text-indigo-600 hover:text-indigo-900 font-medium text-sm">
                View Details
              </button>
            </div>
          </div>
        </div>
      </div>

      <div *ngIf="!isLoading && filteredBooks.length === 0" class="text-center py-12">
        <p class="text-gray-500 text-lg">No books found matching your criteria</p>
      </div>
    </div>
  `,
  styles: [`
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class BookListComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  filteredBooks: Book[] = [];
  searchTerm = '';
  selectedCategory = '';
  isLoading = true;
  categories: BookCategory[] = ['Fiction', 'Non-Fiction', 'Science', 'History', 'Biography', 'Mystery', 'Romance', 'Technology'];
  readonly BORROW_LIMIT = BORROW_LIMIT;

  atLimit$: Observable<boolean> = of(false);

  private sub!: Subscription;

  constructor(
    private bookService: BookService,
    private borrowService: BorrowService,
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user?.role === 'borrower') {
      this.atLimit$ = this.borrowService.getActiveBorrowCount$(user.id).pipe(
        map(c => c >= BORROW_LIMIT)
      );
    }

    this.sub = this.bookService.getBooks().subscribe(books => {
      this.books = books;
      this.isLoading = false;
      this.filterBooks();
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  trackById(_index: number, book: Book): string {
    return book.id;
  }

  filterBooks(): void {
    this.filteredBooks = this.books.filter(book => {
      const search = this.searchTerm.toLowerCase();
      const matchesSearch =
        !search ||
        book.title.toLowerCase().includes(search) ||
        book.author.toLowerCase().includes(search);
      const matchesCategory = !this.selectedCategory || book.category === this.selectedCategory;
      return matchesSearch && matchesCategory;
    });
  }

  viewDetails(bookId: string): void {
    this.router.navigate(['/books', bookId]);
  }
}
