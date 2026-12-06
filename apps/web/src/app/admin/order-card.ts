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

@Component({
  selector: 'app-order-card',
  template: `
    <div class="card p-4" role="group" [attr.aria-label]="'Pedido ' + order().number + ' de ' + order().customerName">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-xl font-bold">#{{ order().number }} · {{ order().customerName }}</p>
          <p class="text-base text-neutral-300">{{ time() }} · {{ order().type === 'DELIVERY' ? 'Entrega' : 'Retirada' }}</p>
        </div>
        <p class="text-xl font-bold text-accent">{{ money(order().totalCents) }}</p>
      </div>

      <div class="mt-2 flex flex-wrap gap-2">
        <p class="inline-block rounded-lg border-2 border-white px-3 py-1 text-base font-semibold" data-testid="status">Pedido: {{ statusLabel() }}</p>
        <p class="inline-block rounded-lg border-2 px-3 py-1 text-base font-semibold" [class]="paid() ? 'border-white' : 'border-dashed border-white'" data-testid="payment">
          {{ paid() ? '✓ Pagamento: pago' : '⏳ Pagamento: pendente' }}{{ methodLabel() ? ' (' + methodLabel() + ')' : '' }}
        </p>
      </div>

      <ul class="mt-3 text-base">
        @for (i of order().items; track $index) {
          <li>{{ i.qty }}x {{ i.name }}{{ i.notes ? ' (' + i.notes + ')' : '' }}</li>
        }
      </ul>
      @if (order().type === 'DELIVERY' && order().address) {
        <p class="mt-2 text-base">📍 {{ order().address }}</p>
      }
      @if (order().notes) {
        <p class="mt-1 text-base">📝 {{ order().notes }}</p>
      }
      <p class="mt-1 text-base"><a class="underline" [href]="'tel:' + order().customerPhone">📞 {{ order().customerPhone }}</a></p>

      <div class="mt-4 grid gap-3">
        @if (next(); as n) {
          <button type="button" class="btn btn-primary w-full min-h-[56px]" [disabled]="busy()" (click)="status.emit({ id: order().id, status: n })">
            {{ order().status === 'RECEIVED' ? 'Aceitar e começar preparo' : nextLabel(n) }}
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
  protected nextLabel = (s: OrderStatus) => NEXT_ACTION_LABEL[s];
  protected time = computed(() => new Date(this.order().createdAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }));

  protected cancel() {
    if (window.confirm(`Cancelar o pedido #${this.order().number}?`)) {
      this.status.emit({ id: this.order().id, status: 'CANCELED' });
    }
  }
}
