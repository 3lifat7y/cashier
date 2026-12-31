import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { PlatformSessionService } from '../services/platform-session.service';

export const platformAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(PlatformSessionService);
  const token = session.accessToken();

  if (!token || req.url.includes('/auth/login') || req.url.includes('/auth/register')) {
    return next(req);
  }

  return next(
    req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    }),
  );
};
