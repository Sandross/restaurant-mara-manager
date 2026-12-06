import { Component, OnInit, computed, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { switchMap, map } from 'rxjs';
import { ApiService } from '../core/api.service';
import { Query, errMsg } from '../core/query';
import { centsToInput, formatCents, parseToCents } from '../core/money';
import type { AdminMenuItem } from '../core/models';
import { Empty, ErrorBox, ErrAria, Field, Loading } from '../shared/feedback';
import { WEEKDAY_LONG, WEEKDAY_SHORT, toggleWeekday, weekdaysLabel } from './weekdays';

@Component({
  selector: 'app-item-editor',
  imports: [ReactiveFormsModule, Field, ErrAria],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card mb-5 p-5" [attr.aria-label]="item() ? 'Editar ' + item()!.name : 'Novo prato'">
      <h2 class="mb-4 text-xl font-extrabold">{{ item() ? 'Editar prato' : 'Novo prato' }}</h2>
      <app-field fieldId="mi-name" label="Nome" [error]="errs().name">
        <input id="mi-name" formControlName="name" class="field" [appErr]="errs().name" />
      </app-field>
      <app-field fieldId="mi-desc" label="Descrição">
        <textarea id="mi-desc" formControlName="description" class="field" rows="2"></textarea>
      </app-field>
      <app-field fieldId="mi-price" label="Preço (R$)" [error]="errs().price">
        <input id="mi-price" formControlName="price" class="field" inputmode="decimal" [appErr]="errs().price" />
      </app-field>
      <fieldset class="mb-4">
        <legend class="label">Dias da semana em que este prato é servido</legend>
        <div class="flex flex-wrap gap-2">
          @for (d of weekdayShort; track $index) {
            <button type="button" role="checkbox" [attr.aria-checked]="days().includes($index)" [attr.aria-label]="weekdayLong[$index]"
              class="btn min-w-[52px]" [class]="days().includes($index) ? 'btn-primary' : 'btn-secondary'" (click)="days.set(toggle(days(), $index))">
              {{ days().includes($index) ? '✓ ' : '' }}{{ d }}
            </button>
          }
        </div>
      </fieldset>
      <div class="mb-4">
        <label for="mi-photo" class="label">Foto</label>
        @if (photoUrl()) {
          <img [src]="photoUrl()" alt="Foto atual do prato" class="mb-2 h-36 w-full rounded-xl object-cover" />
        }
        <input id="mi-photo" type="file" accept="image/*" class="field" (change)="onFile($event)" />
        @if (uploading()) {
          <p role="status" class="mt-1 text-base">Enviando foto...</p>
        }
        @if (uploadError()) {
          <p role="alert" class="err"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ uploadError() }}</span></p>
        }
      </div>
      @if (saveError()) {
        <p role="alert" class="err mb-3"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ saveError() }}</span></p>
      }
      <div class="grid grid-cols-2 gap-3">
        <button type="submit" class="btn btn-primary" [disabled]="saving() || uploading()">{{ saving() ? 'Salvando...' : 'Salvar' }}</button>
        <button type="button" class="btn btn-secondary" (click)="closed.emit()">Cancelar</button>
      </div>
    </form>
  `,
})
export class ItemEditor implements OnInit {
  readonly item = input<AdminMenuItem | null>(null);
  readonly saved = output<void>();
  readonly closed = output<void>();
  private api = inject(ApiService);

  protected form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    description: new FormControl('', { nonNullable: true }),
    price: new FormControl('', { nonNullable: true }),
  });
  protected photoUrl = signal<string | null>(null);
  protected days = signal<number[]>([]);
  protected weekdayShort = WEEKDAY_SHORT;
  protected weekdayLong = WEEKDAY_LONG;
  protected toggle = toggleWeekday;
  protected errs = signal<{ name?: string; price?: string }>({});
  protected uploading = signal(false);
  protected uploadError = signal('');
  protected saving = signal(false);
  protected saveError = signal('');

  ngOnInit() {
    const it = this.item();
    if (it) {
      this.form.setValue({ name: it.name, description: it.description ?? '', price: centsToInput(it.priceCents) });
      this.photoUrl.set(it.photoUrl);
      this.days.set([...(it.weekdays ?? [])]);
    }
  }

  onFile(ev: Event) {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file) return;
    this.uploading.set(true);
    this.uploadError.set('');
    const type = file.type || 'image/jpeg';
    this.api
      .requestPhotoUpload(type)
      .pipe(switchMap((r) => this.api.putPhoto(r.uploadUrl, file).pipe(map(() => r.photoUrl))))
      .subscribe({
        next: (url) => {
          this.photoUrl.set(url);
          this.uploading.set(false);
        },
        error: (e) => {
          this.uploading.set(false);
          this.uploadError.set(errMsg(e) || 'Não foi possível enviar a foto. Tente de novo.');
        },
      });
  }

  submit() {
    const v = this.form.getRawValue();
    const next: { name?: string; price?: string } = {};
    if (v.name.trim().length < 2) next.name = 'Informe o nome do prato.';
    if (Number.isNaN(parseToCents(v.price))) next.price = 'Informe o preço, por exemplo 22,00.';
    this.errs.set(next);
    if (next.name || next.price) return;
    const body = { name: v.name.trim(), description: v.description.trim(), priceCents: parseToCents(v.price), photoUrl: this.photoUrl(), weekdays: this.days() };
    const it = this.item();
    this.saving.set(true);
    this.saveError.set('');
    (it ? this.api.updateMenuItem(it.id, body) : this.api.createMenuItem({ ...body, availableToday: true })).subscribe({
      next: () => this.saved.emit(),
      error: (e) => {
        this.saving.set(false);
        this.saveError.set(errMsg(e));
      },
    });
  }
}

@Component({
  selector: 'app-admin-menu-page',
  imports: [ItemEditor, ErrorBox, Loading, Empty],
  template: `
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-3xl font-extrabold">Cardápio</h1>
        <p class="mt-1 text-base text-muted" aria-live="polite">{{ on() }} prato(s) disponível(is) hoje. Os pratos fora do cardápio continuam salvos aqui.</p>
      </div>
      <button type="button" class="btn btn-primary" (click)="editing.set('new')"><i class="ph-bold ph-plus" aria-hidden="true"></i>Novo prato</button>
    </div>
    <section class="card mt-5 flex flex-wrap items-center justify-between gap-4 p-4">
      <p class="max-w-md text-base text-muted"><span class="font-semibold text-white">Montar o cardápio de hoje:</span> liga os pratos programados para o dia de hoje e desliga os outros.</p>
      <button type="button" class="btn btn-secondary min-h-[56px]" [disabled]="applying()" (click)="applyToday()">
        <i class="ph-bold ph-calendar-check" aria-hidden="true"></i>{{ applying() ? 'Montando...' : 'Montar o cardápio de hoje' }}
      </button>
      @if (applied()) {
        <p role="status" class="w-full text-base font-semibold text-ok"><i class="ph-bold ph-check-circle" aria-hidden="true"></i> {{ applied() }}</p>
      }
    </section>
    <div class="mt-4">
      @if (editing(); as ed) {
        @for (k of [ed === 'new' ? 'new' : ed.id]; track k) {
          <app-item-editor [item]="ed === 'new' ? null : ed" (closed)="editing.set(null)" (saved)="editing.set(null); q.load()" />
        }
      }
    </div>
    @if (q.loading()) {
      <app-loading />
    }
    @if (q.error(); as e) {
      <app-error-box [message]="e" (retry)="q.load()" />
    }
    @if (actionError()) {
      <p role="alert" class="err mb-3"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ actionError() }}</span></p>
    }
    @for (g of groups(); track g.key) {
      @if (g.items.length > 0) {
        <section class="mt-6" [attr.aria-label]="g.title">
          <h2 class="mb-3 flex items-center gap-2 text-lg font-bold"><i class="ph-bold" [class]="g.icon" aria-hidden="true"></i>{{ g.title }} <span class="chip">{{ g.items.length }}</span></h2>
          <ul class="grid gap-3 lg:grid-cols-2">
            @for (i of g.items; track i.id) {
              <li class="card flex gap-4 p-4 transition" [class.opacity-75]="!i.availableToday" [class.border-dashed]="!i.availableToday">
                @if (i.photoUrl) {
                  <img [src]="i.photoUrl" alt="" class="size-24 shrink-0 rounded-xl object-cover" [class.grayscale]="!i.availableToday" />
                } @else {
                  <div class="grid size-24 shrink-0 place-items-center rounded-xl bg-raised text-line-strong" aria-hidden="true"><i class="ph-fill ph-bowl-food text-3xl"></i></div>
                }
                <div class="min-w-0 flex-1">
                  <p class="text-lg font-bold leading-tight">{{ i.name }}</p>
                  <p class="text-lg font-extrabold text-accent">{{ money(i.priceCents) }}</p>
                  <p class="text-sm text-muted">{{ label(i.weekdays) }}</p>
                  <div class="mt-3 flex flex-wrap gap-2">
                    <button type="button" role="switch" [attr.aria-checked]="i.availableToday" [attr.aria-label]="i.name + ' disponível hoje'"
                      class="btn" [class]="i.availableToday ? 'btn-primary' : 'btn-secondary'" (click)="toggle(i)">
                      {{ i.availableToday ? '✓ Disponível' : '✕ Indisponível' }}
                    </button>
                    <button type="button" class="btn btn-secondary" [attr.aria-label]="'Editar ' + i.name" (click)="editing.set(i)"><i class="ph-bold ph-pencil-simple" aria-hidden="true"></i>Editar</button>
                    <button type="button" class="btn btn-danger" [attr.aria-label]="'Excluir ' + i.name" (click)="remove(i)"><i class="ph-bold ph-trash" aria-hidden="true"></i><span class="sr-only">Excluir</span></button>
                  </div>
                </div>
              </li>
            }
          </ul>
        </section>
      }
    }
    @if (q.data() && q.data()!.length === 0) {
      <div class="mt-6"><app-empty icon="ph-fork-knife" title="Nenhum prato cadastrado" text="Toque em Novo prato para começar." /></div>
    }
  `,
})
export class AdminMenuPage implements OnInit {
  private api = inject(ApiService);
  protected q = new Query(() => this.api.listMenuItems());
  protected editing = signal<AdminMenuItem | 'new' | null>(null);
  protected actionError = signal('');
  protected applying = signal(false);
  protected applied = signal('');
  protected label = weekdaysLabel;
  protected money = formatCents;
  protected groups = computed(() => {
    const all = this.q.data() ?? [];
    return [
      { key: 'on', title: 'No cardápio de hoje', icon: 'ph-check-circle', items: all.filter((i) => i.availableToday) },
      { key: 'off', title: 'Fora do cardápio (guardados)', icon: 'ph-archive', items: all.filter((i) => !i.availableToday) },
    ];
  });
  protected on = computed(() => this.q.data()?.filter((i) => i.availableToday).length ?? 0);

  ngOnInit() {
    this.q.load();
  }

  toggle(i: AdminMenuItem) {
    const on = !i.availableToday;
    this.q.data.update((l) => l?.map((x) => (x.id === i.id ? { ...x, availableToday: on } : x)));
    this.api.setAvailability(i.id, on).subscribe({
      next: () => this.q.load(),
      error: (e) => {
        this.actionError.set(errMsg(e));
        this.q.load();
      },
    });
  }
  /** O servidor decide o dia (fuso de São Paulo); se nenhum prato estiver programado, pede confirmação antes de fechar a loja. */
  applyToday(force = false) {
    this.applying.set(true);
    this.actionError.set('');
    this.applied.set('');
    this.api.applyWeekday(force).subscribe({
      next: (r) => {
        this.applying.set(false);
        this.applied.set(`Cardápio de ${r.weekdayName} montado: ${r.scheduled} prato(s) disponível(is).`);
        this.q.load();
      },
      error: (e) => {
        this.applying.set(false);
        if (e?.status === 409) {
          const msg = errMsg(e);
          if (window.confirm(`${msg} Desligar todos os pratos e fechar o cardápio de hoje?`)) this.applyToday(true);
          return;
        }
        this.actionError.set(errMsg(e));
      },
    });
  }
  remove(i: AdminMenuItem) {
    if (!window.confirm(`Excluir "${i.name}"?`)) return;
    this.api.deleteMenuItem(i.id).subscribe({ next: () => this.q.load(), error: (e) => this.actionError.set(errMsg(e)) });
  }
}
