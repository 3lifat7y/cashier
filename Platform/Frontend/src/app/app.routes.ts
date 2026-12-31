import { Routes } from '@angular/router';
import { platformAuthGuard } from './core/guards/platform-auth.guard';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./features/home/home-page.component').then((m) => m.HomePageComponent),
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login-page.component').then((m) => m.LoginPageComponent),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register-wizard.component').then((m) => m.RegisterWizardComponent),
  },
  {
    path: 'cashier',
    canActivate: [platformAuthGuard],
    loadComponent: () =>
      import('./features/cashier-shell/cashier-shell.component').then((m) => m.CashierShellComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
