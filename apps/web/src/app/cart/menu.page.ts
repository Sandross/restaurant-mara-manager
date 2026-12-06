import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Query } from '../core/query';
import { formatCents } from '../core/money';
import { Brand } from '../shared/brand';
import { ErrorBox, Loading } from '../shared/feedback';
import { CartStore } from './cart.store';
import { CartPanel } from './cart-panel';

@Component({
  selector: 'app-menu-page',
  imports: [Brand, ErrorBox, Loading, CartPanel],
  template: `
    <div class="mx-auto max-w-2xl pb-28">
      <header class="flex items-center justify-between px-4 py-4 border-b border-line">
        <app-brand />
      </header>
      <main id="conteudo" tabindex="-1" class="px-4 outline-none">
        <h1 class="mt-5 text-2xl font-bold">Cardápio do dia</h1>
        @if (dateLabel()) {
          <p class="text-base text-neutral-300 first-letter:uppercase">{{ dateLabel() }}</p>
        }

        @if (q.loading()) {
          <app-loading label="Carregando o cardápio..." />
        }
        @if (q.error(); as e) {
          <app-error-box [message]="e" (retry)="q.load()" />
        }
        @if (q.data(); as menu) {
          @if (!canOrder()) {
            <div role="status" class="card mt-5 p-5 text-center text-lg">
              {{ menu.isOpen ? 'Ainda não publicamos o cardápio de hoje. Volte daqui a pouco!' : 'Hoje não estamos recebendo pedidos pelo site. Volte amanhã!' }}
            </div>
          }
          <ul class="mt-4 grid gap-4">
            @for (item of menu.items; track item.id) {
              <li class="card overflow-hidden">
                @if (item.photoUrl) {
                  <img [src]="item.photoUrl" [alt]="'Foto de ' + item.name" loading="lazy" class="h-48 w-full object-cover" />
                } @else {
                  <div class="h-24 w-full bg-black/40 grid place-items-center font-script text-2xl text-neutral-400" aria-hidden="true">Dona Mara</div>
                }
                <div class="p-4">
                  <div class="flex items-start justify-between gap-3">
                    <h2 class="text-xl font-bold">{{ item.name }}</h2>
                    <p class="rounded-lg bg-accent px-3 py-1 text-2xl font-extrabold text-black whitespace-nowrap" [attr.aria-label]="'Preço: ' + money(item.priceCents)">{{ money(item.priceCents) }}</p>
                  </div>
                  <p class="mt-1 text-base text-neutral-300">{{ item.description }}</p>
                  <div class="mt-4 flex items-center gap-3">
                    @if (cart.qtyOf(item.id) === 0) {
                      <button type="button" class="btn btn-primary w-full" [disabled]="!canOrder()" (click)="cart.dispatch({ type: 'add', item })">
                        Adicionar ao pedido
                      </button>
                    } @else {
                      <button type="button" class="btn btn-secondary" [attr.aria-label]="'Diminuir ' + item.name"
                        (click)="cart.dispatch({ type: 'setQty', menuItemId: item.id, qty: cart.qtyOf(item.id) - 1 })">−</button>
                      <span class="min-w-10 text-center text-xl font-bold" aria-live="polite" [attr.aria-label]="cart.qtyOf(item.id) + ' no pedido'">{{ cart.qtyOf(item.id) }}</span>
                      <button type="button" class="btn btn-primary" [attr.aria-label]="'Aumentar ' + item.name"
                        (click)="cart.dispatch({ type: 'add', item })">+</button>
                    }
                  </div>
                </div>
              </li>
            }
          </ul>
        }
      </main>

      @if (cart.count() > 0 && !open()) {
        <div class="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ink/95 p-3 backdrop-blur">
          <button type="button" class="btn btn-primary mx-auto flex w-full max-w-2xl justify-between" (click)="open.set(true)">
            <span>Ver pedido ({{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'itens' }})</span>
            <span>{{ money(cart.totalCents()) }}</span>
          </button>
        </div>
      }
      @if (open()) {
        <app-cart-panel (closed)="open.set(false)" />
      }
      <footer class="px-4 pt-8 text-center text-base text-neutral-400">Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG</footer>
    </div>
  `,
})
export class MenuPage implements OnInit {
  protected cart = inject(CartStore);
  private api = inject(ApiService);
  protected q = new Query(() => this.api.getPublicMenu());
  protected open = signal(false);
  protected money = formatCents;

  protected canOrder = computed(() => {
    const m = this.q.data();
    return !!m && m.isOpen && m.items.length > 0;
  });
  protected dateLabel = computed(() => {
    const m = this.q.data();
    return m ? new Date(m.date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  });

  constructor() {
    effect(() => {
      const m = this.q.data();
      if (m) this.cart.dispatch({ type: 'sync', available: m.items });
    });
  }

  ngOnInit() {
    this.q.load();
  }
}
