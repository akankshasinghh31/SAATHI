import { Routes } from '@angular/router';

import { Home } from './pages/home/home';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';
import { Welfare } from './pages/welfare/welfare';
import { Emergency } from './pages/emergency/emergency';
import { Education } from './pages/education/education';
import { RequestTracking } from './pages/request-tracking/request-tracking';
import { Family } from './pages/family/family';
import { Admin } from './pages/admin/admin';
import { authGuard, adminGuard } from './guards/auth.guard';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'login', component: Login },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'welfare', component: Welfare },
  { path: 'education', component: Education },
  { path: 'emergency', component: Emergency },
  { path: 'request-tracking', component: RequestTracking, canActivate: [authGuard] },
  { path: 'family', component: Family, canActivate: [authGuard] },
  { path: 'admin', component: Admin, canActivate: [adminGuard] },
  { path: '**', redirectTo: '' }
];
