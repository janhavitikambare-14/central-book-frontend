
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable, of, throwError } from 'rxjs';
import { delay, tap, map } from 'rxjs/operators';

import { environment } from '../environments/environment';

export interface AuthResponse {
  success?: boolean;
  message?: string;
  token: string;
  role: string;
  librarian?: LibrarianDetails;
  student?: StudentDetails;
}

export interface LibrarianDetails {
  id: number;
  fullName: string;
  email: string;
  mobileNumber: string | null;
  role: string;
}

export interface StudentDetails {
  id?: number;
  studentName?: string;
  name?: string;
  email?: string;
  mobileNumber?: string;
  department?: string;
  studentClass?: string;
  [key: string]: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private readonly TOKEN_KEY = 'authToken';
  private readonly ROLE_KEY = 'userRole';
  private readonly STUDENT_KEY = 'studentDetails';

  private readonly AUTH_API = `${environment.apiUrl}/auth`;

  constructor(
    private router: Router,
    private http: HttpClient
  ) {}

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRole(): string | null {
    return localStorage.getItem(this.ROLE_KEY);
  }

  setSession(
    token: string,
    role: string,
    student?: StudentDetails
  ): void {

    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.ROLE_KEY, role);

    if (student) {
      localStorage.setItem(
        this.STUDENT_KEY,
        JSON.stringify(student)
      );
    } else {
      localStorage.removeItem(this.STUDENT_KEY);
    }
  }

  getStudent(): StudentDetails | null {

    const data = localStorage.getItem(this.STUDENT_KEY);

    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data) as StudentDetails;
    } catch {
      localStorage.removeItem(this.STUDENT_KEY);
      return null;
    }
  }

  getLibrarian(): LibrarianDetails | null {
    const data = localStorage.getItem('librarianDetails');

    if (!data) {
      return null;
    }

    try {
      return JSON.parse(data) as LibrarianDetails;
    } catch {
      localStorage.removeItem('librarianDetails');
      return null;
    }
  }

  // REAL LIBRARIAN LOGIN
  librarianLogin(
    identifier: string,
    password: string
  ): Observable<AuthResponse> {

    if (!identifier.trim() || !password) {
      return throwError(() => ({
        error: {
          message: 'Please enter email/mobile number and password.'
        }
      }));
    }

    return this.http.post<AuthResponse>(
      `${this.AUTH_API}/librarian/login`,
      {
        identifier: identifier.trim(),
        password
      }
    ).pipe(
      tap(response => {

        if (
          !response.token ||
          response.role !== 'LIBRARIAN' && response.librarian?.role !== 'LIBRARIAN'
        ) {
          throw new Error('Invalid librarian login response.');
        }

        this.setSession(
          response.token,
          'LIBRARIAN'
        );

        if (response.librarian) {
          localStorage.setItem(
            'librarianDetails',
            JSON.stringify(response.librarian)
          );
        }
      })
    );
  }

  // STUDENT FACE LOGIN - EXISTING DEMO FLOW PRESERVED
  recognizeStudent(
    photo: Blob
  ): Observable<AuthResponse> {

    if (!photo || photo.size === 0) {
      return throwError(() => ({
        error: {
          message: 'Please capture your photo.'
        }
      }));
    }

    if (photo.size > 5 * 1024 * 1024) {
      return throwError(() => ({
        error: {
          message: 'Image must be smaller than 5MB.'
        }
      }));
    }

    const student: StudentDetails = {
      id: 1,
      studentName: 'Demo Student',
      name: 'Demo Student',
      email: 'student@example.com',
      mobileNumber: '9876543210',
      department: 'Computer Science',
      studentClass: 'TY BCS'
    };

    const response: AuthResponse = {
      token: 'demo-student-token',
      role: 'STUDENT',
      student
    };

    return of(response).pipe(
      delay(1000),
      tap(result => {
        this.setSession(
          result.token,
          result.role,
          result.student
        );
      })
    );
  }

  // LOGOUT
  logout(): void {

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.ROLE_KEY);
    localStorage.removeItem(this.STUDENT_KEY);
    localStorage.removeItem('librarianDetails');

    this.router.navigate(['/']);
  }
}
