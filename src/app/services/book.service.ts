import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, map } from 'rxjs';
import { Book, BookCategory, BookFormPayload, BorrowedBook } from '../models/book.model';

export const BORROW_LIMIT = 3;

export class BookError extends Error {
  constructor(
    message: string,
    public readonly code:
      | 'NOT_FOUND'
      | 'ALREADY_BORROWED'
      | 'HAS_ACTIVE_BORROWS'
      | 'MAX_RENEWALS'
      | 'BORROW_LIMIT_REACHED'
  ) {
    super(message);
    this.name = 'BookError';
  }
}

const SEED_BOOKS: Book[] = [
  {
    id: 'b1', title: 'The Great Gatsby', author: 'F. Scott Fitzgerald',
    isbn: '9780743273565', pageCount: 180, category: 'Fiction',
    publicationDate: '1925-04-10', publisher: 'Scribner', isAvailable: true,
    description: 'A classic American novel set in the summer of 1922, following the mysterious millionaire Jay Gatsby and his obsession with Daisy Buchanan.',
    summary: 'Jay Gatsby throws lavish parties hoping to reunite with his lost love Daisy Buchanan. Narrated by Nick Carraway, the novel explores themes of wealth, class, and the American Dream, culminating in tragedy as Gatsby\'s illusions collapse.',
    coverColor: 'bg-yellow-400',
  },
  {
    id: 'b2', title: 'To Kill a Mockingbird', author: 'Harper Lee',
    isbn: '9780061935466', pageCount: 376, category: 'Fiction',
    publicationDate: '1960-07-11', publisher: 'J. B. Lippincott & Co.', isAvailable: true,
    description: 'A gripping tale of racial inequality and the loss of innocence set in the American South during the 1930s.',
    summary: 'Told through the eyes of young Scout Finch, the story follows her father Atticus, a lawyer who defends a Black man falsely accused of rape. The novel addresses themes of racial injustice, moral growth, and compassion in a deeply divided society.',
    coverColor: 'bg-blue-400',
  },
  {
    id: 'b3', title: '1984', author: 'George Orwell',
    isbn: '9780451524935', pageCount: 328, category: 'Fiction',
    publicationDate: '1949-06-08', publisher: 'Secker & Warburg', isAvailable: true,
    description: 'A dystopian novel about totalitarianism, surveillance, and the destruction of individual thought.',
    summary: 'Winston Smith lives under the all-seeing eye of Big Brother in Oceania. He secretly rebels by keeping a diary and falling in love, but the Party\'s reach is absolute. The novel is a stark warning about propaganda, censorship, and the fragility of truth.',
    coverColor: 'bg-gray-600',
  },
  {
    id: 'b4', title: 'Pride and Prejudice', author: 'Jane Austen',
    isbn: '9780141439518', pageCount: 432, category: 'Romance',
    publicationDate: '1813-01-28', publisher: 'T. Egerton', isAvailable: true,
    description: 'A romantic novel critiquing the British landed gentry at the end of the 18th century.',
    summary: 'Elizabeth Bennet navigates issues of marriage, morality, and social standing while sparring with the proud Mr. Darcy. A witty exploration of how first impressions can deceive, and how love can overcome class prejudice.',
    coverColor: 'bg-pink-400',
  },
  {
    id: 'b5', title: 'Sapiens', author: 'Yuval Noah Harari',
    isbn: '9780062316097', pageCount: 464, category: 'Non-Fiction',
    publicationDate: '2011-01-01', publisher: 'Harper', isAvailable: true,
    description: 'A brief history of humankind from the Stone Age to the present.',
    summary: 'Harari traces the history of Homo sapiens across three revolutions: the Cognitive Revolution (language and imagination), the Agricultural Revolution (settled societies), and the Scientific Revolution (modern technology and empire). Challenges readers to rethink what makes us human.',
    coverColor: 'bg-orange-400',
  },
  {
    id: 'b6', title: 'The Art of War', author: 'Sun Tzu',
    isbn: '9781590302255', pageCount: 273, category: 'History',
    publicationDate: '0500-01-01', publisher: 'Various', isAvailable: true,
    description: 'An ancient Chinese military treatise on strategy and tactics.',
    summary: 'Thirteen chapters covering military strategy, tactics, and philosophy. Central theme: winning without fighting through superior knowledge and preparation. Widely applied beyond warfare to business, sports, and personal development.',
    coverColor: 'bg-red-600',
  },
  {
    id: 'b7', title: 'A Brief History of Time', author: 'Stephen Hawking',
    isbn: '9780553380163', pageCount: 212, category: 'Science',
    publicationDate: '1988-04-01', publisher: 'Bantam Books', isAvailable: true,
    description: 'An exploration of cosmology, black holes, and the nature of time.',
    summary: 'Hawking explains the Big Bang, black holes, light cones, and the search for a unified theory of physics — all without requiring advanced mathematics. A landmark popularisation of theoretical physics that brought cosmology to a mainstream audience.',
    coverColor: 'bg-indigo-500',
  },
  {
    id: 'b8', title: 'Steve Jobs', author: 'Walter Isaacson',
    isbn: '9781451648539', pageCount: 656, category: 'Biography',
    publicationDate: '2011-10-24', publisher: 'Simon & Schuster', isAvailable: true,
    description: 'The authorised biography of Apple co-founder Steve Jobs.',
    summary: 'Based on 40+ interviews with Jobs and 100+ with family, friends, and colleagues, this biography chronicles his visionary brilliance, mercurial temperament, and relentless pursuit of perfection. Covers Apple, Pixar, and his return from exile to transform multiple industries.',
    coverColor: 'bg-gray-400',
  },
  {
    id: 'b9', title: 'Gone Girl', author: 'Gillian Flynn',
    isbn: '9780307588371', pageCount: 422, category: 'Mystery',
    publicationDate: '2012-06-05', publisher: 'Crown', isAvailable: true,
    description: 'A psychological thriller about a marriage that turns sinister.',
    summary: 'On their fifth anniversary, Amy Dunne disappears and husband Nick becomes the prime suspect. Told in dual perspectives — Nick\'s present account and Amy\'s past diary entries — the story unravels layers of deception, manipulation, and dark obsession.',
    coverColor: 'bg-purple-600',
  },
  {
    id: 'b10', title: 'Clean Code', author: 'Robert C. Martin',
    isbn: '9780132350884', pageCount: 431, category: 'Technology',
    publicationDate: '2008-08-01', publisher: 'Prentice Hall', isAvailable: true,
    description: 'A handbook of agile software craftsmanship.',
    summary: 'Martin presents principles, patterns, and practices for writing clean, readable, and maintainable code. Covers naming, functions, comments, formatting, error handling, and testing through case studies and refactoring examples in Java.',
    coverColor: 'bg-green-500',
  },
];

@Injectable({ providedIn: 'root' })
export class BookService {
  private booksSubject = new BehaviorSubject<Book[]>([...SEED_BOOKS]);
  private borrowedSubject = new BehaviorSubject<BorrowedBook[]>([]);

  books$: Observable<Book[]> = this.booksSubject.asObservable();
  borrowedBooks$: Observable<BorrowedBook[]> = this.borrowedSubject.asObservable();

  getBooks(): Observable<Book[]> {
    return this.books$;
  }

  getBook(bookId: string): Observable<Book> {
    return this.books$.pipe(
      map(books => {
        const book = books.find(b => b.id === bookId);
        if (!book) throw new BookError(`Book ${bookId} not found`, 'NOT_FOUND');
        return book;
      })
    );
  }

  async borrowBook(bookId: string, userId: string): Promise<BorrowedBook> {
    const books = this.booksSubject.getValue();
    const book = books.find(b => b.id === bookId);
    if (!book) throw new BookError('Book not found', 'NOT_FOUND');
    if (!book.isAvailable) throw new BookError('Book is already borrowed', 'ALREADY_BORROWED');

    const activeCount = this.borrowedSubject.getValue().filter(r => r.userId === userId && !r.returnDate).length;
    if (activeCount >= BORROW_LIMIT) {
      throw new BookError(`Borrow limit reached. You can have at most ${BORROW_LIMIT} active borrows.`, 'BORROW_LIMIT_REACHED');
    }

    const borrowDate = new Date();
    const dueDate = new Date(borrowDate);
    dueDate.setDate(dueDate.getDate() + 14);

    const record: BorrowedBook = {
      id: `br${Date.now()}`,
      userId,
      bookId,
      borrowDate: borrowDate.toISOString().split('T')[0],
      dueDate: dueDate.toISOString().split('T')[0],
      renewalCount: 0,
    };

    this.booksSubject.next(books.map(b => b.id === bookId ? { ...b, isAvailable: false } : b));
    this.borrowedSubject.next([...this.borrowedSubject.getValue(), record]);
    return record;
  }

  async returnBook(borrowRecordId: string): Promise<void> {
    const records = this.borrowedSubject.getValue();
    const record = records.find(r => r.id === borrowRecordId);
    if (!record) throw new BookError('Borrow record not found', 'NOT_FOUND');

    const today = new Date().toISOString().split('T')[0];
    this.borrowedSubject.next(
      records.map(r => r.id === borrowRecordId ? { ...r, returnDate: today } : r)
    );

    const books = this.booksSubject.getValue();
    this.booksSubject.next(
      books.map(b => b.id === record.bookId ? { ...b, isAvailable: true } : b)
    );
  }

  async renewBook(borrowRecordId: string): Promise<BorrowedBook> {
    const records = this.borrowedSubject.getValue();
    const record = records.find(r => r.id === borrowRecordId);
    if (!record) throw new BookError('Borrow record not found', 'NOT_FOUND');
    if (record.renewalCount >= 2) throw new BookError('Maximum renewals reached', 'MAX_RENEWALS');

    const newDue = new Date(record.dueDate);
    newDue.setDate(newDue.getDate() + 14);
    const updated = { ...record, dueDate: newDue.toISOString().split('T')[0], renewalCount: record.renewalCount + 1 };
    this.borrowedSubject.next(records.map(r => r.id === borrowRecordId ? updated : r));
    return updated;
  }

  // Librarian CRUD
  async addBook(payload: BookFormPayload): Promise<Book> {
    const newBook: Book = {
      ...payload,
      id: `b${Date.now()}`,
      isAvailable: true,
      coverColor: 'bg-teal-400',
    };
    this.booksSubject.next([...this.booksSubject.getValue(), newBook]);
    return newBook;
  }

  async updateBook(bookId: string, payload: Partial<BookFormPayload>): Promise<Book> {
    const books = this.booksSubject.getValue();
    const book = books.find(b => b.id === bookId);
    if (!book) throw new BookError('Book not found', 'NOT_FOUND');
    const updated = { ...book, ...payload };
    this.booksSubject.next(books.map(b => b.id === bookId ? updated : b));
    return updated;
  }

  async deleteBook(bookId: string): Promise<void> {
    const active = this.borrowedSubject.getValue().filter(r => r.bookId === bookId && !r.returnDate);
    if (active.length > 0) throw new BookError('Book has active borrows', 'HAS_ACTIVE_BORROWS');
    this.booksSubject.next(this.booksSubject.getValue().filter(b => b.id !== bookId));
  }
}
