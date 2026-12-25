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

export type NewBook = Omit<LibraryBook, 'id'>;

export interface LibraryStudent {
  id: number;
  studentName: string;
  mobileNumber: string;
  email: string;
  department: string;
  studentClass: string;
}

export type NewStudent = Omit<LibraryStudent, 'id'>;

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

export interface LibraryNotification {
  id: number;
  studentName: string;
  mobileNumber: string;
  bookTitle: string;
  message: string;
  returnDate: string;
  daysLeft: number;
}

@Injectable({
  providedIn: 'root'
})
export class LibraryDemoService {

  private readonly BOOKS_KEY = 'jspm_library_books';
  private readonly STUDENTS_KEY = 'jspm_library_students';
  private readonly REQUESTS_KEY = 'jspm_library_requests';
  private readonly ISSUED_KEY = 'jspm_library_issued';
  private readonly HISTORY_KEY = 'jspm_library_history';

  private readData<T>(key: string): T[] {
    try {
      const value = localStorage.getItem(key);
      return value ? JSON.parse(value) as T[] : [];
    } catch {
      return [];
    }
  }

  private saveData<T>(key: string, data: T[]): void {
    localStorage.setItem(key, JSON.stringify(data));
  }

  private nextId<T extends { id: number }>(items: T[]): number {
    return items.length
      ? Math.max(...items.map(item => item.id)) + 1
      : 1;
  }

  private today(): string {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  private addDays(dateString: string, days: number): string {
    const date = new Date(`${dateString}T00:00:00`);
    date.setDate(date.getDate() + days);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private daysLeft(returnDate: string): number {
    const due = new Date(`${returnDate}T00:00:00`);
    const today = new Date(`${this.today()}T00:00:00`);
    return Math.ceil((due.getTime() - today.getTime()) / 86400000);
  }

  // BOOKS

  getBooks(): LibraryBook[] {
    return this.readData<LibraryBook>(this.BOOKS_KEY);
  }

  addBook(book: NewBook): LibraryBook {
    const books = this.getBooks();
    const isbn = book.isbn.trim().toLowerCase();

    if (isbn && books.some(item => item.isbn?.trim().toLowerCase() === isbn)) {
      throw new Error('A book with this ISBN already exists.');
    }

    const newBook: LibraryBook = {
      ...book,
      id: this.nextId(books)
    };

    books.push(newBook);
    this.saveData(this.BOOKS_KEY, books);
    return newBook;
  }

  updateBook(id: number, updatedBook: NewBook): void {
    const books = this.getBooks();
    const index = books.findIndex(book => book.id === id);

    if (index === -1) {
      throw new Error('Book not found.');
    }

    const isbn = updatedBook.isbn.trim().toLowerCase();

    if (isbn && books.some(book =>
      book.id !== id && book.isbn?.trim().toLowerCase() === isbn
    )) {
      throw new Error('Another book already uses this ISBN.');
    }

    const oldBook = books[index];
    const issuedCopies = oldBook.totalCopies - oldBook.availableCopies;
    const newTotal = Number(updatedBook.totalCopies);

    if (newTotal < issuedCopies) {
      throw new Error(`At least ${issuedCopies} copies are currently issued.`);
    }

    books[index] = {
      ...updatedBook,
      id,
      totalCopies: newTotal,
      availableCopies: newTotal - issuedCopies
    };

    this.saveData(this.BOOKS_KEY, books);
  }

  deleteBook(id: number): void {
    const hasPendingRequest = this.getRequests().some(request =>
      request.bookId === id && request.status === 'Pending'
    );

    const hasActiveIssue = this.getIssuedBooks().some(book =>
      book.bookId === id &&
      ['Issued', 'Overdue', 'Return Requested'].includes(book.status)
    );

    if (hasPendingRequest || hasActiveIssue) {
      throw new Error('This book has pending requests or active issues. It cannot be deleted.');
    }

    this.saveData(
      this.BOOKS_KEY,
      this.getBooks().filter(book => book.id !== id)
    );
  }

  // STUDENTS

  getStudents(): LibraryStudent[] {
    return this.readData<LibraryStudent>(this.STUDENTS_KEY);
  }

  addStudent(student: NewStudent): LibraryStudent {
    const students = this.getStudents();

    if (students.some(item => item.mobileNumber === student.mobileNumber)) {
      throw new Error('A student with this mobile number already exists.');
    }

    const newStudent: LibraryStudent = {
      ...student,
      id: this.nextId(students)
    };

    students.push(newStudent);
    this.saveData(this.STUDENTS_KEY, students);
    return newStudent;
  }

  updateStudent(id: number, updatedStudent: NewStudent): void {
    const students = this.getStudents();
    const index = students.findIndex(student => student.id === id);

    if (index === -1) {
      throw new Error('Student not found.');
    }

    if (students.some(student =>
      student.id !== id &&
      student.mobileNumber === updatedStudent.mobileNumber
    )) {
      throw new Error('Another student already uses this mobile number.');
    }

    students[index] = { ...updatedStudent, id };
    this.saveData(this.STUDENTS_KEY, students);
  }

  deleteStudent(id: number): void {
    const student = this.getStudents().find(item => item.id === id);
    if (!student) return;

    const hasActiveIssue = this.getIssuedBooks().some(book =>
      book.mobileNumber === student.mobileNumber &&
      ['Issued', 'Overdue', 'Return Requested'].includes(book.status)
    );

    if (hasActiveIssue) {
      throw new Error('This student has an active issued book. Confirm its return first.');
    }

    this.saveData(
      this.STUDENTS_KEY,
      this.getStudents().filter(item => item.id !== id)
    );
  }

  // BOOK REQUESTS

  getRequests(): BookRequest[] {
    return this.readData<BookRequest>(this.REQUESTS_KEY);
  }

  requestBook(
    studentName: string,
    mobileNumber: string,
    bookId: number
  ): BookRequest {
    const book = this.getBooks().find(item => item.id === bookId);

    if (!book) throw new Error('Book not found.');
    if (book.availableCopies <= 0) throw new Error('This book is currently unavailable.');

    const requests = this.getRequests();

    if (requests.some(request =>
      request.mobileNumber === mobileNumber &&
      request.bookId === bookId &&
      request.status === 'Pending'
    )) {
      throw new Error('You already have a pending request for this book.');
    }

    const newRequest: BookRequest = {
      id: this.nextId(requests),
      studentName,
      mobileNumber,
      bookId,
      bookTitle: book.title,
      requestDate: this.today(),
      status: 'Pending'
    };

    requests.push(newRequest);
    this.saveData(this.REQUESTS_KEY, requests);
    return newRequest;
  }

  approveRequest(id: number): void {
    const requests = this.getRequests();
    const request = requests.find(item => item.id === id);

    if (!request || request.status !== 'Pending') {
      throw new Error('Pending book request not found.');
    }

    const books = this.getBooks();
    const book = books.find(item => item.id === request.bookId);

    if (!book || book.availableCopies <= 0) {
      throw new Error('No available copies of this book.');
    }

    const issued = this.getIssuedBooks();

    const newIssuedBook: IssuedBook = {
      id: this.nextId(issued),
      studentName: request.studentName,
      mobileNumber: request.mobileNumber,
      bookId: request.bookId,
      bookTitle: request.bookTitle,
      issueDate: this.today(),
      returnDate: this.addDays(this.today(), 10),
      status: 'Issued'
    };

    book.availableCopies--;
    request.status = 'Issued';

    issued.push(newIssuedBook);

    this.saveData(this.BOOKS_KEY, books);
    this.saveData(this.REQUESTS_KEY, requests);
    this.saveData(this.ISSUED_KEY, issued);
  }

  rejectRequest(id: number): void {
    const requests = this.getRequests();
    const request = requests.find(item => item.id === id);

    if (!request || request.status !== 'Pending') {
      throw new Error('Pending request not found.');
    }

    request.status = 'Rejected';
    this.saveData(this.REQUESTS_KEY, requests);
  }

  // ISSUED BOOKS

  getIssuedBooks(): IssuedBook[] {
    const issued = this.readData<IssuedBook>(this.ISSUED_KEY);
    let changed = false;

    issued.forEach(book => {
      if (book.status === 'Issued' && this.daysLeft(book.returnDate) < 0) {
        book.status = 'Overdue';
        changed = true;
      }
    });

    if (changed) this.saveData(this.ISSUED_KEY, issued);
    return issued;
  }

  requestReturn(id: number): void {
    const issued = this.getIssuedBooks();
    const book = issued.find(item => item.id === id);

    if (!book || !['Issued', 'Overdue'].includes(book.status)) {
      throw new Error('This book cannot be requested for return.');
    }

    book.status = 'Return Requested';
    this.saveData(this.ISSUED_KEY, issued);
  }

  approveReturn(id: number): void {
    const issued = this.getIssuedBooks();
    const book = issued.find(item => item.id === id);

    if (!book || book.status !== 'Return Requested') {
      throw new Error('Return request not found.');
    }

    const books = this.getBooks();
    const libraryBook = books.find(item => item.id === book.bookId);

    if (libraryBook) {
      libraryBook.availableCopies = Math.min(
        libraryBook.totalCopies,
        libraryBook.availableCopies + 1
      );
    }

    book.status = 'Returned';

    const history = this.getHistory();
    history.push({ ...book });

    this.saveData(this.BOOKS_KEY, books);
    this.saveData(this.ISSUED_KEY, issued);
    this.saveData(this.HISTORY_KEY, history);
  }

  // STUDENT DASHBOARD METHODS

  getStudentRequests(mobileNumber: string): BookRequest[] {
    return this.getRequests().filter(request =>
      request.mobileNumber === mobileNumber
    );
  }

  getStudentIssuedBooks(mobileNumber: string): IssuedBook[] {
    return this.getIssuedBooks().filter(book =>
      book.mobileNumber === mobileNumber &&
      ['Issued', 'Overdue', 'Return Requested'].includes(book.status)
    );
  }

  getStudentHistory(mobileNumber: string): IssuedBook[] {
    return this.getHistory().filter(book =>
      book.mobileNumber === mobileNumber
    );
  }

  // HISTORY

  getHistory(): IssuedBook[] {
    return this.readData<IssuedBook>(this.HISTORY_KEY);
  }

  // NOTIFICATIONS

  getNotifications(): LibraryNotification[] {
    return this.getIssuedBooks()
      .filter(book => ['Issued', 'Overdue'].includes(book.status))
      .map(book => {
        const remaining = this.daysLeft(book.returnDate);

        let message: string;

        if (remaining < 0) {
          message = `Your book is overdue by ${Math.abs(remaining)} day(s). Please return it.`;
        } else if (remaining === 0) {
          message = 'Your book is due today. Please return it.';
        } else {
          message = `Your book is due in ${remaining} day(s).`;
        }

        return {
          id: book.id,
          studentName: book.studentName,
          mobileNumber: book.mobileNumber,
          bookTitle: book.bookTitle,
          message,
          returnDate: book.returnDate,
          daysLeft: remaining
        };
      })
      .filter(notification => notification.daysLeft <= 3);
  }

  getPendingRequestCount(): number {
    return this.getRequests().filter(request =>
      request.status === 'Pending'
    ).length;
  }

  getTotalIssuedCount(): number {
    return this.getIssuedBooks().filter(book =>
      ['Issued', 'Overdue', 'Return Requested'].includes(book.status)
    ).length;
  }
}