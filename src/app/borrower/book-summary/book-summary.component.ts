import { Component, OnInit, OnDestroy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { NgIf, NgClass } from '@angular/common';
import { BookService } from '../../services/book.service';
import { Book } from '../../models/book.model';

@Component({
  selector: 'app-book-summary',
  standalone: true,
  imports: [NgIf, NgClass],
  template: `
    <div class="container mx-auto px-4 py-8 max-w-2xl">
      <!-- Loading -->
      <div *ngIf="isLoading" class="flex justify-center py-12">
        <div class="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
      </div>

      <!-- Not found -->
      <div *ngIf="!isLoading && !book" class="text-center py-12">
        <p class="text-gray-500 text-lg">Book not found.</p>
        <button (click)="goBack()" class="mt-4 text-indigo-600 hover:underline">Back to my books</button>
      </div>

      <!-- Summary -->
      <div *ngIf="!isLoading && book">
        <div class="mb-6">
          <button (click)="goBack()" class="flex items-center text-indigo-600 hover:text-indigo-800 text-sm font-medium">
            <svg class="w-4 h-4 mr-1" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
            </svg>
            Back to My Books
          </button>
        </div>

        <div class="bg-white rounded-lg shadow-lg overflow-hidden">
          <div class="h-4 w-full" [ngClass]="book.coverColor || 'bg-indigo-400'"></div>
          <div class="p-8">
            <div class="mb-6">
              <span class="inline-block bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1 rounded-full uppercase tracking-wide mb-3">Summary</span>
              <h1 class="text-2xl font-bold text-gray-900">{{ book.title }}</h1>
              <p class="text-gray-600 mt-1">by {{ book.author }}</p>
            </div>

            <div class="border-t border-gray-100 pt-6">
              <p class="text-gray-800 leading-relaxed text-base whitespace-pre-line">{{ book.summary }}</p>
            </div>

            <div class="mt-8 pt-4 border-t border-gray-100 text-sm text-gray-500 flex gap-6">
              <span>{{ book.pageCount }} pages</span>
              <span>{{ book.category }}</span>
              <span>{{ book.publisher }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class BookSummaryComponent implements OnInit, OnDestroy {
  book: Book | null = null;
  isLoading = true;

  private sub!: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private bookService: BookService
  ) {}

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.sub = this.bookService.getBook(id).subscribe({
      next: book => { this.book = book; this.isLoading = false; },
      error: () => { this.book = null; this.isLoading = false; },
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  goBack(): void {
    this.router.navigate(['/borrower']);
  }
}
