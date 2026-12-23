
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-dashboard.html',
  styleUrls: ['./student-dashboard.css']
})
export class StudentDashboard {

  student: any = null;

  menuItems = [
    'Dashboard',
    'My Profile',
    'My Books',
    'Return Dates',
    'Notifications'
  ];

  activePage = 'Dashboard';

  constructor(
    private auth: AuthService,
    private router: Router
  ) {

    this.student = this.auth.getStudent();

  }

  selectPage(page: string): void {

    this.activePage = page;

  }

  logout(): void {

    this.auth.logout();

    this.router.navigate(['/']);

  }  
}
 