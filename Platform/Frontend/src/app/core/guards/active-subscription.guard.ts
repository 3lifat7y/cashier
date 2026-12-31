import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { PlatformSessionService } from '../services/platform-session.service';

export const activeSubscriptionGuard: CanActivateFn = () => {
  const session = inject(PlatformSessionService);
  const router = inject(Router);

  if (!session.isAuthenticated()) {
    return router.createUrlTree(['/login']);
  }

  if (session.hasActiveSubscription()) {
    return true;
  }

  return router.createUrlTree(['/plans']);
};
