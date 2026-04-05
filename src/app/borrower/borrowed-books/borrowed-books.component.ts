import { Component, OnInit, OnDestroy } from '@angular/core';
import { Router } from '@angular/router';
import { combineLatest, Observable, of, Subscription } from 'rxjs';
import { NgIf, NgFor, NgClass, AsyncPipe } from '@angular/common';
import { BorrowService } from '../../services/borrow.service';
import { BookService, BookError, BORROW_LIMIT } from '../../services/book.service';
import { AuthService } from '../../services/auth.service';
import { BorrowedBook } from '../../models/book.model';

interface BorrowedBookView {
  record: BorrowedBook;
  title: string;
  author: string;
  coverColor: string;
  isOverdue: boolean;
}

@Component({
  selector: 'app-borrowed-books',
  standalone: true,
  imports: [NgIf, NgFor, NgClass, AsyncPipe],
  template: `
    <div class="container mx-auto px-4 py-8">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">My Borrowed Books</h1>
        <p class="text-gray-600">Books you currently have checked out</p>
      </div>

      <div *ngIf="!isLoading" class="mb-4 inline-flex items-center gap-2 text-sm text-gray-600 font-medium bg-gray-100 rounded-full px-4 py-1.5">
        <span>{{ activeBorrowCount$ | async }} of {{ BORROW_LIMIT }} books borrowed</span>
      </div>

      <!-- Loading -->
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <!-- Error -->
      <div *ngIf="errorMessage" class="mb-4 rounded-md bg-red-50 p-3">
        <p class="text-sm text-red-700">{{ errorMessage }}</p>
      </div>

      <!-- Empty state -->
      <div *ngIf="!isLoading && borrowedViews.length === 0" class="text-center py-16 bg-white rounded-lg shadow-sm">
        <svg class="mx-auto h-12 w-12 text-gray-300 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
        </svg>
        <p class="text-gray-500 text-lg">You have no borrowed books.</p>
        <button (click)="router.navigate(['/books'])" class="mt-4 text-indigo-600 hover:underline font-medium">Browse the catalog</button>
      </div>

      <!-- Book list -->
      <div *ngIf="!isLoading && borrowedViews.length > 0" class="space-y-4">
        <div
          *ngFor="let view of borrowedViews; trackBy: trackById"
          class="bg-white rounded-lg shadow-md overflow-hidden flex">
          <div class="w-3 flex-shrink-0" [ngClass]="view.coverColor || 'bg-indigo-400'"></div>
          <div class="flex-1 p-6">
            <div class="flex justify-between items-start">
              <div>
                <h3 class="text-xl font-semibold text-gray-900">{{ view.title }}</h3>
                <p class="text-gray-600">by {{ view.author }}</p>
              </div>
              <span
                class="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium"
                [ngClass]="view.isOverdue ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'">
                {{ view.isOverdue ? 'Overdue' : 'Active' }}
              </span>
            </div>

            <div class="mt-3 text-sm text-gray-500 flex gap-6">
              <span><span class="font-medium">Borrowed:</span> {{ view.record.borrowDate }}</span>
              <span><span class="font-medium">Due:</span> {{ view.record.dueDate }}</span>
              <span><span class="font-medium">Renewals:</span> {{ view.record.renewalCount }}/2</span>
            </div>

            <div class="mt-4 flex gap-3">
              <button
                (click)="readSummary(view.record.bookId)"
                class="bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-md text-sm transition-colors">
                Read Summary
              </button>
              <button
                (click)="renewBook(view.record.id)"
                [disabled]="view.record.renewalCount >= 2 || processingId === view.record.id"
                class="border border-indigo-300 text-indigo-600 hover:bg-indigo-50 font-medium px-4 py-2 rounded-md text-sm transition-colors disabled:opacity-50">
                Renew
              </button>
              <button
                (click)="returnBook(view.record.id)"
                [disabled]="processingId === view.record.id"
                class="border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium px-4 py-2 rounded-md text-sm transition-colors disabled:opacity-50">
                {{ processingId === view.record.id ? 'Processing...' : 'Return' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class BorrowedBooksComponent implements OnInit, OnDestroy {
  borrowedViews: BorrowedBookView[] = [];
  isLoading = true;
  errorMessage = '';
  processingId = '';
  readonly BORROW_LIMIT = BORROW_LIMIT;

  activeBorrowCount$: Observable<number> = of(0);

  private sub!: Subscription;

  constructor(
    private borrowService: BorrowService,
    private bookService: BookService,
    private authService: AuthService,
    public router: Router
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (!user) return;

    this.activeBorrowCount$ = this.borrowService.getActiveBorrowCount$(user.id);

    this.sub = combineLatest([
      this.borrowService.getBorrowedBooks(user.id),
      this.bookService.getBooks(),
    ]).subscribe(([records, books]) => {
      const today = new Date().toISOString().split('T')[0];
      this.borrowedViews = records.map(record => {
        const book = books.find(b => b.id === record.bookId);
        return {
          record,
          title: book?.title ?? 'Unknown',
          author: book?.author ?? '',
          coverColor: book?.coverColor ?? 'bg-indigo-400',
          isOverdue: record.dueDate < today,
        };
      });
      this.isLoading = false;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  trackById(_index: number, view: BorrowedBookView): string {
    return view.record.id;
  }

  async returnBook(recordId: string): Promise<void> {
    this.processingId = recordId;
    this.errorMessage = '';
    try {
      await this.bookService.returnBook(recordId);
    } catch (err) {
      this.errorMessage = err instanceof BookError ? err.message : 'Could not return book.';
    } finally {
      this.processingId = '';
    }
  }

  async renewBook(recordId: string): Promise<void> {
    this.processingId = recordId;
    this.errorMessage = '';
    try {
      await this.borrowService.renewBook(recordId);
    } catch (err) {
      this.errorMessage = err instanceof BookError ? err.message : 'Could not renew book.';
    } finally {
      this.processingId = '';
    }
  }

  readSummary(bookId: string): void {
    this.router.navigate(['/borrower/summary', bookId]);
  }
}
