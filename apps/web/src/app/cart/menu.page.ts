import { Component, OnInit, computed, effect, inject, signal } from '@angular/core';
import { ApiService } from '../core/api.service';
import { Query } from '../core/query';
import { formatCents } from '../core/money';
import { dayLabel } from '../admin/hours';
import { Brand } from '../shared/brand';
import { Empty, ErrorBox } from '../shared/feedback';
import { CartStore } from './cart.store';
import { CartPanel } from './cart-panel';

@Component({
  selector: 'app-menu-page',
  imports: [Brand, ErrorBox, Empty, CartPanel],
  template: `
    <div class="mx-auto max-w-4xl pb-32">
      <header class="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-ink/85 px-4 py-3 backdrop-blur">
        <app-brand [small]="true" />
        @if (canOrder()) {
          <span class="chip whitespace-nowrap border-ok/50 text-ok"><i class="ph-fill ph-check-circle" aria-hidden="true"></i>Recebendo pedidos</span>
        }
      </header>
      <main id="conteudo" tabindex="-1" class="px-4 outline-none">
        <section class="pb-2 pt-7">
          <h1 class="text-3xl font-extrabold sm:text-4xl">Cardápio do dia</h1>
          @if (dateLabel()) {
            <p class="mt-1 text-base text-muted first-letter:uppercase">{{ dateLabel() }}</p>
          }
          <p class="mt-4 flex flex-wrap gap-2">
            @if (todayHours(); as h) {
              <span class="chip"><i class="ph-bold ph-clock" aria-hidden="true"></i>Hoje: {{ h }}</span>
            }
            <span class="chip"><i class="ph-bold ph-moped" aria-hidden="true"></i>Entrega ou retirada</span>
            <span class="chip"><i class="ph-bold ph-hand-coins" aria-hidden="true"></i>Pagamento na entrega</span>
          </p>
        </section>

        @if (q.loading()) {
          <ul class="mt-5 grid gap-4 sm:grid-cols-2" role="status" aria-label="Carregando o cardápio">
            <li class="skeleton h-80" aria-hidden="true"></li>
            <li class="skeleton h-80" aria-hidden="true"></li>
          </ul>
        }
        @if (q.error(); as e) {
          <app-error-box [message]="e" (retry)="q.load()" />
        }
        @if (q.data(); as menu) {
          @if (!canOrder()) {
            <div role="status" class="mt-6">
              <app-empty icon="ph-storefront" [title]="menu.isOpen ? 'Cardápio ainda não publicado' : closedTitle()"
                [text]="menu.isOpen ? 'Ainda não publicamos o cardápio de hoje. Volte daqui a pouco!' : closedText()" />
            </div>
          }
          <ul class="page-enter mt-5 grid gap-5 sm:grid-cols-2">
            @for (item of menu.items; track item.id; let i = $index) {
              <li class="card flex flex-col overflow-hidden transition duration-300 hover:-translate-y-0.5 hover:border-line-strong"
                [class.border-accent]="cart.qtyOf(item.id) > 0" [style.--i]="i">
                @if (item.photoUrl) {
                  <img [src]="item.photoUrl" [alt]="'Foto de ' + item.name" loading="lazy" class="aspect-[16/10] w-full object-cover" />
                } @else {
                  <div class="grid aspect-[16/10] w-full place-items-center bg-gradient-to-br from-raised to-ink" aria-hidden="true">
                    <i class="ph-fill ph-bowl-food text-5xl text-line-strong"></i>
                  </div>
                }
                <div class="flex flex-1 flex-col p-5">
                  <h2 class="text-xl font-bold">{{ item.name }}</h2>
                  <p class="mt-1 flex-1 text-base leading-relaxed text-muted">{{ item.description }}</p>
                  <p class="mt-4 text-3xl font-extrabold tracking-tight text-accent" [attr.aria-label]="'Preço: ' + money(item.priceCents)">{{ money(item.priceCents) }}</p>
                  <div class="mt-4 flex items-center gap-3">
                    @if (cart.qtyOf(item.id) === 0) {
                      <button type="button" class="btn btn-primary w-full min-h-[56px]" [disabled]="!canOrder()" (click)="cart.dispatch({ type: 'add', item })">
                        <i class="ph-bold ph-plus" aria-hidden="true"></i>Adicionar ao pedido
                      </button>
                    } @else {
                      <button type="button" class="btn btn-secondary min-h-[56px]" [attr.aria-label]="'Diminuir ' + item.name"
                        (click)="cart.dispatch({ type: 'setQty', menuItemId: item.id, qty: cart.qtyOf(item.id) - 1 })"><i class="ph-bold ph-minus" aria-hidden="true"></i></button>
                      @for (q of [cart.qtyOf(item.id)]; track q) {
                        <span class="pop min-w-12 flex-1 text-center text-2xl font-extrabold" aria-live="polite" [attr.aria-label]="q + ' no pedido'">{{ q }}</span>
                      }
                      <button type="button" class="btn btn-primary min-h-[56px]" [attr.aria-label]="'Aumentar ' + item.name"
                        (click)="cart.dispatch({ type: 'add', item })"><i class="ph-bold ph-plus" aria-hidden="true"></i></button>
                    }
                  </div>
                </div>
              </li>
            }
          </ul>
        }
      </main>

      @if (cart.count() > 0 && !open()) {
        <div class="sheet fixed inset-x-0 bottom-0 z-10 p-3">
          <button type="button" class="btn btn-primary mx-auto flex min-h-[64px] w-full max-w-2xl justify-between rounded-2xl px-5 text-lg" (click)="open.set(true)">
            <span class="flex items-center gap-3">
              <span class="grid size-8 place-items-center rounded-full bg-accent-ink text-sm font-extrabold text-accent">{{ cart.count() }}</span>
              <span>Ver pedido ({{ cart.count() }} {{ cart.count() === 1 ? 'item' : 'itens' }})</span>
            </span>
            <span class="flex items-center gap-2">{{ money(cart.totalCents()) }}<i class="ph-bold ph-arrow-right" aria-hidden="true"></i></span>
          </button>
        </div>
      }
      @if (open()) {
        <app-cart-panel (closed)="open.set(false)" />
      }
      <footer class="mt-10 flex items-center justify-center gap-2 px-4 text-center text-sm text-muted">
        <i class="ph-bold ph-map-pin" aria-hidden="true"></i>Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG
      </footer>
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
  protected todayHours = computed(() => {
    const h = this.q.data()?.hours;
    return h?.configured ? dayLabel(h.today) : '';
  });
  protected closedTitle = computed(() => (this.q.data()?.hours?.configured ? 'Fora do horário de atendimento' : 'Hoje não estamos recebendo pedidos'));
  protected closedText = computed(() => {
    const h = this.q.data()?.hours;
    if (h?.configured && h.today?.open) return `Hoje atendemos ${dayLabel(h.today)}. Volte nesse horário para fazer seu pedido.`;
    return 'Hoje não estamos recebendo pedidos pelo site. Volte amanhã!';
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
