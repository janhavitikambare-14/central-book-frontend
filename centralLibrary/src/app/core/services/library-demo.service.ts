
import { Injectable } from '@angular/core';

export interface LibraryBook {
  id: number;
  title: string;
  author: string;
  category: string;
  isbn: string;
  availableCopies: number;
  totalCopies: number;
  cover: string;
}

export interface BookRequest {
  id: number;
  studentName: string;
  mobileNumber: string;
  bookId: number;
  bookTitle: string;
  requestDate: string;
  status: 'Pending' | 'Approved' | 'Rejected' | 'Issued';
}

export interface IssuedBook {
  id: number;
  studentName: string;
  mobileNumber: string;
  bookId: number;
  bookTitle: string;
  issueDate: string;
  returnDate: string;
  status: 'Issued' | 'Return Requested' | 'Returned' | 'Overdue';
}

@Injectable({
  providedIn: 'root'
})
export class LibraryDemoService {

  private readonly BOOKS_KEY = 'jspm_library_books';
  private readonly REQUESTS_KEY = 'jspm_library_requests';
  private readonly ISSUED_KEY = 'jspm_library_issued';
  private readonly HISTORY_KEY = 'jspm_library_history';

  constructor() {
    this.initializeData();
  }

  private initializeData(): void {
    if (!localStorage.getItem(this.BOOKS_KEY)) {
      const books: LibraryBook[] = [
        {
          id: 1,
          title: 'Java Programming',
          author: 'E. Balagurusamy',
          category: 'Programming',
          isbn: '9789353162341',
          availableCopies: 8,
          totalCopies: 10,
          cover: '📘'
        },
        {
          id: 2,
          title: 'Database Management Systems',
          author: 'Raghu Ramakrishnan',
          category: 'Database',
          isbn: '9780072465631',
          availableCopies: 5,
          totalCopies: 7,
          cover: '📗'
        },
        {
          id: 3,
          title: 'Computer Networks',
          author: 'Andrew S. Tanenbaum',
          category: 'Networking',
          isbn: '9780132126953',
          availableCopies: 4,
          totalCopies: 6,
          cover: '📙'
        },
        {
          id: 4,
          title: 'Python Programming',
          author: 'John Zelle',
          category: 'Programming',
          isbn: '9781590282755',
          availableCopies: 0,
          totalCopies: 5,
          cover: '📕'
        },
        {
          id: 5,
          title: 'Software Engineering',
          author: 'Ian Sommerville',
          category: 'Software',
          isbn: '9780137035151',
          availableCopies: 3,
          totalCopies: 5,
          cover: '📓'
        },
        {
          id: 6,
          title: 'Operating System Concepts',
          author: 'Abraham Silberschatz',
          category: 'Operating System',
          isbn: '9781119456339',
          availableCopies: 6,
          totalCopies: 8,
          cover: '📔'
        }
      ];

      this.save(this.BOOKS_KEY, books);
    }

    if (!localStorage.getItem(this.REQUESTS_KEY)) {
      this.save(this.REQUESTS_KEY, []);
    }

    if (!localStorage.getItem(this.ISSUED_KEY)) {
      this.save(this.ISSUED_KEY, []);
    }

    if (!localStorage.getItem(this.HISTORY_KEY)) {
      this.save(this.HISTORY_KEY, []);
    }
  }

  private save<T>(key: string, value: T): void {
    localStorage.setItem(key, JSON.stringify(value));
  }

  private read<T>(key: string): T {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) as T : [] as T;
  }

  getBooks(): LibraryBook[] {
    return this.read<LibraryBook[]>(this.BOOKS_KEY);
  }

  getRequests(): BookRequest[] {
    return this.read<BookRequest[]>(this.REQUESTS_KEY);
  }

  getIssuedBooks(): IssuedBook[] {
    return this.read<IssuedBook[]>(this.ISSUED_KEY);
  }

  getHistory(): IssuedBook[] {
    return this.read<IssuedBook[]>(this.HISTORY_KEY);
  }

  addBook(book: Omit<LibraryBook, 'id'>): void {
    const books = this.getBooks();

    books.push({
      ...book,
      id: Date.now()
    });

    this.save(this.BOOKS_KEY, books);
  }

  deleteBook(id: number): void {
    this.save(
      this.BOOKS_KEY,
      this.getBooks().filter(book => book.id !== id)
    );
  }

  requestBook(
    studentName: string,
    mobileNumber: string,
    bookId: number
  ): { success: boolean; message: string } {

    const books = this.getBooks();
    const book = books.find(item => item.id === bookId);

    if (!book || book.availableCopies <= 0) {
      return {
        success: false,
        message: 'This book is currently unavailable.'
      };
    }

    const requests = this.getRequests();

    const alreadyRequested = requests.some(request =>
      request.bookId === bookId &&
      request.mobileNumber === mobileNumber &&
      ['Pending', 'Approved', 'Issued'].includes(request.status)
    );

    const alreadyIssued = this.getIssuedBooks().some(item =>
      item.bookId === bookId &&
      item.mobileNumber === mobileNumber &&
      item.status !== 'Returned'
    );

    if (alreadyRequested || alreadyIssued) {
      return {
        success: false,
        message: 'You already have an active request for this book.'
      };
    }

    requests.unshift({
      id: Date.now(),
      studentName,
      mobileNumber,
      bookId,
      bookTitle: book.title,
      requestDate: new Date().toLocaleDateString('en-IN'),
      status: 'Pending'
    });

    this.save(this.REQUESTS_KEY, requests);

    return {
      success: true,
      message: 'Book request sent to librarian successfully.'
    };
  }

  approveRequest(id: number): boolean {
    const requests = this.getRequests();
    const request = requests.find(item => item.id === id);

    if (!request || request.status !== 'Pending') {
      return false;
    }

    const books = this.getBooks();
    const book = books.find(item => item.id === request.bookId);

    if (!book || book.availableCopies <= 0) {
      return false;
    }

    book.availableCopies--;

    request.status = 'Approved';

    const issued = this.getIssuedBooks();

    const today = new Date();
    const dueDate = new Date();
    dueDate.setDate(today.getDate() + 14);

    issued.unshift({
      id: Date.now(),
      studentName: request.studentName,
      mobileNumber: request.mobileNumber,
      bookId: request.bookId,
      bookTitle: request.bookTitle,
      issueDate: today.toLocaleDateString('en-IN'),
      returnDate: dueDate.toLocaleDateString('en-IN'),
      status: 'Issued'
    });

    request.status = 'Issued';

    this.save(this.BOOKS_KEY, books);
    this.save(this.REQUESTS_KEY, requests);
    this.save(this.ISSUED_KEY, issued);

    return true;
  }

  rejectRequest(id: number): void {
    const requests = this.getRequests();
    const request = requests.find(item => item.id === id);

    if (request && request.status === 'Pending') {
      request.status = 'Rejected';
      this.save(this.REQUESTS_KEY, requests);
    }
  }

  requestReturn(id: number): boolean {
    const issued = this.getIssuedBooks();
    const book = issued.find(item => item.id === id);

    if (!book || book.status !== 'Issued') {
      return false;
    }

    book.status = 'Return Requested';
    this.save(this.ISSUED_KEY, issued);

    return true;
  }

  approveReturn(id: number): boolean {
    const issued = this.getIssuedBooks();
    const index = issued.findIndex(item =>
      item.id === id && item.status === 'Return Requested'
    );

    if (index === -1) {
      return false;
    }

    const returned = issued[index];

    returned.status = 'Returned';

    const books = this.getBooks();
    const libraryBook = books.find(item =>
      item.id === returned.bookId
    );

    if (libraryBook) {
      libraryBook.availableCopies++;
    }

    const history = this.getHistory();
    history.unshift({ ...returned });

    this.save(this.BOOKS_KEY, books);
    this.save(this.ISSUED_KEY, issued);
    this.save(this.HISTORY_KEY, history);

    return true;
  }

  getStudentRequests(mobileNumber: string): BookRequest[] {
    return this.getRequests().filter(item =>
      item.mobileNumber === mobileNumber
    );
  }

  getStudentIssuedBooks(mobileNumber: string): IssuedBook[] {
    return this.getIssuedBooks().filter(item =>
      item.mobileNumber === mobileNumber
    );
  }

  getStudentHistory(mobileNumber: string): IssuedBook[] {
    return this.getHistory().filter(item =>
      item.mobileNumber === mobileNumber
    );
  }

  getPendingRequestCount(): number {
    return this.getRequests().filter(item =>
      item.status === 'Pending'
    ).length;
  }

  getTotalIssuedCount(): number {
    return this.getIssuedBooks().filter(item =>
      item.status !== 'Returned'
    ).length;
  }
}
