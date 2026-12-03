import { HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';

export class IncidentRequestError extends Error {
  constructor(
    readonly status: number,
    readonly detail: string | null,
    message: string,
  ) {
    super(message);
    this.name = 'IncidentRequestError';
  }
}

export const failWithDetail =
  (operation: string) =>
  (error: HttpErrorResponse): Observable<never> => {
    const detail =
      typeof error.error?.detail === 'string' && error.error.detail ? error.error.detail : null;
    return throwError(
      () => new IncidentRequestError(error.status, detail, `${operation}: ${error.status}`),
    );
  };
