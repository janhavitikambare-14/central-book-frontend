
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import {
  AuthService,
  StudentDetails
} from '../../core/services/auth.service';

import {
  LibraryDemoService,
  LibraryBook,
  BookRequest,
  IssuedBook
} from '../../core/services/library-demo.service';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-dashboard.html',
  styleUrls: ['./student-dashboard.css']
})
export class StudentDashboard implements OnInit, OnDestroy {

  student: StudentDetails | null = null;

  activePage = 'Dashboard';

  books: LibraryBook[] = [];
  requests: BookRequest[] = [];
  issuedBooks: IssuedBook[] = [];
  history: IssuedBook[] = [];

  searchText = '';
  photoPreview = '';

  selectedBookIds: number[] = [];

  message = '';
  messageType: 'success' | 'error' = 'success';

  private navigationTimer?: ReturnType<typeof setTimeout>;

  menuItems = [
    'Dashboard',
    'My Profile',
    'Available Books',
    'My Book Requests',
    'My Issued Books',
    'Return Books',
    'Issue / Return History',
    'Notifications'
  ];

  constructor(
    private auth: AuthService,
    private router: Router,
    private library: LibraryDemoService
  ) {}

  ngOnInit(): void {

    if (
      !this.auth.isLoggedIn() ||
      this.auth.getRole() !== 'STUDENT'
    ) {
      this.router.navigate(['/student/login']);
      return;
    }

    this.student = this.auth.getStudent();

    if (!this.student) {
      this.student = {
        studentName: 'Demo Student',
        mobileNumber: '9876543210',
        department: 'Computer Science',
        studentClass: 'TY BCS',
        email: 'student@example.com'
      };
    }

    this.photoPreview =
      localStorage.getItem('studentProfilePhoto') || '';

    this.refreshData();
  }

  ngOnDestroy(): void {

    if (this.navigationTimer) {
      clearTimeout(this.navigationTimer);
    }

  }

  // STUDENT DETAILS

  get studentName(): string {
    return this.student?.studentName ||
      this.student?.name ||
      'Student';
  }

  get mobileNumber(): string {
    return this.student?.mobileNumber || '';
  }

  get department(): string {
    return this.student?.department || 'Not available';
  }

  get studentClass(): string {
    return this.student?.studentClass || 'Not available';
  }

  // DASHBOARD STATISTICS

  get totalBooks(): number {
    return this.books.length;
  }

  get availableBooksCount(): number {
    return this.books.filter(
      book => book.availableCopies > 0
    ).length;
  }

  get pendingRequestsCount(): number {
    return this.pendingRequests.length;
  }

  get issuedBooksCount(): number {
    return this.activeIssuedBooks.length;
  }

  // SEARCH BOOKS

  get filteredBooks(): LibraryBook[] {

    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      return this.books;
    }

    return this.books.filter(book =>
      (book.title || '').toLowerCase().includes(search) ||
      (book.author || '').toLowerCase().includes(search) ||
      (book.category || '').toLowerCase().includes(search)
    );

  }

  // SELECTED BOOKS

  get selectedCount(): number {
    return this.selectedBookIds.length;
  }

  get selectedBooks(): LibraryBook[] {
    return this.books.filter(book =>
      this.selectedBookIds.includes(book.id)
    );
  }

  // REQUESTS

  get pendingRequests(): BookRequest[] {
    return this.requests.filter(
      request => request.status === 'Pending'
    );
  }

  get activeIssuedBooks(): IssuedBook[] {
    return this.issuedBooks.filter(
      book => book.status !== 'Returned'
    );
  }

  get notifications(): string[] {

    const messages: string[] = [];

    this.requests.forEach(request => {

      if (request.status === 'Issued') {
        messages.push(
          `${request.bookTitle}: Your book request has been approved.`
        );
      }

      if (request.status === 'Rejected') {
        messages.push(
          `${request.bookTitle}: Your book request was rejected.`
        );
      }

    });

    this.issuedBooks.forEach(book => {

      if (book.status === 'Return Requested') {
        messages.push(
          `${book.bookTitle}: Your return request is waiting for librarian approval.`
        );
      }

    });

    return messages;
  }

  // REFRESH DATA

  refreshData(): void {

    this.books = this.library.getBooks();

    this.requests =
      this.library.getStudentRequests(this.mobileNumber);

    this.issuedBooks =
      this.library.getStudentIssuedBooks(this.mobileNumber);

    this.history =
      this.library.getStudentHistory(this.mobileNumber);

  }

  // SIDEBAR NAVIGATION

  selectPage(page: string): void {

    this.activePage = page;

    this.message = '';
    this.searchText = '';
    this.selectedBookIds = [];

    this.refreshData();

  }

  // BOOK SELECTION

  toggleBookSelection(
    book: LibraryBook,
    checked: boolean
  ): void {

    if (checked && book.availableCopies <= 0) {

      this.showMessage(
        'This book is currently unavailable.',
        'error'
      );

      return;
    }

    if (checked) {

      if (!this.selectedBookIds.includes(book.id)) {
        this.selectedBookIds.push(book.id);
      }

    } else {

      this.selectedBookIds =
        this.selectedBookIds.filter(id => id !== book.id);

    }

  }

  isBookSelected(bookId: number): boolean {
    return this.selectedBookIds.includes(bookId);
  }

  // SEND BOOK REQUEST

  sendSelectedRequests(): void {

    if (this.selectedBookIds.length === 0) {

      this.showMessage(
        'Please select at least one book.',
        'error'
      );

      return;
    }

    let successCount = 0;
    let failedCount = 0;

    const selectedIds = [...this.selectedBookIds];

    for (const bookId of selectedIds) {

      const book = this.books.find(item => item.id === bookId);

      if (!book || book.availableCopies <= 0) {
        failedCount++;
        continue;
      }

      const result = this.library.requestBook(
        this.studentName,
        this.mobileNumber,
        bookId
      );

      if (result.success) {
        successCount++;
      } else {
        failedCount++;
      }

    }

    this.selectedBookIds = [];
    this.refreshData();

    if (successCount > 0 && failedCount === 0) {

      this.message =
        `✓ ${successCount} book request(s) sent successfully to the librarian!`;

      this.messageType = 'success';

      this.navigationTimer = setTimeout(() => {
        this.router.navigate(['/student/login']);
      }, 2000);

    } else if (successCount > 0) {

      this.showMessage(
        `${successCount} request(s) sent successfully. ${failedCount} request(s) could not be sent.`,
        'error'
      );

    } else {

      this.showMessage(
        'Unable to send book request. Please try again.',
        'error'
      );

    }

  }

  // RETURN BOOK

  sendReturnRequest(book: IssuedBook): void {

    const success = this.library.requestReturn(book.id);

    this.showMessage(
      success
        ? 'Return request sent to librarian successfully.'
        : 'Unable to submit return request.',
      success ? 'success' : 'error'
    );

    this.refreshData();

  }

  // PROFILE PHOTO UPLOAD

  uploadPhoto(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {

      this.showMessage(
        'Please select JPG, PNG or WEBP image.',
        'error'
      );

      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {

      this.showMessage(
        'Photo must be smaller than 5MB.',
        'error'
      );

      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {

      this.photoPreview = reader.result as string;

      localStorage.setItem(
        'studentProfilePhoto',
        this.photoPreview
      );

      this.showMessage(
        'Student profile photo updated successfully.',
        'success'
      );

    };

    reader.onerror = () => {

      this.showMessage(
        'Unable to read the selected photo.',
        'error'
      );

    };

    reader.readAsDataURL(file);

  }

  // MESSAGES

  showMessage(
    message: string,
    type: 'success' | 'error'
  ): void {

    this.message = message;
    this.messageType = type;

  }

  // LOGOUT

  logout(): void {

    if (this.navigationTimer) {
      clearTimeout(this.navigationTimer);
    }

    localStorage.removeItem('studentProfilePhoto');

    this.auth.logout();

  }

}
