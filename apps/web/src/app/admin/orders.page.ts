import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { ApiService } from '../core/api.service';
import { errMsg } from '../core/query';
import type { AdminOrder, OrderStatus, PaymentStatus } from '../core/models';
import { ErrorBox, Loading } from '../shared/feedback';
import { OrderCard } from './order-card';
import { isFinal } from './order-status';

export const POLL_MS = 12_000;
const todayStr = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, data local

@Component({
  selector: 'app-orders-page',
  imports: [OrderCard, ErrorBox, Loading],
  template: `
    <div class="flex items-end justify-between gap-3">
      <h1 class="text-2xl font-bold">Pedidos de hoje</h1>
      <button type="button" class="btn btn-secondary" (click)="refresh$.next()">Atualizar</button>
    </div>
    <p class="mt-1 text-base text-neutral-300" aria-live="polite">
      {{ open().length }} em andamento · {{ pending() }} com pagamento pendente · atualiza sozinho
    </p>
    @if (loading()) {
      <app-loading />
    }
    @if (loadError(); as e) {
      <app-error-box [message]="e" (retry)="refresh$.next()" />
    }
    @if (actionError()) {
      <p role="alert" class="err my-3">⚠ {{ actionError() }}</p>
    }
    @if (orders() && orders()!.length === 0) {
      <p class="card mt-5 p-5 text-center text-lg">Nenhum pedido hoje ainda.</p>
    }
    <section aria-label="Em andamento" class="mt-4">
      <ul class="grid gap-4">
        @for (o of open(); track o.id) {
          <li><app-order-card [order]="o" [busy]="busy()" (status)="setStatus($event.id, $event.status)" (payment)="setPayment($event.id, $event.paymentStatus)" /></li>
        }
      </ul>
    </section>
    @if (closed().length > 0) {
      <section aria-labelledby="fin" class="mt-8">
        <h2 id="fin" class="mb-3 text-xl font-bold">Finalizados</h2>
        <ul class="grid gap-4">
          @for (o of closed(); track o.id) {
            <li><app-order-card [order]="o" [busy]="busy()" (status)="setStatus($event.id, $event.status)" (payment)="setPayment($event.id, $event.paymentStatus)" /></li>
          }
        </ul>
      </section>
    }
  `,
})
export class OrdersPage implements OnInit {
  private api = inject(ApiService);
  private destroyRef = inject(DestroyRef);

  readonly refresh$ = new Subject<void>();
  protected orders = signal<AdminOrder[] | undefined>(undefined);
  protected loading = signal(true);
  protected loadError = signal<string | null>(null);
  protected actionError = signal('');
  protected busy = signal(false);

  protected open = computed(() => (this.orders() ?? []).filter((o) => !isFinal(o.status)));
  protected closed = computed(() => (this.orders() ?? []).filter((o) => isFinal(o.status)));
  protected pending = computed(() => (this.orders() ?? []).filter((o) => o.paymentStatus === 'PENDING' && o.status !== 'CANCELED').length);

  ngOnInit() {
    // Polling de 12 s + atualização manual; um erro não encerra o fluxo.
    merge(timer(0, POLL_MS), this.refresh$)
      .pipe(
        switchMap(() =>
          this.api.listOrders(todayStr()).pipe(
            catchError((e) => {
              this.loadError.set(errMsg(e));
              this.loading.set(false);
              return of(null);
            }),
          ),
        ),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((list) => {
        if (!list) return;
        this.orders.set(list);
        this.loadError.set(null);
        this.loading.set(false);
      });
  }

  setStatus(id: string, status: OrderStatus) {
    this.mutate(this.api.setOrderStatus(id, status));
  }
  setPayment(id: string, p: PaymentStatus) {
    this.mutate(this.api.setOrderPayment(id, p, p === 'PAID' ? 'CASH' : undefined));
  }
  private mutate(call: ReturnType<ApiService['setOrderStatus']>) {
    this.busy.set(true);
    this.actionError.set('');
    call.subscribe({
      next: () => {
        this.busy.set(false);
        this.refresh$.next();
      },
      error: (e) => {
        this.busy.set(false);
        this.actionError.set(errMsg(e));
      },
    });
  }
}
