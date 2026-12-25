
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import readXlsxFile from 'read-excel-file/browser';

import {
  LibraryDemoService,
  LibraryBook,
  NewBook,
  LibraryStudent,
  NewStudent,
  BookRequest,
  IssuedBook,
  LibraryNotification
} from '../../core/services/library-demo.service';

@Component({
  selector: 'app-librarian-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './librarian-dashboard.html',
  styleUrl: './librarian-dashboard.css'
})
export class LibrarianDashboard implements OnInit {
  librarianName = 'Librarian';

  activePage = 'Dashboard';
  searchText = '';
  message = '';
  messageType: 'success' | 'error' = 'success';
  importing = false;

  menuItems = [
    'Dashboard',
    'Manage Books',
    'Manage Students',
    'Book Requests',
    'Issue Books',
    'Return Books',
    'Overdue Books',
    'Student History',
    'Reports'
  ];

  books: LibraryBook[] = [];
  students: LibraryStudent[] = [];
  requests: BookRequest[] = [];
  issuedBooks: IssuedBook[] = [];
  history: IssuedBook[] = [];
  notifications: LibraryNotification[] = [];

  showBookForm = false;
  showStudentForm = false;

  editingBookId: number | null = null;
  editingStudentId: number | null = null;

  emptyBook: NewBook = {
    title: '',
    author: '',
    category: '',
    isbn: '',
    totalCopies: 1,
    availableCopies: 1,
    cover: '📚'
  };

  emptyStudent: NewStudent = {
    studentName: '',
    mobileNumber: '',
    email: '',
    department: '',
    studentClass: ''
  };

  newBook: NewBook = { ...this.emptyBook };
  newStudent: NewStudent = { ...this.emptyStudent };

  constructor(
    private libraryService: LibraryDemoService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.refreshAll();
  }

  refreshAll(): void {
    this.books = this.libraryService.getBooks();
    this.students = this.libraryService.getStudents();
    this.requests = this.libraryService.getRequests();
    this.issuedBooks = this.libraryService.getIssuedBooks();
    this.history = this.libraryService.getHistory();
    this.notifications = this.libraryService.getNotifications();
  }

  refreshRequests(): void {
    this.requests = this.libraryService.getRequests();
    this.issuedBooks = this.libraryService.getIssuedBooks();
    this.history = this.libraryService.getHistory();
    this.notifications = this.libraryService.getNotifications();
  }

  get totalBookTitles(): number {
    return this.books.length;
  }

  get totalAvailableCopies(): number {
    return this.books.reduce(
      (total, book) => total + Number(book.availableCopies || 0),
      0
    );
  }

  get totalBookCopies(): number {
    return this.books.reduce(
      (total, book) => total + Number(book.totalCopies || 0),
      0
    );
  }

  get totalIssuedBooks(): number {
    return this.issuedBooks.filter(item =>
      ['Issued', 'Overdue', 'Return Requested'].includes(item.status)
    ).length;
  }

  get returnRequests(): IssuedBook[] {
    return this.issuedBooks.filter(
      item => item.status === 'Return Requested'
    );
  }

  get overdueBooks(): IssuedBook[] {
    return this.issuedBooks.filter(
      item => item.status !== 'Returned' &&
        this.daysLeft(item.returnDate) < 0
    );
  }

  get dueSoonBooks(): IssuedBook[] {
    return this.issuedBooks.filter(item => {
      const days = this.daysLeft(item.returnDate);
      return item.status !== 'Returned' && days >= 0 && days <= 10;
    });
  }

  get dueSoonCount(): number {
    return this.dueSoonBooks.length;
  }

  get stats() {
    return [
      {
        title: 'Total Book Copies',
        value: this.totalBookCopies,
        icon: '📚'
      },
      {
        title: 'Registered Students',
        value: this.students.length,
        icon: '🎓'
      },
      {
        title: 'Books Issued',
        value: this.totalIssuedBooks,
        icon: '📤'
      },
      {
        title: 'Overdue Books',
        value: this.overdueBooks.length,
        icon: '⚠️'
      }
    ];
  }

  selectPage(page: string): void {
    this.activePage = page;
    this.searchText = '';
    this.showBookForm = false;
    this.showStudentForm = false;

    if (page === 'Book Requests') {
      this.refreshRequests();
    } else {
      this.refreshAll();
    }
  }

  backToDashboard(): void {
    this.selectPage('Dashboard');
  }

  logout(): void {
    this.router.navigate(['/login']);
  }

  showMessage(text: string, type: 'success' | 'error' = 'success'): void {
    this.message = text;
    this.messageType = type;
  }

  daysLeft(returnDate: string): number {
    if (!returnDate) return 0;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const dueDate = new Date(returnDate);
    dueDate.setHours(0, 0, 0, 0);

    if (Number.isNaN(dueDate.getTime())) return 0;

    return Math.ceil(
      (dueDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
    );
  }

  get filteredBooks(): LibraryBook[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.books;

    return this.books.filter(book =>
      [
        book.title,
        book.author,
        book.category,
        book.isbn
      ].some(value => String(value ?? '').toLowerCase().includes(query))
    );
  }

  get filteredStudents(): LibraryStudent[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.students;

    return this.students.filter(student =>
      [
        student.studentName,
        student.mobileNumber,
        student.email,
        student.department,
        student.studentClass
      ].some(value => String(value ?? '').toLowerCase().includes(query))
    );
  }

  get filteredRequests(): BookRequest[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.requests;

    return this.requests.filter(item =>
      [
        item.studentName,
        item.mobileNumber,
        item.bookTitle,
        item.status,
        item.requestDate
      ].some(value => String(value ?? '').toLowerCase().includes(query))
    );
  }

  get filteredIssuedBooks(): IssuedBook[] {
    const query = this.searchText.trim().toLowerCase();

    if (!query) return this.issuedBooks;

    return this.issuedBooks.filter(item =>
      [
        item.studentName,
        item.mobileNumber,
        item.bookTitle,
        item.status,
        item.issueDate,
        item.returnDate
      ].some(value => String(value ?? '').toLowerCase().includes(query))
    );
  }

  // ---------------- BOOK MANAGEMENT ----------------

  openAddBook(): void {
    this.editingBookId = null;
    this.newBook = { ...this.emptyBook };
    this.showBookForm = true;
  }

  editBook(book: LibraryBook): void {
    this.editingBookId = book.id;
    this.newBook = {
      title: book.title,
      author: book.author,
      category: book.category,
      isbn: book.isbn || '',
      totalCopies: book.totalCopies,
      availableCopies: book.availableCopies,
      cover: book.cover || '📚'
    };
    this.showBookForm = true;
  }

  saveBook(): void {
    const title = this.newBook.title.trim();
    const author = this.newBook.author.trim();

    if (!title || !author) {
      this.showMessage('Please enter book title and author.', 'error');
      return;
    }

    const total = Number(this.newBook.totalCopies);
    const available = Number(this.newBook.availableCopies);

    if (!Number.isFinite(total) || total < 1 ||
        !Number.isFinite(available) || available < 0 ||
        available > total) {
      this.showMessage(
        'Enter valid total and available copies. Available copies cannot exceed total copies.',
        'error'
      );
      return;
    }

    const bookData: NewBook = {
      ...this.newBook,
      title,
      author,
      totalCopies: total,
      availableCopies: available
    };

    if (this.editingBookId !== null) {
      this.libraryService.updateBook(this.editingBookId, bookData);
      this.showMessage('Book updated successfully.');
    } else {
      this.libraryService.addBook(bookData);
      this.showMessage('Book added successfully.');
    }

    this.showBookForm = false;
    this.editingBookId = null;
    this.newBook = { ...this.emptyBook };
    this.refreshAll();
  }

  deleteBook(id: number): void {
    if (!confirm('Are you sure you want to delete this book?')) return;

    this.libraryService.deleteBook(id);
    this.refreshAll();
    this.showMessage('Book deleted successfully.');
  }

  // ---------------- STUDENT MANAGEMENT ----------------

  openAddStudent(): void {
    this.editingStudentId = null;
    this.newStudent = { ...this.emptyStudent };
    this.showStudentForm = true;
  }

  editStudent(student: LibraryStudent): void {
    this.editingStudentId = student.id;
    this.newStudent = {
      studentName: student.studentName,
      mobileNumber: student.mobileNumber,
      email: student.email || '',
      department: student.department || '',
      studentClass: student.studentClass || ''
    };
    this.showStudentForm = true;
  }

  saveStudent(): void {
    const name = this.newStudent.studentName.trim();
    const mobile = this.newStudent.mobileNumber.trim();

    if (!name || !/^\d{10}$/.test(mobile)) {
      this.showMessage(
        'Enter student name and a valid 10-digit mobile number.',
        'error'
      );
      return;
    }

    const studentData: NewStudent = {
      ...this.newStudent,
      studentName: name,
      mobileNumber: mobile
    };

    if (this.editingStudentId !== null) {
      this.libraryService.updateStudent(
        this.editingStudentId,
        studentData
      );
      this.showMessage('Student details updated successfully.');
    } else {
      this.libraryService.addStudent(studentData);
      this.showMessage('Student added successfully.');
    }

    this.showStudentForm = false;
    this.editingStudentId = null;
    this.newStudent = { ...this.emptyStudent };
    this.refreshAll();
  }

  deleteStudent(id: number): void {
    if (!confirm('Are you sure you want to delete this student?')) return;

    this.libraryService.deleteStudent(id);
    this.refreshAll();
    this.showMessage('Student deleted successfully.');
  }

  // ---------------- EXCEL IMPORT ----------------

  private async readExcel(file: File): Promise<unknown[][]> {
    const rows = await readXlsxFile(file);
    return rows as unknown as unknown[][];
  }

  private cell(row: unknown[], index: number): string {
    return String(row[index] ?? '').trim();
  }

  async importBooksExcel(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.showMessage('Please select an .xlsx Excel file.', 'error');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.showMessage('Excel file must be smaller than 5 MB.', 'error');
      input.value = '';
      return;
    }

    this.importing = true;

    try {
      const rows = await this.readExcel(file);

      if (rows.length < 2) {
        this.showMessage('Excel file has no book records.', 'error');
        return;
      }

      const headers = rows[0].map(value =>
        String(value ?? '').trim().toLowerCase()
      );

      const titleIndex = headers.indexOf('title');
      const authorIndex = headers.indexOf('author');
      const categoryIndex = headers.indexOf('category');
      const isbnIndex = headers.indexOf('isbn');
      const totalIndex = headers.indexOf('total copies');
      const availableIndex = headers.indexOf('available copies');

      if (titleIndex < 0 || authorIndex < 0 || totalIndex < 0) {
        this.showMessage(
          'Required columns: Title, Author and Total Copies.',
          'error'
        );
        return;
      }

      let added = 0;
      let updated = 0;
      let skipped = 0;

      for (const row of rows.slice(1)) {
        const title = this.cell(row, titleIndex);
        const author = this.cell(row, authorIndex);
        const category = categoryIndex >= 0
          ? this.cell(row, categoryIndex) : '';
        const isbn = isbnIndex >= 0
          ? this.cell(row, isbnIndex) : '';
        const total = Number(row[totalIndex]);
        const availableValue = availableIndex >= 0
          ? row[availableIndex] : total;
        const available = Number(availableValue);

        if (!title || !author || !Number.isFinite(total) ||
            total < 1 || !Number.isFinite(available) ||
            available < 0 || available > total) {
          skipped++;
          continue;
        }

        const existing = isbn
          ? this.books.find(book =>
              String(book.isbn || '').trim() === isbn
            )
          : undefined;

        const bookData: NewBook = {
          title,
          author,
          category,
          isbn,
          totalCopies: total,
          availableCopies: available,
          cover: '📚'
        };

        if (existing) {
          this.libraryService.updateBook(existing.id, bookData);
          updated++;
        } else {
          this.libraryService.addBook(bookData);
          added++;
        }
      }

      this.refreshAll();
      this.showMessage(
        `Book Excel import complete: ${added} added, ${updated} updated, ${skipped} skipped.`
      );
    } catch (error) {
      console.error(error);
      this.showMessage('Unable to read the Excel file.', 'error');
    } finally {
      this.importing = false;
      input.value = '';
    }
  }

  async importStudentsExcel(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!file.name.toLowerCase().endsWith('.xlsx')) {
      this.showMessage('Please select an .xlsx Excel file.', 'error');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.showMessage('Excel file must be smaller than 5 MB.', 'error');
      input.value = '';
      return;
    }

    this.importing = true;

    try {
      const rows = await this.readExcel(file);

      if (rows.length < 2) {
        this.showMessage('Excel file has no student records.', 'error');
        return;
      }

      const headers = rows[0].map(value =>
        String(value ?? '').trim().toLowerCase()
      );

      const nameIndex = headers.indexOf('student name');
      const mobileIndex = headers.indexOf('mobile number');
      const emailIndex = headers.indexOf('email');
      const departmentIndex = headers.indexOf('department');
      const classIndex = headers.indexOf('class');

      if (nameIndex < 0 || mobileIndex < 0) {
        this.showMessage(
          'Required columns: Student Name and Mobile Number.',
          'error'
        );
        return;
      }

      let added = 0;
      let updated = 0;
      let skipped = 0;

      for (const row of rows.slice(1)) {
        const studentName = this.cell(row, nameIndex);
        const mobileNumber = this.cell(row, mobileIndex);
        const email = emailIndex >= 0
          ? this.cell(row, emailIndex) : '';
        const department = departmentIndex >= 0
          ? this.cell(row, departmentIndex) : '';
        const studentClass = classIndex >= 0
          ? this.cell(row, classIndex) : '';

        if (!studentName || !/^\d{10}$/.test(mobileNumber)) {
          skipped++;
          continue;
        }

        const existing = this.students.find(student =>
          student.mobileNumber === mobileNumber
        );

        const studentData: NewStudent = {
          studentName,
          mobileNumber,
          email,
          department,
          studentClass
        };

        if (existing) {
          this.libraryService.updateStudent(existing.id, studentData);
          updated++;
        } else {
          this.libraryService.addStudent(studentData);
          added++;
        }
      }

      this.refreshAll();
      this.showMessage(
        `Student Excel import complete: ${added} added, ${updated} updated, ${skipped} skipped.`
      );
    } catch (error) {
      console.error(error);
      this.showMessage('Unable to read the Excel file.', 'error');
    } finally {
      this.importing = false;
      input.value = '';
    }
  }

  // ---------------- BOOK REQUESTS ----------------

  approveRequest(id: number): void {
    this.libraryService.approveRequest(id);
    this.refreshRequests();
    this.showMessage('Book request approved and issued.');
  }

  rejectRequest(id: number): void {
    this.libraryService.rejectRequest(id);
    this.refreshRequests();
    this.showMessage('Book request rejected.');
  }

  // ---------------- BOOK RETURNS ----------------

  approveReturn(id: number): void {
    this.libraryService.approveReturn(id);
    this.refreshAll();
    this.showMessage('Book return confirmed successfully.');
  }
}
