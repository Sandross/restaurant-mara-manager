import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Brand } from '../shared/brand';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Brand],
  template: `
    <div class="mx-auto min-h-dvh max-w-[1280px] lg:grid lg:grid-cols-[248px_1fr]">
      <aside class="lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-line lg:px-4 lg:py-6">
        <header class="flex items-center justify-between px-4 py-3 lg:block lg:px-1 lg:py-0">
          <app-brand [small]="true" />
          <button type="button" class="btn btn-secondary lg:mt-6 lg:w-full lg:justify-start" (click)="logout()"><i class="ph-bold ph-sign-out" aria-hidden="true"></i>Sair</button>
        </header>
        <nav aria-label="Menu do painel" class="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ink/95 backdrop-blur lg:static lg:mt-6 lg:border-0 lg:bg-transparent lg:backdrop-blur-none">
          <ul class="flex lg:grid lg:gap-1">
            @for (l of links; track l.to) {
              <li class="min-w-0 flex-1">
                <a [routerLink]="l.to" routerLinkActive="!text-accent bg-accent/10 lg:border-accent" [routerLinkActiveOptions]="{ exact: !!l.end }"
                  ariaCurrentWhenActive="page"
                  class="flex min-h-[60px] flex-col items-center justify-center gap-0.5 rounded-xl border-transparent px-0.5 text-xs font-semibold sm:px-2 sm:text-sm text-muted transition hover:text-white lg:min-h-[52px] lg:flex-row lg:justify-start lg:gap-3 lg:border-l-4 lg:px-4 lg:text-base">
                  <i class="ph-bold text-2xl lg:text-xl" [class]="l.icon" aria-hidden="true"></i>{{ l.label }}
                </a>
              </li>
            }
          </ul>
        </nav>
      </aside>
      <main id="conteudo" tabindex="-1" class="px-4 pb-28 pt-5 outline-none lg:px-8 lg:pb-10 lg:pt-8"><router-outlet /></main>
    </div>
  `,
})
export class AdminLayout {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected links = [
    { to: '/admin', label: 'Pedidos', end: true, icon: 'ph-receipt' },
    { to: '/admin/cardapio', label: 'Cardápio', icon: 'ph-fork-knife' },
    { to: '/admin/horarios', label: 'Horários', icon: 'ph-clock' },
    { to: '/admin/financeiro', label: 'Financeiro', icon: 'ph-chart-line-up' },
    { to: '/admin/estoque', label: 'Estoque', icon: 'ph-package' },
    { to: '/admin/funcionarios', label: 'Equipe', icon: 'ph-users-three' },
  ];
  logout() {
    this.auth.signOut();
    this.router.navigate(['/admin/login']);
  }
}
