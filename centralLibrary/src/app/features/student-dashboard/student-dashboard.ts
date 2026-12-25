
import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService, StudentDetails } from '../../core/services/auth.service';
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
  selectedCategory = 'All Categories';
  availabilityFilter = 'all';
  sortBy = 'title';

  selectedBookIds: number[] = [];
  photoPreview = '';

  message = '';
  messageType: 'success' | 'error' = 'success';
  sendingRequest = false;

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
    public library: LibraryDemoService
  ) {}

  ngOnInit(): void {
    if (!this.auth.isLoggedIn() || this.auth.getRole() !== 'STUDENT') {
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

    this.photoPreview = localStorage.getItem('studentProfilePhoto') || '';
    this.refreshData();
  }

  ngOnDestroy(): void {
    if (this.navigationTimer) {
      clearTimeout(this.navigationTimer);
    }
  }

  get studentName(): string {
    return this.student?.studentName || this.student?.name || 'Student';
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

  get categories(): string[] {
    const values = this.books
      .map(book => (book.category || '').trim())
      .filter(Boolean);

    return ['All Categories', ...Array.from(new Set(values)).sort()];
  }

  get filteredBooks(): LibraryBook[] {
    const search = this.searchText.trim().toLowerCase();

    const result = this.books.filter(book => {
      const matchesSearch = !search || [
        book.title,
        book.author,
        book.category,
        book.isbn
      ].some(value => (value || '').toLowerCase().includes(search));

      const matchesCategory =
        this.selectedCategory === 'All Categories' ||
        book.category === this.selectedCategory;

      const matchesAvailability =
        this.availabilityFilter === 'all' ||
        (this.availabilityFilter === 'available' && book.availableCopies > 0) ||
        (this.availabilityFilter === 'unavailable' && book.availableCopies <= 0);

      return matchesSearch && matchesCategory && matchesAvailability;
    });

    return result.sort((a, b) => {
      if (this.sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (this.sortBy === 'author') {
        return a.author.localeCompare(b.author);
      }
      if (this.sortBy === 'available') {
        return b.availableCopies - a.availableCopies;
      }
      return 0;
    });
  }

  get selectedCount(): number {
    return this.selectedBookIds.length;
  }

  get selectedBooks(): LibraryBook[] {
    return this.books.filter(book => this.selectedBookIds.includes(book.id));
  }

  get pendingRequests(): BookRequest[] {
    return this.requests.filter(request => request.status === 'Pending');
  }

  get activeIssuedBooks(): IssuedBook[] {
    return this.issuedBooks.filter(book =>
      ['Issued', 'Overdue', 'Return Requested'].includes(book.status)
    );
  }

  get returnRequests(): IssuedBook[] {
    return this.issuedBooks.filter(book => book.status === 'Return Requested');
  }

  get returnedBooks(): IssuedBook[] {
    return this.history;
  }

  get notifications(): string[] {
    const messages: string[] = [];

    this.requests.forEach(request => {
      if (request.status === 'Issued') {
        messages.push(`${request.bookTitle}: Your request was approved and the book was issued.`);
      } else if (request.status === 'Rejected') {
        messages.push(`${request.bookTitle}: Your book request was rejected.`);
      }
    });

    this.issuedBooks.forEach(book => {
      if (book.status === 'Return Requested') {
        messages.push(`${book.bookTitle}: Your return request is waiting for librarian approval.`);
      } else if (book.status === 'Overdue') {
        messages.push(`${book.bookTitle}: This book is overdue. Please return it.`);
      }
    });

    return messages;
  }

  refreshData(): void {
    this.books = this.library.getBooks();
    this.requests = this.library.getStudentRequests(this.mobileNumber);
    this.issuedBooks = this.library.getStudentIssuedBooks(this.mobileNumber);
    this.history = this.library.getStudentHistory(this.mobileNumber);
  }

  selectPage(page: string): void {
    this.activePage = page;
    this.message = '';
    this.clearSearch();
    this.selectedBookIds = [];
    this.refreshData();
  }

  clearSearch(): void {
    this.searchText = '';
    this.selectedCategory = 'All Categories';
    this.availabilityFilter = 'all';
    this.sortBy = 'title';
  }

  toggleBookSelection(book: LibraryBook, checked: boolean): void {
    if (checked && book.availableCopies <= 0) {
      this.showMessage('This book is currently unavailable.', 'error');
      return;
    }

    if (checked && !this.selectedBookIds.includes(book.id)) {
      this.selectedBookIds.push(book.id);
    } else if (!checked) {
      this.selectedBookIds = this.selectedBookIds.filter(id => id !== book.id);
    }
  }

  isBookSelected(bookId: number): boolean {
    return this.selectedBookIds.includes(bookId);
  }

  sendSelectedRequests(): void {
    if (this.sendingRequest) return;

    if (!this.selectedBookIds.length) {
      this.showMessage('Please select at least one available book.', 'error');
      return;
    }

    let successCount = 0;
    const errors: string[] = [];

    this.sendingRequest = true;

    for (const bookId of [...this.selectedBookIds]) {
      const book = this.books.find(item => item.id === bookId);

      if (!book || book.availableCopies <= 0) {
        errors.push(`${book?.title || 'Selected book'} is unavailable.`);
        continue;
      }

      try {
        this.library.requestBook(this.studentName, this.mobileNumber, bookId);
        successCount++;
      } catch (error) {
        errors.push(error instanceof Error ? error.message : 'Request failed.');
      }
    }

    this.selectedBookIds = [];
    this.refreshData();

    if (successCount > 0 && errors.length === 0) {
      this.showMessage(
        `✓ Successfully sent ${successCount} book request(s) to the librarian! Redirecting to face detection in 2 seconds...`,
        'success'
      );

      this.navigationTimer = setTimeout(() => {
        this.router.navigate(['/student/face-detection']);
      }, 2000);
    } else if (successCount > 0) {
      this.sendingRequest = false;
      this.showMessage(
        `${successCount} request(s) sent. ${errors.join(' ')}`,
        'error'
      );
    } else {
      this.sendingRequest = false;
      this.showMessage(errors.join(' ') || 'Unable to send book request.', 'error');
    }
  }

  sendReturnRequest(book: IssuedBook): void {
    try {
      this.library.requestReturn(book.id);
      this.refreshData();
      this.showMessage('Return request sent successfully to the librarian.', 'success');
    } catch (error) {
      this.showMessage(
        error instanceof Error ? error.message : 'Unable to submit return request.',
        'error'
      );
    }
  }

  uploadPhoto(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.showMessage('Please select a JPG, PNG or WEBP image.', 'error');
      input.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      this.showMessage('Photo must be 5 MB or smaller.', 'error');
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      this.photoPreview = reader.result as string;
      localStorage.setItem('studentProfilePhoto', this.photoPreview);
      this.showMessage('Profile photo updated successfully.', 'success');
    };

    reader.onerror = () => {
      this.showMessage('Unable to read the selected photo.', 'error');
    };

    reader.readAsDataURL(file);
  }

  showMessage(message: string, type: 'success' | 'error'): void {
    this.message = message;
    this.messageType = type;
  }

  logout(): void {
    if (this.navigationTimer) clearTimeout(this.navigationTimer);
    this.auth.logout();
  }
}
