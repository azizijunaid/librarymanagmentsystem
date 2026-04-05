export type BookCategory =
  | 'Fiction'
  | 'Non-Fiction'
  | 'Science'
  | 'History'
  | 'Biography'
  | 'Mystery'
  | 'Romance'
  | 'Technology';

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  pageCount: number;
  description: string;
  category: BookCategory;
  publicationDate: string;
  publisher: string;
  isAvailable: boolean;
  summary: string;
  coverColor?: string;
}

export interface BorrowedBook {
  id: string;
  userId: string;
  bookId: string;
  borrowDate: string;
  dueDate: string;
  returnDate?: string;
  renewalCount: number;
}

export interface BookFormPayload {
  title: string;
  author: string;
  isbn: string;
  pageCount: number;
  description: string;
  category: BookCategory;
  publicationDate: string;
  publisher: string;
  summary: string;
}
