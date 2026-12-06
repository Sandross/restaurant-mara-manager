import { Component, ElementRef, OnDestroy, OnInit, inject, output, signal, viewChild } from '@angular/core';
import type { Subscription } from 'rxjs';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errMsg } from '../core/query';
import { formatCents } from '../core/money';
import { ErrAria, Field } from '../shared/feedback';
import { CartStore } from './cart.store';
import { lineTotalCents } from './cart';
import { CheckoutErrors, CheckoutForm, buildOrderPayload, validateCheckout } from './checkout';

/** Só segue links do WhatsApp (defesa em profundidade; a API é a origem do link). */
export const isWhatsappUrl = (u: string) => /^https:\/\/(wa\.me|api\.whatsapp\.com)\//.test(u);

@Component({
  selector: 'app-cart-panel',
  imports: [ReactiveFormsModule, Field, ErrAria],
  host: { '(document:keydown.escape)': 'closed.emit()' },
  template: `
    <div role="dialog" aria-modal="true" aria-labelledby="cart-title" class="fixed inset-0 z-20 overflow-y-auto bg-ink">
      <div class="mx-auto max-w-2xl px-4 pb-10">
        <div class="flex items-center justify-between py-4">
          <h2 id="cart-title" #title tabindex="-1" class="text-2xl font-bold outline-none">Seu pedido</h2>
          <button type="button" class="btn btn-secondary" (click)="closed.emit()">Voltar ao cardápio</button>
        </div>

        @if (sent(); as s) {
          <section role="status" class="card mt-4 p-6 text-center">
            <p class="text-5xl" aria-hidden="true">✓</p>
            <h3 id="confirm-title" tabindex="-1" class="mt-2 text-2xl font-bold outline-none">Pedido #{{ s.number }} registrado!</h3>
            <p class="mt-2 text-lg">Em 3 segundos vamos abrir o WhatsApp para você enviar o pedido ao restaurante. Se preferir, toque no botão abaixo.</p>
            @if (isWa(s.url)) {
              <a class="btn btn-primary mt-5 w-full min-h-[56px] text-lg" [href]="s.url">Abrir o WhatsApp agora</a>
            }
          </section>
        } @else {
          @if (errors().cart) {
            <p role="alert" class="err mb-3">⚠ {{ errors().cart }}</p>
          }
          <ul class="card divide-y divide-line">
            @for (l of cart.lines(); track l.menuItemId) {
              <li class="p-4">
                <div class="flex justify-between gap-3">
                  <p class="text-lg font-semibold">{{ l.name }}</p>
                  <p class="text-lg font-semibold">{{ money(lineTotal(l)) }}</p>
                </div>
                <p class="text-base text-neutral-300">{{ money(l.priceCents) }} cada</p>
                <div class="mt-3 flex items-center gap-3">
                  <button type="button" class="btn btn-secondary" [attr.aria-label]="'Diminuir ' + l.name"
                    (click)="cart.dispatch({ type: 'setQty', menuItemId: l.menuItemId, qty: l.qty - 1 })">−</button>
                  <span class="min-w-10 text-center text-xl font-bold" [attr.aria-label]="'Quantidade: ' + l.qty">{{ l.qty }}</span>
                  <button type="button" class="btn btn-secondary" [attr.aria-label]="'Aumentar ' + l.name"
                    (click)="cart.dispatch({ type: 'setQty', menuItemId: l.menuItemId, qty: l.qty + 1 })">+</button>
                  <button type="button" class="btn btn-danger ml-auto" [attr.aria-label]="'Remover ' + l.name"
                    (click)="cart.dispatch({ type: 'remove', menuItemId: l.menuItemId })">Remover</button>
                </div>
              </li>
            }
          </ul>
          <p class="mt-4 flex justify-between text-2xl font-bold" aria-live="polite">
            <span>Total</span>
            <span class="text-accent">{{ money(cart.totalCents()) }}</span>
          </p>

          <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="mt-6">
            <app-field fieldId="f-name" label="Seu nome" [error]="errors().name">
              <input id="f-name" formControlName="name" class="field" autocomplete="name" [appErr]="errors().name" />
            </app-field>
            <app-field fieldId="f-phone" label="Telefone com DDD" [error]="errors().phone">
              <input id="f-phone" formControlName="phone" class="field" type="tel" inputmode="tel" autocomplete="tel" placeholder="31 99999-9999" [appErr]="errors().phone" />
            </app-field>

            <fieldset class="mb-4">
              <legend class="label">Como você quer receber?</legend>
              <div class="grid grid-cols-2 gap-3">
                @for (t of types; track t.value) {
                  <label class="btn min-h-[56px] cursor-pointer border-2" [class]="type === t.value ? 'border-accent bg-accent/15' : 'border-line'">
                    <input type="radio" formControlName="type" [value]="t.value" class="sr-only" />
                    <span>{{ type === t.value ? '✓ ' : '' }}{{ t.label }}</span>
                  </label>
                }
              </div>
            </fieldset>

            @if (type === 'DELIVERY') {
              <app-field fieldId="f-address" label="Endereço de entrega (obrigatório)" [error]="errors().address" hint="Ex.: Rua das Flores, 45, Riviera, perto da padaria. Informe rua, número e bairro.">
                <textarea id="f-address" formControlName="address" class="field" rows="3" autocomplete="street-address" placeholder="Rua, número, bairro" [appErr]="errors().address" [appHint]="true"></textarea>
              </app-field>
            } @else {
              <p class="card mb-4 p-4 text-base">Retire na Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG.</p>
            }

            <app-field fieldId="f-notes" label="Observações (opcional)">
              <textarea id="f-notes" formControlName="notes" class="field" rows="2" placeholder="Ex.: sem cebola"></textarea>
            </app-field>

            @if (submitError()) {
              <p role="alert" class="err mb-3 text-lg">⚠ {{ submitError() }}</p>
            }
            <button type="submit" class="btn btn-primary w-full min-h-[56px] text-lg" [disabled]="pending()">
              {{ pending() ? 'Enviando...' : 'Enviar pedido pelo WhatsApp' }}
            </button>
            <p class="mt-3 text-center text-base text-neutral-300">Você será levado ao WhatsApp com o pedido pronto. Pagamento na entrega/retirada.</p>
          </form>
        }
      </div>
    </div>
  `,
})
export class CartPanel implements OnInit, OnDestroy {
  readonly closed = output<void>();
  protected cart = inject(CartStore);
  private api = inject(ApiService);
  private titleRef = viewChild.required<ElementRef<HTMLElement>>('title');
  private sub?: Subscription;
  private redirectTimer?: ReturnType<typeof setTimeout>;

  protected form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    phone: new FormControl('', { nonNullable: true }),
    type: new FormControl<CheckoutForm['type']>('DELIVERY', { nonNullable: true }),
    address: new FormControl('', { nonNullable: true }),
    notes: new FormControl('', { nonNullable: true }),
  });
  protected types = [
    { value: 'DELIVERY', label: 'Entrega' },
    { value: 'PICKUP', label: 'Retirada' },
  ] as const;
  protected errors = signal<CheckoutErrors>({});
  protected pending = signal(false);
  protected sent = signal<{ number: number; url: string } | null>(null);
  protected submitError = signal('');
  protected isWa = isWhatsappUrl;
  protected money = formatCents;
  protected lineTotal = lineTotalCents;

  get type() {
    return this.form.controls.type.value;
  }

  ngOnInit() {
    queueMicrotask(() => this.titleRef().nativeElement.focus());
    document.body.style.overflow = 'hidden';
  }
  ngOnDestroy() {
    document.body.style.overflow = '';
    this.sub?.unsubscribe();
    clearTimeout(this.redirectTimer);
  }

  protected redirect(url: string) {
    window.location.assign(url);
  }

  onSubmit() {
    if (this.pending() || this.sent()) return;
    const errs = validateCheckout(this.form.getRawValue(), this.cart.lines());
    this.errors.set(errs);
    const first = Object.keys(errs)[0];
    if (first) {
      document.getElementById(first === 'cart' ? 'cart-title' : 'f-' + first)?.focus();
      return;
    }
    this.pending.set(true);
    this.submitError.set('');
    this.sub = this.api.createOrder(buildOrderPayload(this.form.getRawValue(), this.cart.lines())).subscribe({
      next: (res) => {
        this.cart.dispatch({ type: 'clear' });
        this.pending.set(false);
        this.sent.set({ number: res.number, url: res.whatsappUrl });
        setTimeout(() => document.getElementById('confirm-title')?.focus());
        if (isWhatsappUrl(res.whatsappUrl)) {
          this.redirectTimer = setTimeout(() => this.redirect(res.whatsappUrl), 3000);
        }
      },
      error: (e) => {
        this.pending.set(false);
        this.submitError.set(errMsg(e));
      },
    });
  }
}
