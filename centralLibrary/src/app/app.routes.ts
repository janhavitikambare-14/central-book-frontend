
import { Routes } from '@angular/router';

import { Home } from './features/Home/home';
import { LibrarianLogin } from './features/librarian-login/librarian-login';
import { StudentLogin } from './features/student-login/student-login';
import { StudentDashboard } from './features/student-dashboard/student-dashboard';
import { authGuard } from './core/guards/auth.guard';

export const routes: Routes = [

  {
    path: '',
    component: Home
  },

  {
    path: 'librarian/login',
    component: LibrarianLogin
  },

  {
    path: 'librarian/dashboard',
    loadComponent: () =>
      import('./features/librarian-dashboard/librarian-dashboard')
        .then(m => m.LibrarianDashboard),
    canActivate: [authGuard],
    data: { role: 'LIBRARIAN' }
  },

  {
    path: 'student/login',
    component: StudentLogin
  },

  {
    path: 'student/dashboard',
    component: StudentDashboard,
    canActivate: [authGuard],
    data: { role: 'STUDENT' }
  },

  {
    path: '**',
    redirectTo: ''
  }

];
