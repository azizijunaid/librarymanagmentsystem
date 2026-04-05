import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, of, Subscription } from 'rxjs';
import { map } from 'rxjs';
import { NgIf, NgClass, AsyncPipe } from '@angular/common';
import { BookService, BookError, BORROW_LIMIT } from '../../services/book.service';
import { BorrowService } from '../../services/borrow.service';
import { AuthService } from '../../services/auth.service';
import { Book } from '../../models/book.model';
import { User } from '../../models/user.model';

@Component({
  selector: 'app-book-details',
  standalone: true,
  imports: [NgIf, NgClass, AsyncPipe],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-3xl">
      <!-- Loading -->
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <!-- Not found -->
      <div *ngIf="!isLoading && !book" class="text-center py-12">
        <p class="text-gray-500 text-lg">Book not found.</p>
        <button (click)="goBack()" class="mt-4 text-indigo-600 hover:underline">Back to catalog</button>
      </div>

      <!-- Book detail -->
      <div *ngIf="!isLoading && book" class="bg-white rounded-lg shadow-lg overflow-hidden">
        <div class="h-4 w-full" [ngClass]="book.coverColor || 'bg-indigo-400'"></div>
        <div class="p-8">
          <div class="flex justify-between items-start mb-4">
            <div>
              <h1 class="text-3xl font-bold text-gray-900">{{ book.title }}</h1>
              <p class="text-xl text-gray-600 mt-1">by {{ book.author }}</p>
            </div>
            <span
              class="inline-flex items-center px-4 py-1.5 rounded-full text-sm font-semibold"
              [ngClass]="book.isAvailable ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'">
              {{ book.isAvailable ? 'Available' : 'Borrowed' }}
            </span>
          </div>

          <div class="grid grid-cols-2 gap-4 my-6 text-sm text-gray-600 border-t border-b border-gray-100 py-4">
            <div><span class="font-medium">ISBN:</span> {{ book.isbn }}</div>
            <div><span class="font-medium">Pages:</span> {{ book.pageCount }}</div>
            <div><span class="font-medium">Category:</span> {{ book.category }}</div>
            <div><span class="font-medium">Publisher:</span> {{ book.publisher }}</div>
            <div><span class="font-medium">Published:</span> {{ book.publicationDate }}</div>
          </div>

          <p class="text-gray-700 leading-relaxed mb-6">{{ book.description }}</p>

          <div *ngIf="errorMessage" class="mb-4 rounded-md bg-red-50 p-3">
            <p class="text-sm text-red-700">{{ errorMessage }}</p>
          </div>

          <div *ngIf="borrowSuccess" class="mb-4 rounded-md bg-green-50 p-3">
            <p class="text-sm text-green-700">Book borrowed successfully! Due in 14 days.</p>
          </div>

          <div class="flex flex-col gap-3">
            <p *ngIf="currentUser?.role === 'borrower'" class="text-sm text-gray-500">
              {{ activeBorrowCount$ | async }} of {{ BORROW_LIMIT }} books borrowed
            </p>

            <div class="flex gap-3">
              <button
                *ngIf="currentUser?.role === 'borrower' && book.isAvailable"
                (click)="borrowBook()"
                [disabled]="isBorrowing || (atLimit$ | async)"
                [attr.aria-disabled]="isBorrowing || (atLimit$ | async)"
                [title]="(atLimit$ | async) ? 'You have reached the ' + BORROW_LIMIT + '-book borrow limit' : ''"
                class="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2 rounded-md disabled:opacity-50 transition-colors">
                {{ isBorrowing ? 'Borrowing...' : 'Borrow Book' }}
              </button>

              <button
                (click)="goBack()"
                class="border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium px-6 py-2 rounded-md transition-colors">
                Back to Catalog
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class BookDetailsComponent implements OnInit, OnDestroy {
  book: Book | null = null;
  currentUser: User | null = null;
  isLoading = true;
  isBorrowing = false;
  errorMessage = '';
  borrowSuccess = false;
  readonly BORROW_LIMIT = BORROW_LIMIT;

  atLimit$: Observable<boolean> = of(false);
  activeBorrowCount$: Observable<number> = of(0);

  private subs: Subscription[] = [];

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookService: BookService,
    private borrowService: BorrowService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();

    if (this.currentUser?.role === 'borrower') {
      this.activeBorrowCount$ = this.borrowService.getActiveBorrowCount$(this.currentUser.id);
      this.atLimit$ = this.activeBorrowCount$.pipe(map(c => c >= BORROW_LIMIT));
    }

    const id = this.route.snapshot.paramMap.get('id') ?? '';
    const sub = this.bookService.getBook(id).subscribe({
      next: book => { this.book = book; this.isLoading = false; },
      error: () => { this.book = null; this.isLoading = false; },
    });
    this.subs.push(sub);
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  async borrowBook(): Promise<void> {
    if (!this.book || !this.currentUser) return;
    this.isBorrowing = true;
    this.errorMessage = '';
    this.borrowSuccess = false;
    try {
      await this.bookService.borrowBook(this.book.id, this.currentUser.id);
      this.borrowSuccess = true;
    } catch (err) {
      if (err instanceof BookError && err.code === 'BORROW_LIMIT_REACHED') {
        this.errorMessage = `You have reached the ${BORROW_LIMIT}-book borrow limit. Return a book to borrow another.`;
      } else {
        this.errorMessage = err instanceof BookError ? err.message : 'Could not borrow this book.';
      }
    } finally {
      this.isBorrowing = false;
    }
  }

  goBack(): void {
    this.router.navigate(['/books']);
  }
}
