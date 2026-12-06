import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { ApiError } from './api-error';
import { AuthService } from './auth.service';

/** Anexa o token do admin somente nas rotas `/admin` da própria API (nunca no PUT pré-assinado do S3). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith(`${environment.apiUrl}/admin`)) return next(req);
  return from(inject(AuthService).getToken()).pipe(
    switchMap((token) => next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req)),
  );
};

/** Converte falhas HTTP em ApiError com mensagem em português. */
export const errorInterceptor: HttpInterceptorFn = (req, next) =>
  next(req).pipe(
    catchError((e: unknown) => {
      if (!(e instanceof HttpErrorResponse)) return throwError(() => e);
      if (e.status === 0) {
        return throwError(() => new ApiError(0, 'Sem conexão com o servidor. Verifique a internet e tente de novo.'));
      }
      const body = (e.error ?? {}) as { message?: string | string[]; errors?: unknown };
      const msg = Array.isArray(body.message) ? body.message.join(' ') : body.message;
      return throwError(() => new ApiError(e.status, msg ?? 'Algo deu errado. Tente novamente.', body.errors));
    }),
  );
