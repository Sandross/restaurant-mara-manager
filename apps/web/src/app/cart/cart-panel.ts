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
    <div role="dialog" aria-modal="true" aria-labelledby="cart-title" class="fade-in fixed inset-0 z-20 bg-black/75 backdrop-blur-sm">
      <div class="sheet absolute inset-x-0 bottom-0 max-h-[94dvh] overflow-y-auto rounded-t-3xl border-t border-line-strong bg-ink md:inset-y-0 md:left-auto md:max-h-none md:w-[520px] md:rounded-none md:border-l md:border-t-0">
        <div class="px-5 pb-10">
          <div class="sticky top-0 z-10 -mx-5 mb-2 flex items-center justify-between gap-3 bg-ink/95 px-5 py-4 backdrop-blur">
            <h2 id="cart-title" #title tabindex="-1" class="whitespace-nowrap text-2xl font-extrabold outline-none">Seu pedido</h2>
            <button type="button" class="btn btn-secondary whitespace-nowrap px-4" (click)="closed.emit()"><i class="ph-bold ph-arrow-left" aria-hidden="true"></i>Voltar ao cardápio</button>
          </div>

          @if (sent(); as s) {
            <section role="status" class="card mt-4 p-6 text-center">
              <span class="mx-auto grid size-16 place-items-center rounded-full bg-ok/15 text-ok"><i class="ph-fill ph-check-circle text-5xl" aria-hidden="true"></i></span>
              <h3 id="confirm-title" tabindex="-1" class="mt-4 text-2xl font-extrabold outline-none">Pedido #{{ s.number }} registrado!</h3>
              <p class="mt-2 text-lg text-muted">Em 3 segundos vamos abrir o WhatsApp para você enviar o pedido ao restaurante. Se preferir, toque no botão abaixo.</p>
              @if (isWa(s.url)) {
                <a class="btn btn-primary mt-6 w-full min-h-[56px] text-lg" [href]="s.url"><i class="ph-bold ph-whatsapp-logo" aria-hidden="true"></i>Abrir o WhatsApp agora</a>
              }
            </section>
          } @else {
            @if (errors().cart) {
              <p role="alert" class="err mb-3"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ errors().cart }}</span></p>
            }
            <ul class="card divide-y divide-line">
              @for (l of cart.lines(); track l.menuItemId) {
                <li class="p-4">
                  <div class="flex justify-between gap-3">
                    <p class="text-lg font-semibold">{{ l.name }}</p>
                    <p class="text-lg font-bold">{{ money(lineTotal(l)) }}</p>
                  </div>
                  <p class="text-sm text-muted">{{ money(l.priceCents) }} cada</p>
                  <div class="mt-3 flex items-center gap-2">
                    <button type="button" class="btn btn-secondary btn-icon" [attr.aria-label]="'Diminuir ' + l.name"
                      (click)="cart.dispatch({ type: 'setQty', menuItemId: l.menuItemId, qty: l.qty - 1 })"><i class="ph-bold ph-minus" aria-hidden="true"></i></button>
                    <span class="min-w-10 text-center text-xl font-bold" [attr.aria-label]="'Quantidade: ' + l.qty">{{ l.qty }}</span>
                    <button type="button" class="btn btn-secondary btn-icon" [attr.aria-label]="'Aumentar ' + l.name"
                      (click)="cart.dispatch({ type: 'setQty', menuItemId: l.menuItemId, qty: l.qty + 1 })"><i class="ph-bold ph-plus" aria-hidden="true"></i></button>
                    <button type="button" class="btn btn-danger ml-auto" [attr.aria-label]="'Remover ' + l.name"
                      (click)="cart.dispatch({ type: 'remove', menuItemId: l.menuItemId })"><i class="ph-bold ph-trash" aria-hidden="true"></i>Remover</button>
                  </div>
                </li>
              }
            </ul>
            <p class="mt-5 flex items-baseline justify-between rounded-2xl border border-accent/40 bg-accent/10 px-5 py-4 text-2xl font-extrabold" aria-live="polite">
              <span>Total</span>
              <span class="text-accent">{{ money(cart.totalCents()) }}</span>
            </p>

            <form [formGroup]="form" (ngSubmit)="onSubmit()" novalidate class="mt-8">
              <h3 class="mb-3 text-xl font-bold">Seus dados</h3>
              <app-field fieldId="f-name" label="Seu nome" [error]="errors().name">
                <input id="f-name" formControlName="name" class="field" autocomplete="name" [appErr]="errors().name" />
              </app-field>
              <app-field fieldId="f-phone" label="Telefone com DDD" [error]="errors().phone">
                <input id="f-phone" formControlName="phone" class="field" type="tel" inputmode="tel" autocomplete="tel" placeholder="31 99999-9999" [appErr]="errors().phone" />
              </app-field>

              <fieldset class="mb-5">
                <legend class="label">Como você quer receber?</legend>
                <div class="grid grid-cols-2 gap-3">
                  @for (t of types; track t.value) {
                    <label class="btn min-h-[60px] cursor-pointer border-2 transition" [class]="type === t.value ? 'border-accent bg-accent/15 text-white' : 'border-line-strong bg-raised text-muted hover:text-white'">
                      <input type="radio" formControlName="type" [value]="t.value" class="sr-only" />
                      <i class="ph-bold" [class]="t.value === 'DELIVERY' ? 'ph-moped' : 'ph-storefront'" aria-hidden="true"></i>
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
                <p class="card mb-5 flex items-start gap-3 p-4 text-base"><i class="ph-bold ph-map-pin mt-0.5 text-accent" aria-hidden="true"></i>Retire na Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG.</p>
              }

              <app-field fieldId="f-notes" label="Observações (opcional)">
                <textarea id="f-notes" formControlName="notes" class="field" rows="2" placeholder="Ex.: sem cebola"></textarea>
              </app-field>

              @if (submitError()) {
                <p role="alert" class="err mb-3 text-lg"><i class="ph-bold ph-warning-circle mt-1" aria-hidden="true"></i><span>{{ submitError() }}</span></p>
              }
              <button type="submit" class="btn btn-primary w-full min-h-[60px] text-lg" [disabled]="pending()">
                <i class="ph-bold ph-whatsapp-logo" aria-hidden="true"></i>{{ pending() ? 'Enviando...' : 'Enviar pedido pelo WhatsApp' }}
              </button>
              <p class="mt-3 text-center text-sm text-muted">Você será levado ao WhatsApp com o pedido pronto. Pagamento na entrega/retirada.</p>
            </form>
          }
        </div>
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
