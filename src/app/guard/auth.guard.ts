import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { JwtHelperService } from '@auth0/angular-jwt';
import { environment } from '../../environments/environment';

export const authGuard: CanActivateFn = () => {
  const router = inject(Router);
  const token = sessionStorage.getItem(environment.TOKEN_NAME);

  if (!token) {
    router.navigate(['/login']);
    return false;
  }

  const helper = new JwtHelperService();
  if (helper.isTokenExpired(token)) {
    sessionStorage.clear();
    router.navigate(['/login']);
    return false;
  }
  return true;
};
