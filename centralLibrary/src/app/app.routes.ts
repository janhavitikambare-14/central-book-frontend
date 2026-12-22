


import { Routes } from '@angular/router';

import { HomeComponent } from './features/Home/home';

export const routes: Routes = [

  {
    path: '',
    component: HomeComponent
  },

  {
    path: '**',
    redirectTo: ''
  }

];
