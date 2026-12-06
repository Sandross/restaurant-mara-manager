import { Component, computed, input, output } from '@angular/core';
import { formatCents } from '../core/money';
import type { AdminOrder, OrderStatus, PaymentMethod, PaymentStatus } from '../core/models';
import { NEXT_ACTION_LABEL, STATUS_LABEL, isFinal, nextStatus } from './order-status';

const PAYMENT_METHOD_LABEL: Record<PaymentMethod, string> = {
  CASH: 'Dinheiro',
  PIX: 'Pix',
  CARD: 'Cartão',
  OTHER: 'Outro',
};

const RAIL: Record<OrderStatus, string> = {
  RECEIVED: 'border-l-accent',
  PREPARING: 'border-l-accent/60',
  OUT_FOR_DELIVERY: 'border-l-white/70',
  DELIVERED: 'border-l-ok/70',
  CANCELED: 'border-l-danger/70 opacity-80',
};
const ICON: Record<OrderStatus, string> = {
  RECEIVED: 'ph-bell-ringing',
  PREPARING: 'ph-cooking-pot',
  OUT_FOR_DELIVERY: 'ph-moped',
  DELIVERED: 'ph-check-circle',
  CANCELED: 'ph-x-circle',
};
const BADGE: Record<OrderStatus, string> = {
  RECEIVED: 'border-accent text-accent',
  PREPARING: 'border-accent/60 text-white',
  OUT_FOR_DELIVERY: 'border-white/70 text-white',
  DELIVERED: 'border-ok/70 text-ok',
  CANCELED: 'border-danger/70 text-danger',
};

@Component({
  selector: 'app-order-card',
  template: `
    <div class="card overflow-hidden border-l-4 p-5" [class]="rail()" role="group" [attr.aria-label]="'Pedido ' + order().number + ' de ' + order().customerName">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xl font-extrabold leading-tight">#{{ order().number }} · {{ order().customerName }}</p>
          <p class="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
            <i class="ph-bold" [class]="order().type === 'DELIVERY' ? 'ph-moped' : 'ph-storefront'" aria-hidden="true"></i>{{ time() }} · {{ order().type === 'DELIVERY' ? 'Entrega' : 'Retirada' }}
          </p>
        </div>
        <p class="text-2xl font-extrabold tracking-tight text-accent">{{ money(order().totalCents) }}</p>
      </div>

      <div class="mt-2 flex flex-wrap gap-2">
        <p class="badge" [class]="badgeTone()" data-testid="status"><i class="ph-bold" [class]="statusIcon()" aria-hidden="true"></i>Pedido: {{ statusLabel() }}</p>
        <p class="badge" [class]="paid() ? 'border-ok/70 text-ok' : 'border-dashed border-line-strong text-white'" data-testid="payment">
          {{ paid() ? '✓ Pagamento: pago' : '⏳ Pagamento: pendente' }}{{ methodLabel() ? ' (' + methodLabel() + ')' : '' }}
        </p>
      </div>

      <ul class="mt-4 grid gap-1 rounded-xl bg-ink/60 p-3 text-base">
        @for (i of order().items; track $index) {
          <li>{{ i.qty }}x {{ i.name }}{{ i.notes ? ' (' + i.notes + ')' : '' }}</li>
        }
      </ul>
      @if (order().type === 'DELIVERY' && order().address) {
        <p class="mt-3 flex gap-2 text-base"><i class="ph-bold ph-map-pin mt-0.5 text-accent" aria-hidden="true"></i><span>{{ order().address }}</span></p>
      }
      @if (order().notes) {
        <p class="mt-1 flex gap-2 text-base"><i class="ph-bold ph-note-pencil mt-0.5 text-accent" aria-hidden="true"></i><span>{{ order().notes }}</span></p>
      }
      <p class="mt-1 text-base"><a class="inline-flex items-center gap-2 underline decoration-line-strong underline-offset-4 hover:decoration-white" [href]="'tel:' + order().customerPhone"><i class="ph-bold ph-phone text-accent" aria-hidden="true"></i>{{ order().customerPhone }}</a></p>

      <div class="mt-4 grid gap-3">
        @if (next(); as n) {
          <button type="button" class="btn btn-primary w-full min-h-[56px]" [disabled]="busy()" (click)="status.emit({ id: order().id, status: n })">
            <i class="ph-bold ph-arrow-circle-right" aria-hidden="true"></i>{{ order().status === 'RECEIVED' ? 'Aceitar e começar preparo' : nextLabel(n) }}
          </button>
        }
        <div class="grid grid-cols-2 gap-3">
          <button type="button" class="btn" [class]="paid() ? 'btn-secondary' : 'btn-primary'" [disabled]="busy()" [attr.aria-pressed]="paid()"
            (click)="payment.emit({ id: order().id, paymentStatus: paid() ? 'PENDING' : 'PAID' })">
            {{ paid() ? '✓ Pago (desfazer)' : 'Marcar como pago' }}
          </button>
          @if (!final()) {
            <button type="button" class="btn btn-danger" [disabled]="busy()" (click)="cancel()">Cancelar</button>
          } @else {
            <span></span>
          }
        </div>
      </div>
    </div>
  `,
})
export class OrderCard {
  readonly order = input.required<AdminOrder>();
  readonly busy = input(false);
  readonly status = output<{ id: string; status: OrderStatus }>();
  readonly payment = output<{ id: string; paymentStatus: PaymentStatus }>();

  protected money = formatCents;
  protected next = computed(() => nextStatus(this.order().status, this.order().type));
  protected paid = computed(() => this.order().paymentStatus === 'PAID');
  protected final = computed(() => isFinal(this.order().status));
  protected statusLabel = computed(() => STATUS_LABEL[this.order().status]);
  protected methodLabel = computed(() => {
    const m = this.order().paymentMethod;
    return m ? PAYMENT_METHOD_LABEL[m] : '';
  });
  protected statusIcon = computed(() => ICON[this.order().status]);
  protected rail = computed(() => RAIL[this.order().status]);
  protected badgeTone = computed(() => BADGE[this.order().status]);
  protected nextLabel = (s: OrderStatus) => NEXT_ACTION_LABEL[s];
  protected time = computed(() => new Date(this.order().createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));

  protected cancel() {
    if (window.confirm(`Cancelar o pedido #${this.order().number}?`)) {
      this.status.emit({ id: this.order().id, status: 'CANCELED' });
    }
  }
}
