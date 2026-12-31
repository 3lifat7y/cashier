import { Routes } from '@angular/router';
import { platformAuthGuard } from './core/guards/platform-auth.guard';
import { activeSubscriptionGuard } from './core/guards/active-subscription.guard';
import { superAdminGuard } from './core/guards/super-admin.guard';
import { sectionGuard } from '@modules/general-cashier/core/guards/section.guard';
import { AppShellComponent } from '@modules/general-cashier/layout/shell/app-shell.component';

export const routes: Routes = [
  // Public Platform Pages (cashier)
  {
    path: '',
    pathMatch: 'full',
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

  // Full-Page Plans & Payment Selection (mandatory after signup or when unsubscribed/expired)
  {
    path: 'plans',
    canActivate: [platformAuthGuard],
    loadComponent: () =>
      import('./features/plans/plans-page.component').then((m) => m.PlansPageComponent),
  },
  {
    path: 'pricing',
    redirectTo: 'plans',
    pathMatch: 'full',
  },
  {
    path: 'subscription-pending',
    canActivate: [platformAuthGuard],
    loadComponent: () =>
      import('./features/plans/subscription-pending.component').then((m) => m.SubscriptionPendingComponent),
  },
  {
    path: 'subscription-rejected',
    canActivate: [platformAuthGuard],
    loadComponent: () =>
      import('./features/plans/subscription-rejected.component').then((m) => m.SubscriptionRejectedComponent),
  },

  // Super Admin Console (Dashboard, Users & Cards, Plans, Payments, Lifecycle, Settings)
  {
    path: 'admin',
    canActivate: [superAdminGuard],
    loadComponent: () =>
      import('./features/admin/admin-dashboard.component').then((m) => m.AdminDashboardComponent),
  },

  // Platform Tenant Branding & Store Name Settings
  {
    path: 'cashier/store',
    canActivate: [platformAuthGuard],
    loadComponent: () =>
      import('./features/cashier-shell/cashier-shell.component').then((m) => m.CashierShellComponent),
  },
  {
    path: 'cashier',
    pathMatch: 'full',
    redirectTo: 'dashboard',
  },

  // Mounted GeneralCashier Module (Real POS, Sales, Inventory, Purchases, Customers, Returns)
  {
    path: '',
    component: AppShellComponent,
    canActivate: [activeSubscriptionGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('@modules/general-cashier/features/dashboard/dashboard-overview.component').then(
            (m) => m.DashboardOverviewComponent,
          ),
        canActivate: [sectionGuard('Dashboard')],
      },
      {
        path: 'pos',
        canActivate: [sectionGuard('Sales')],
        loadChildren: () =>
          import('@modules/general-cashier/features/pos/pos.routes').then((m) => m.POS_ROUTES),
      },
      {
        path: 'sales',
        canActivate: [sectionGuard('Sales')],
        loadChildren: () =>
          import('@modules/general-cashier/features/sales/sales.routes').then((m) => m.SALES_ROUTES),
      },
      {
        path: 'products',
        canActivate: [sectionGuard('Products')],
        loadChildren: () =>
          import('@modules/general-cashier/features/products/products.routes').then((m) => m.PRODUCTS_ROUTES),
      },
      {
        path: 'inventory',
        canActivate: [sectionGuard('Inventory')],
        loadChildren: () =>
          import('@modules/general-cashier/features/inventory/inventory.routes').then((m) => m.INVENTORY_ROUTES),
      },
      {
        path: 'purchases',
        canActivate: [sectionGuard('Purchases')],
        loadChildren: () =>
          import('@modules/general-cashier/features/purchases/purchases.routes').then((m) => m.PURCHASES_ROUTES),
      },
      {
        path: 'customers',
        canActivate: [sectionGuard('Customers')],
        loadChildren: () =>
          import('@modules/general-cashier/features/customers/customers.routes').then((m) => m.CUSTOMERS_ROUTES),
      },
      {
        path: 'categories',
        loadComponent: () =>
          import('@modules/general-cashier/features/categories/categories-list.component').then(
            (m) => m.CategoriesListComponent,
          ),
        canActivate: [sectionGuard('Categories')],
      },
      {
        path: 'suppliers',
        loadComponent: () =>
          import('@modules/general-cashier/features/suppliers/suppliers-list.component').then(
            (m) => m.SuppliersListComponent,
          ),
        canActivate: [sectionGuard('Suppliers', 'Purchases')],
      },
      {
        path: 'returns',
        loadComponent: () =>
          import('@modules/general-cashier/features/returns/returns-workflow.component').then(
            (m) => m.ReturnsWorkflowComponent,
          ),
        canActivate: [sectionGuard('Sales')],
      },
      {
        path: 'settings',
        canActivate: [sectionGuard('Settings')],
        loadChildren: () =>
          import('@modules/general-cashier/features/settings/settings.routes').then((m) => m.SETTINGS_ROUTES),
      },
      {
        path: 'profile',
        redirectTo: 'settings/profile',
        pathMatch: 'full',
      },
    ],
  },

  {
    path: '**',
    redirectTo: '',
  },
];
