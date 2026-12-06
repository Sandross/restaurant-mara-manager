import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authGuard: CanActivateFn = async () => {
  const auth = inject(AuthService);
  await auth.init();
  return auth.authed() ? true : inject(Router).createUrlTree(['/admin/login']);
};
