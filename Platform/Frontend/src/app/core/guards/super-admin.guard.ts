import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PlatformSessionService } from '../services/platform-session.service';

export const superAdminGuard: CanActivateFn = () => {
  const session = inject(PlatformSessionService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (session.user()?.role === 'SuperAdmin') {
    return true;
  }

  return router.createUrlTree(['/dashboard']);
};
