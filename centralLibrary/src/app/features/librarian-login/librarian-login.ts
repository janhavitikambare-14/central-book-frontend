
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import {
  AuthService,
  AuthResponse
} from '../../core/services/auth.service';

@Component({
  selector: 'app-librarian-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './librarian-login.html',
  styleUrls: ['./librarian-login.css']
})
export class LibrarianLogin {

  username = '';
  password = '';

  showPassword = false;
  loading = false;
  errorMessage = '';

  constructor(
    private auth: AuthService,
    private router: Router
  ) {}

  login(): void {

    this.errorMessage = '';

    if (!this.username.trim() || !this.password) {
      this.errorMessage =
        'Please enter email/mobile number and password.';
      return;
    }

    if (this.loading) {
      return;
    }

    this.loading = true;

    this.auth.librarianLogin(
      this.username.trim(),
      this.password
    ).subscribe({

      next: (response: AuthResponse) => {

        this.loading = false;

        const role = response.librarian?.role || response.role;

        if (role !== 'LIBRARIAN' || !response.token) {
          this.auth.logout();
          this.errorMessage = 'Invalid librarian account.';
          return;
        }

        this.router.navigate(['/librarian/dashboard']);
      },

      error: (err: any) => {

        this.loading = false;

        this.errorMessage =
          err?.error?.message ||
          'Login failed. Please check your credentials.';
      }
    });
  }
}
