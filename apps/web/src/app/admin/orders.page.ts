import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, merge, of, switchMap, timer } from 'rxjs';
import { ApiService } from '../core/api.service';
import { errMsg } from '../core/query';
import type { AdminOrder, OrderStatus, PaymentStatus } from '../core/models';
import { formatCents } from '../core/money';
import { Empty, ErrorBox, Loading } from '../shared/feedback';
import { OrderCard } from './order-card';
import { isFinal } from './order-status';

export const POLL_MS = 12_000;
const todayStr = () => new Date().toLocaleDateString('sv-SE'); // YYYY-MM-DD, data local

@Component({
  selector: 'app-orders-page',
  imports: [OrderCard, ErrorBox, Loading, Empty],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-extrabold">Pedidos de hoje</h1>
        <p class="mt-1 text-base text-muted" aria-live="polite">
          {{ open().length }} em andamento · {{ pending() }} com pagamento pendente · atualiza sozinho
        </p>
      </div>
      <button type="button" class="btn btn-secondary" (click)="refresh$.next()"><i class="ph-bold ph-arrow-clockwise" aria-hidden="true"></i>Atualizar</button>
    </div>

    @if (orders()) {
      <dl class="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div class="stat"><dt class="flex items-center gap-2 text-sm text-muted"><i class="ph-bold ph-hourglass-medium text-accent" aria-hidden="true"></i>Em andamento</dt><dd class="mt-1 text-3xl font-extrabold">{{ open().length }}</dd></div>
        <div class="stat"><dt class="flex items-center gap-2 text-sm text-muted"><i class="ph-bold ph-bell-ringing text-accent" aria-hidden="true"></i>Aguardando aceite</dt><dd class="mt-1 text-3xl font-extrabold">{{ groupOf('RECEIVED').length }}</dd></div>
        <div class="stat"><dt class="flex items-center gap-2 text-sm text-muted"><i class="ph-bold ph-hand-coins text-accent" aria-hidden="true"></i>Pagamento pendente</dt><dd class="mt-1 text-3xl font-extrabold">{{ pending() }}</dd></div>
        <div class="stat"><dt class="flex items-center gap-2 text-sm text-muted"><i class="ph-bold ph-receipt text-accent" aria-hidden="true"></i>Total do dia</dt><dd class="mt-1 text-3xl font-extrabold">{{ money(dayTotal()) }}</dd></div>
      </dl>
    }
    @if (loading()) {
      <div class="mt-5"><app-loading /></div>
    }
    @if (loadError(); as e) {
      <app-error-box [message]="e" (retry)="refresh$.next()" />
    }
    @if (actionError()) {
      <p role="alert" class="err my-3"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ actionError() }}</span></p>
    }
    @if (orders() && orders()!.length === 0) {
      <div class="mt-6"><app-empty icon="ph-receipt" title="Nenhum pedido hoje ainda" text="Quando um cliente enviar um pedido, ele aparece aqui." /></div>
    }
    <section aria-label="Em andamento" class="mt-6 grid gap-6">
      @for (g of groups; track g.status) {
        @if (groupOf(g.status).length > 0) {
          <div>
            <h2 class="mb-3 flex items-center gap-2 text-lg font-bold"><i class="ph-bold" [class]="g.icon" aria-hidden="true"></i>{{ g.title }} <span class="chip">{{ groupOf(g.status).length }}</span></h2>
            <ul class="grid gap-4 xl:grid-cols-2">
              @for (o of groupOf(g.status); track o.id) {
                <li><app-order-card [order]="o" [busy]="busy()" (status)="setStatus($event.id, $event.status)" (payment)="setPayment($event.id, $event.paymentStatus)" /></li>
              }
            </ul>
          </div>
        }
      }
    </section>
    @if (closed().length > 0) {
      <section aria-labelledby="fin" class="mt-10">
        <h2 id="fin" class="mb-3 flex items-center gap-2 text-lg font-bold"><i class="ph-bold ph-clock-counter-clockwise" aria-hidden="true"></i>Finalizados <span class="chip">{{ closed().length }}</span></h2>
        <ul class="grid gap-4 xl:grid-cols-2">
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

  protected money = formatCents;
  protected groups: { status: OrderStatus; title: string; icon: string }[] = [
    { status: 'RECEIVED', title: 'Recebidos', icon: 'ph-bell-ringing' },
    { status: 'PREPARING', title: 'Em preparo', icon: 'ph-cooking-pot' },
    { status: 'OUT_FOR_DELIVERY', title: 'Saiu para entrega', icon: 'ph-moped' },
  ];
  protected groupOf = (status: OrderStatus) => this.open().filter((o) => o.status === status);
  protected dayTotal = computed(() => (this.orders() ?? []).filter((o) => o.status !== 'CANCELED').reduce((s, o) => s + o.totalCents, 0));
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
