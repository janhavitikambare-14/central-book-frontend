
import { Routes } from '@angular/router';
import { Home } from './features/Home/home';

export const routes: Routes = [
  {
    path: '',
    component: Home
  },
  {
    path: '**',
    redirectTo: ''
  }
];
