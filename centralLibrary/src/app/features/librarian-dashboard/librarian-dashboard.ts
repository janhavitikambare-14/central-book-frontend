
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-librarian-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './librarian-dashboard.html',
  styleUrls: ['./librarian-dashboard.css']
})
export class LibrarianDashboard {

  librarianName = 'Librarian';
  activePage = 'Dashboard';

  stats = [
    { title: 'Total Books', value: '1,250', icon: '📚' },
    { title: 'Registered Students', value: '485', icon: '🎓' },
    { title: 'Books Issued', value: '186', icon: '📖' },
    { title: 'Overdue Books', value: '12', icon: '⚠️' }
  ];

  menuItems = [
    'Dashboard',
    'Manage Books',
    'Manage Students',
    'Issue Books',
    'Return Books',
    'Overdue Books',
    'Reports',
    'Settings'
  ];

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  selectPage(page: string): void {
    this.activePage = page;
  }

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
