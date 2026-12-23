
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';
import {
  LibraryDemoService,
  LibraryBook,
  BookRequest,
  IssuedBook
} from '../../core/services/library-demo.service';

@Component({
  selector: 'app-librarian-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './librarian-dashboard.html',
  styleUrls: ['./librarian-dashboard.css']
})
export class LibrarianDashboard implements OnInit {

  librarianName = 'Librarian';
  activePage = 'Dashboard';

  books: LibraryBook[] = [];
  requests: BookRequest[] = [];
  issuedBooks: IssuedBook[] = [];
  history: IssuedBook[] = [];

  searchText = '';

  showAddBook = false;

  newBook: Omit<LibraryBook, 'id'> = {
    title: '',
    author: '',
    category: '',
    isbn: '',
    availableCopies: 1,
    totalCopies: 1,
    cover: '📘'
  };

  message = '';
  messageType: 'success' | 'error' = 'success';

  menuItems = [
    'Dashboard',
    'Manage Books',
    'Manage Students',
    'Book Requests',
    'Issue Books',
    'Return Books',
    'Overdue Books',
    'Reports',
    'Settings'
  ];

  constructor(
    private auth: AuthService,
    private router: Router,
    private library: LibraryDemoService
  ) {}

  ngOnInit(): void {
    this.refreshData();
  }

  refreshData(): void {
    this.books = this.library.getBooks();
    this.requests = this.library.getRequests();
    this.issuedBooks = this.library.getIssuedBooks();
    this.history = this.library.getHistory();
  }

  get pendingRequests(): BookRequest[] {
    return this.requests.filter(item => item.status === 'Pending');
  }

  get returnRequests(): IssuedBook[] {
    return this.issuedBooks.filter(
      item => item.status === 'Return Requested'
    );
  }

  get stats() {
    return [
      {
        title: 'Total Books',
        value: this.books.reduce(
          (sum, book) => sum + book.totalCopies, 0
        ),
        icon: '📚'
      },
      {
        title: 'Registered Students',
        value: this.uniqueStudents,
        icon: '🎓'
      },
      {
        title: 'Books Issued',
        value: this.library.getTotalIssuedCount(),
        icon: '📖'
      },
      {
        title: 'Pending Requests',
        value: this.library.getPendingRequestCount(),
        icon: '🔔'
      }
    ];
  }

  get uniqueStudents(): number {
    const students = new Set([
      ...this.requests.map(item => item.mobileNumber),
      ...this.issuedBooks.map(item => item.mobileNumber)
    ]);

    return students.size;
  }

  get filteredBooks(): LibraryBook[] {
    const search = this.searchText.toLowerCase();

    return this.books.filter(book =>
      book.title.toLowerCase().includes(search) ||
      book.author.toLowerCase().includes(search) ||
      book.category.toLowerCase().includes(search)
    );
  }

  selectPage(page: string): void {
    this.activePage = page;
    this.message = '';
    this.searchText = '';
    this.refreshData();
  }

  addBook(): void {
    if (
      !this.newBook.title.trim() ||
      !this.newBook.author.trim() ||
      !this.newBook.category.trim() ||
      this.newBook.totalCopies < 1 ||
      this.newBook.availableCopies < 0 ||
      this.newBook.availableCopies > this.newBook.totalCopies
    ) {
      this.showMessage('Please enter valid book details.', 'error');
      return;
    }

    this.library.addBook({
      ...this.newBook,
      title: this.newBook.title.trim(),
      author: this.newBook.author.trim(),
      category: this.newBook.category.trim()
    });

    this.newBook = {
      title: '',
      author: '',
      category: '',
      isbn: '',
      availableCopies: 1,
      totalCopies: 1,
      cover: '📘'
    };

    this.showAddBook = false;
    this.refreshData();
    this.showMessage('Book added successfully.', 'success');
  }

  deleteBook(id: number): void {
    if (!confirm('Are you sure you want to delete this book?')) {
      return;
    }

    const hasActiveRequest = this.requests.some(item =>
      item.bookId === id &&
      ['Pending', 'Approved', 'Issued'].includes(item.status)
    );

    const hasActiveIssue = this.issuedBooks.some(item =>
      item.bookId === id && item.status !== 'Returned'
    );

    if (hasActiveRequest || hasActiveIssue) {
      this.showMessage(
        'Cannot delete a book with an active request or issue.',
        'error'
      );
      return;
    }

    this.library.deleteBook(id);
    this.refreshData();
    this.showMessage('Book deleted successfully.', 'success');
  }

  approveRequest(id: number): void {
    const success = this.library.approveRequest(id);

    this.refreshData();

    this.showMessage(
      success
        ? 'Book request approved and book issued successfully.'
        : 'Book is unavailable or request has already been processed.',
      success ? 'success' : 'error'
    );
  }

  rejectRequest(id: number): void {
    this.library.rejectRequest(id);
    this.refreshData();
    this.showMessage('Book request rejected.', 'success');
  }

  approveReturn(id: number): void {
    const success = this.library.approveReturn(id);

    this.refreshData();

    this.showMessage(
      success
        ? 'Book return completed successfully.'
        : 'Unable to process this return.',
      success ? 'success' : 'error'
    );
  }

  showMessage(
    message: string,
    type: 'success' | 'error'
  ): void {
    this.message = message;
    this.messageType = type;
  }

  logout(): void {
    this.auth.logout();
  }
}
