import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { BorrowedBook } from '../models/book.model';
import { BookService } from './book.service';

@Injectable({ providedIn: 'root' })
export class BorrowService {
  constructor(private bookService: BookService) {}

  getBorrowedBooks(userId: string): Observable<BorrowedBook[]> {
    return this.bookService.borrowedBooks$.pipe(
      map(records => records.filter(r => r.userId === userId && !r.returnDate))
    );
  }

  getActiveBorrowCount$(userId: string): Observable<number> {
    return this.bookService.borrowedBooks$.pipe(
      map(records => records.filter(r => r.userId === userId && !r.returnDate).length)
    );
  }

  async renewBook(borrowRecordId: string): Promise<BorrowedBook> {
    return this.bookService.renewBook(borrowRecordId);
  }
}
