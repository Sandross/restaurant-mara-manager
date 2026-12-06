import { signal } from '@angular/core';
import { Observable } from 'rxjs';

export const errMsg = (e: unknown) => (e instanceof Error ? e.message : 'Algo deu errado. Tente novamente.');

/** Estado assíncrono mínimo baseado em signals (dados, carregando, erro). */
export class Query<T> {
  readonly data = signal<T | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  constructor(private fetcher: () => Observable<T>) {}

  load(): void {
    if (this.data() === undefined) this.loading.set(true);
    this.fetcher().subscribe({
      next: (d) => {
        this.data.set(d);
        this.error.set(null);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(errMsg(e));
        this.loading.set(false);
      },
    });
  }
}
