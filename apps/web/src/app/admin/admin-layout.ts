import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Brand } from '../shared/brand';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Brand],
  template: `
    <div class="mx-auto max-w-3xl">
      <header class="flex items-center justify-between px-4 py-3">
        <app-brand [small]="true" />
        <button type="button" class="btn btn-secondary" (click)="logout()">Sair</button>
      </header>
      <nav aria-label="Menu do painel" class="sticky top-0 z-10 border-y border-line bg-ink">
        <ul class="flex overflow-x-auto">
          @for (l of links; track l.to) {
            <li class="flex-1">
              <a [routerLink]="l.to" routerLinkActive="border-accent text-accent" [routerLinkActiveOptions]="{ exact: !!l.end }"
                ariaCurrentWhenActive="page"
                class="flex min-h-[48px] items-center justify-center whitespace-nowrap border-b-4 border-transparent px-4 text-base font-semibold">{{ l.label }}</a>
            </li>
          }
        </ul>
      </nav>
      <main id="conteudo" tabindex="-1" class="px-4 py-5 outline-none"><router-outlet /></main>
    </div>
  `,
})
export class AdminLayout {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected links = [
    { to: '/admin', label: 'Pedidos', end: true },
    { to: '/admin/cardapio', label: 'Cardápio' },
    { to: '/admin/financeiro', label: 'Financeiro' },
    { to: '/admin/estoque', label: 'Estoque' },
    { to: '/admin/funcionarios', label: 'Equipe' },
  ];
  logout() {
    this.auth.signOut();
    this.router.navigate(['/admin/login']);
  }
}
