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

  const paymentStatus = session.lastPaymentStatus();
  if (paymentStatus === 'Pending') {
    return router.createUrlTree(['/subscription-pending']);
  }
  if (paymentStatus === 'Rejected') {
    return router.createUrlTree(['/subscription-rejected']);
  }

  return router.createUrlTree(['/plans']);
};
