import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { NgIf, NgFor, NgClass } from '@angular/common';
import { BookService, BookError } from '../../services/book.service';
import { Book, BookCategory, BookFormPayload } from '../../models/book.model';

@Component({
  selector: 'app-book-crud',
  standalone: true,
  imports: [ReactiveFormsModule, NgIf, NgFor, NgClass],
  template: `
    <div class="container mx-auto px-4 py-8">
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">Library Management</h1>
        <p class="text-gray-600">Manage the library's book collection</p>
      </div>

      <div class="flex flex-col lg:flex-row gap-8">
        <!-- Form panel -->
        <div class="lg:w-1/3">
          <div class="bg-white rounded-lg shadow p-6 sticky top-4">
            <h2 class="text-xl font-semibold text-gray-900 mb-4">
              {{ selectedBook ? 'Edit Book' : 'Add New Book' }}
            </h2>

            <div *ngIf="formError" class="mb-4 rounded-md bg-red-50 p-3">
              <p class="text-sm text-red-700">{{ formError }}</p>
            </div>
            <div *ngIf="formSuccess" class="mb-4 rounded-md bg-green-50 p-3">
              <p class="text-sm text-green-700">{{ formSuccess }}</p>
            </div>

            <form [formGroup]="bookForm" (ngSubmit)="onSubmit()" class="space-y-4">
              <div>
                <label for="title" class="block text-sm font-medium text-gray-700 mb-1">Title *</label>
                <input type="text" id="title" formControlName="title"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter book title">
                <p *ngIf="bookForm.get('title')?.invalid && bookForm.get('title')?.touched" class="text-xs text-red-600 mt-1">Title is required.</p>
              </div>

              <div>
                <label for="author" class="block text-sm font-medium text-gray-700 mb-1">Author *</label>
                <input type="text" id="author" formControlName="author"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Enter author name">
                <p *ngIf="bookForm.get('author')?.invalid && bookForm.get('author')?.touched" class="text-xs text-red-600 mt-1">Author is required.</p>
              </div>

              <div>
                <label for="isbn" class="block text-sm font-medium text-gray-700 mb-1">ISBN *</label>
                <input type="text" id="isbn" formControlName="isbn"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="13-digit ISBN">
                <p *ngIf="bookForm.get('isbn')?.invalid && bookForm.get('isbn')?.touched" class="text-xs text-red-600 mt-1">Valid 13-digit ISBN required.</p>
              </div>

              <div>
                <label for="pageCount" class="block text-sm font-medium text-gray-700 mb-1">Pages *</label>
                <input type="number" id="pageCount" formControlName="pageCount" min="1"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Number of pages">
              </div>

              <div>
                <label for="category" class="block text-sm font-medium text-gray-700 mb-1">Category *</label>
                <select id="category" formControlName="category"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
                  <option value="">Select category</option>
                  <option *ngFor="let cat of categories" [value]="cat">{{ cat }}</option>
                </select>
              </div>

              <div>
                <label for="publisher" class="block text-sm font-medium text-gray-700 mb-1">Publisher *</label>
                <input type="text" id="publisher" formControlName="publisher"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Publisher name">
              </div>

              <div>
                <label for="publicationDate" class="block text-sm font-medium text-gray-700 mb-1">Publication Date *</label>
                <input type="date" id="publicationDate" formControlName="publicationDate"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent">
              </div>

              <div>
                <label for="description" class="block text-sm font-medium text-gray-700 mb-1">Description *</label>
                <textarea id="description" formControlName="description" rows="3"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Short description"></textarea>
              </div>

              <div>
                <label for="summary" class="block text-sm font-medium text-gray-700 mb-1">Summary *</label>
                <textarea id="summary" formControlName="summary" rows="4"
                  class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="Detailed summary for borrowers"></textarea>
              </div>

              <div class="flex gap-3 pt-2">
                <button type="submit"
                  [disabled]="bookForm.invalid || isSubmitting"
                  class="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold py-2 px-4 rounded-md disabled:opacity-50 transition-colors">
                  {{ isSubmitting ? 'Saving...' : (selectedBook ? 'Update Book' : 'Add Book') }}
                </button>
                <button *ngIf="selectedBook" type="button" (click)="cancelEdit()"
                  class="border border-gray-300 text-gray-700 hover:bg-gray-50 font-medium py-2 px-4 rounded-md transition-colors">
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Book list panel -->
        <div class="flex-1">
          <div class="flex justify-between items-center mb-4">
            <h2 class="text-xl font-semibold text-gray-900">All Books ({{ books.length }})</h2>
          </div>

          <!-- Loading -->
          <div *ngIf="isLoading" class="flex justify-center py-12">
            <div class="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>

          <div *ngIf="!isLoading && books.length === 0" class="text-center py-12 bg-white rounded-lg shadow-sm">
            <p class="text-gray-500">No books in the library yet. Add one using the form.</p>
          </div>

          <div *ngIf="!isLoading" class="space-y-3">
            <div *ngFor="let book of books; trackBy: trackById"
              class="bg-white rounded-lg shadow p-4 flex items-center gap-4"
              [ngClass]="{'ring-2 ring-indigo-500': selectedBook?.id === book.id}">
              <div class="w-3 h-16 rounded-sm flex-shrink-0" [ngClass]="book.coverColor || 'bg-indigo-400'"></div>
              <div class="flex-1 min-w-0">
                <h3 class="font-semibold text-gray-900 truncate">{{ book.title }}</h3>
                <p class="text-sm text-gray-600">{{ book.author }} • {{ book.category }}</p>
                <span
                  class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1"
                  [ngClass]="book.isAvailable ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'">
                  {{ book.isAvailable ? 'Available' : 'Borrowed' }}
                </span>
              </div>
              <div class="flex gap-2 flex-shrink-0">
                <button (click)="editBook(book)" aria-label="Edit book"
                  class="text-indigo-600 hover:text-indigo-800 font-medium text-sm px-3 py-1.5 border border-indigo-200 rounded hover:bg-indigo-50 transition-colors">
                  Edit
                </button>
                <button (click)="deleteBook(book)" aria-label="Delete book"
                  class="text-red-600 hover:text-red-800 font-medium text-sm px-3 py-1.5 border border-red-200 rounded hover:bg-red-50 transition-colors">
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: []
})
export class BookCrudComponent implements OnInit, OnDestroy {
  books: Book[] = [];
  selectedBook: Book | null = null;
  bookForm: FormGroup;
  isLoading = true;
  isSubmitting = false;
  formError = '';
  formSuccess = '';
  categories: BookCategory[] = ['Fiction', 'Non-Fiction', 'Science', 'History', 'Biography', 'Mystery', 'Romance', 'Technology'];

  private sub!: Subscription;

  constructor(private fb: FormBuilder, private bookService: BookService) {
    this.bookForm = this.fb.group({
      title: ['', [Validators.required, Validators.maxLength(200)]],
      author: ['', [Validators.required, Validators.maxLength(200)]],
      isbn: ['', [Validators.required, Validators.pattern(/^\d{13}$/)]],
      pageCount: [null, [Validators.required, Validators.min(1)]],
      category: ['', Validators.required],
      publisher: ['', Validators.required],
      publicationDate: ['', Validators.required],
      description: ['', Validators.required],
      summary: ['', Validators.required],
    });
  }

  ngOnInit(): void {
    this.sub = this.bookService.getBooks().subscribe(books => {
      this.books = books;
      this.isLoading = false;
    });
  }

  ngOnDestroy(): void {
    this.sub?.unsubscribe();
  }

  trackById(_index: number, book: Book): string {
    return book.id;
  }

  editBook(book: Book): void {
    this.selectedBook = book;
    this.formError = '';
    this.formSuccess = '';
    this.bookForm.patchValue({
      title: book.title,
      author: book.author,
      isbn: book.isbn,
      pageCount: book.pageCount,
      category: book.category,
      publisher: book.publisher,
      publicationDate: book.publicationDate,
      description: book.description,
      summary: book.summary,
    });
  }

  cancelEdit(): void {
    this.selectedBook = null;
    this.bookForm.reset();
    this.formError = '';
    this.formSuccess = '';
  }

  async onSubmit(): Promise<void> {
    if (this.bookForm.invalid) return;
    this.isSubmitting = true;
    this.formError = '';
    this.formSuccess = '';
    const payload = this.bookForm.value as BookFormPayload;
    try {
      if (this.selectedBook) {
        await this.bookService.updateBook(this.selectedBook.id, payload);
        this.formSuccess = 'Book updated successfully.';
        this.selectedBook = null;
      } else {
        await this.bookService.addBook(payload);
        this.formSuccess = 'Book added successfully.';
      }
      this.bookForm.reset();
    } catch (err) {
      this.formError = err instanceof BookError ? err.message : 'Operation failed.';
    } finally {
      this.isSubmitting = false;
    }
  }

  async deleteBook(book: Book): Promise<void> {
    if (!confirm(`Delete "${book.title}"? This cannot be undone.`)) return;
    this.formError = '';
    try {
      await this.bookService.deleteBook(book.id);
    } catch (err) {
      this.formError = err instanceof BookError ? err.message : 'Could not delete book.';
    }
  }
}
