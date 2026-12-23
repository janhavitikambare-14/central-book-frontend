
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, of, throwError } from 'rxjs';
import { delay, tap } from 'rxjs';

export interface AuthResponse {
  token: string;
  role: string;
  student?: StudentDetails;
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

  constructor(private router: Router) {}

  // Check login status
  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  // Get token
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  // Get role
  getRole(): string | null {
    return localStorage.getItem(this.ROLE_KEY);
  }

  // Save session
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

  // Get student details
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

  // =====================================
  // DEMO LIBRARIAN LOGIN
  // =====================================

  librarianLogin(
    username: string,
    password: string
  ): Observable<AuthResponse> {

    if (!username.trim() || !password.trim()) {
      return throwError(() => ({
        error: {
          message: 'Please enter username and password.'
        }
      }));
    }

    const response: AuthResponse = {
      token: 'demo-librarian-token',
      role: 'LIBRARIAN'
    };

    return of(response).pipe(
      delay(500),
      tap(result => {
        this.setSession(result.token, result.role);
      })
    );
  }

  // =====================================
  // DEMO STUDENT FACE LOGIN
  // =====================================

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

  // =====================================
  // LOGOUT
  // =====================================

  logout(): void {

    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.ROLE_KEY);
    localStorage.removeItem(this.STUDENT_KEY);

    this.router.navigate(['/']);
  }
}
