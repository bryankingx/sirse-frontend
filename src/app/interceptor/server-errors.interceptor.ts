import {
  HttpEvent,
  HttpHandler,
  HttpInterceptor,
  HttpRequest,
} from '@angular/common/http';
import { MatSnackBar } from '@angular/material/snack-bar';
import { Router } from '@angular/router';
import { EMPTY, Observable, catchError, retry, throwError } from 'rxjs';
import { Injectable } from '@angular/core';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ServerErrorsInterceptor implements HttpInterceptor {
  constructor(private snackBar: MatSnackBar, private router: Router) {}

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    return next.handle(req).pipe(
      retry(environment.RETRY),
      catchError((err) => {
        const msg = err?.error?.message || err?.message || 'Error de servidor';
        if (err.status === 401 || err.status === 403) {
          sessionStorage.clear();
          this.snackBar.open(msg, 'Sesión', { duration: 4000 });
          this.router.navigate(['/login']);
        } else if (err.status === 400) {
          this.snackBar.open(msg, 'Error 400', { duration: 4000 });
        } else if (err.status === 404) {
          this.snackBar.open('Recurso no encontrado', '404', { duration: 4000 });
        } else if (err.status >= 500) {
          this.snackBar.open(msg, 'Error 500', { duration: 4000 });
        } else {
          this.snackBar.open(msg, 'Error', { duration: 4000 });
        }
        return throwError(() => err);
      })
    );
  }
}
