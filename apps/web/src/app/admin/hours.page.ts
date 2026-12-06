import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { errMsg } from '../core/query';
import type { DayHours } from '../core/models';
import { ErrorBox, Loading } from '../shared/feedback';
import { DEFAULT_CLOSES, DEFAULT_OPENS, normalizeWeek, weekErrors } from './hours';
import { WEEKDAY_LONG } from './weekdays';

@Component({
  selector: 'app-hours-page',
  imports: [FormsModule, ErrorBox, Loading],
  template: `
    <h1 class="text-3xl font-extrabold">Horários de funcionamento</h1>
    <p class="mt-1 max-w-2xl text-base text-muted">Defina em quais dias e horários o restaurante recebe pedidos pelo site. Fora do horário o cardápio aparece como fechado e novos pedidos não são aceitos.</p>

    @if (loading()) { <div class="mt-5"><app-loading /></div> }
    @if (loadError(); as e) { <app-error-box [message]="e" (retry)="load()" /> }

    @if (!loading() && !loadError()) {
      @if (!configured()) {
        <p role="status" class="card mt-5 flex items-start gap-3 p-4 text-base">
          <i class="ph-bold ph-info mt-0.5 text-accent" aria-hidden="true"></i>
          <span>Nenhum horário definido ainda: por enquanto o site aceita pedidos o dia todo. Escolha os dias abertos e toque em Salvar.</span>
        </p>
      }
      <form (ngSubmit)="save()" novalidate class="mt-5">
        <ul class="grid gap-3">
          @for (d of days(); track d.weekday) {
            <li class="card p-4 transition" [class.opacity-70]="!d.open" [class.border-dashed]="!d.open">
              <div class="flex flex-wrap items-center gap-3">
                <p class="min-w-36 flex-1 text-lg font-bold first-letter:uppercase">{{ long[d.weekday] }}</p>
                <button type="button" role="switch" [attr.aria-checked]="d.open" [attr.aria-label]="long[d.weekday] + ': ' + (d.open ? 'aberto' : 'fechado')"
                  class="btn min-w-[132px]" [class]="d.open ? 'btn-primary' : 'btn-secondary'" (click)="toggle(d)">
                  {{ d.open ? '✓ Aberto' : '✕ Fechado' }}
                </button>
              </div>
              @if (d.open) {
                <div class="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                  <div>
                    <label [for]="'op-' + d.weekday" class="label">Abre às</label>
                    <input [id]="'op-' + d.weekday" type="time" class="field" [ngModel]="d.opens" (ngModelChange)="set(d, 'opens', $event)" [ngModelOptions]="{ standalone: true }"
                      [attr.aria-invalid]="errors()[d.weekday] ? true : null" />
                  </div>
                  <div>
                    <label [for]="'cl-' + d.weekday" class="label">Fecha às</label>
                    <input [id]="'cl-' + d.weekday" type="time" class="field" [ngModel]="d.closes" (ngModelChange)="set(d, 'closes', $event)" [ngModelOptions]="{ standalone: true }"
                      [attr.aria-invalid]="errors()[d.weekday] ? true : null" />
                  </div>
                </div>
                @if (errors()[d.weekday]; as e) {
                  <p role="alert" class="err"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ e }}</span></p>
                }
                <button type="button" class="btn btn-secondary mt-3" (click)="copyToAll(d)"><i class="ph-bold ph-copy" aria-hidden="true"></i>Copiar para todos os dias abertos</button>
              }
            </li>
          }
        </ul>
        @if (saveError()) {
          <p role="alert" class="err mt-3 text-lg"><i class="ph-bold ph-warning-circle mt-1" aria-hidden="true"></i><span>{{ saveError() }}</span></p>
        }
        @if (saved()) {
          <p role="status" class="mt-3 text-base font-semibold text-ok"><i class="ph-bold ph-check-circle" aria-hidden="true"></i> Horários salvos.</p>
        }
        <button type="submit" class="btn btn-primary mt-4 w-full min-h-[56px] sm:w-auto sm:min-w-56" [disabled]="saving()">
          <i class="ph-bold ph-floppy-disk" aria-hidden="true"></i>{{ saving() ? 'Salvando...' : 'Salvar horários' }}
        </button>
      </form>
    }
  `,
})
export class HoursPage implements OnInit {
  private api = inject(ApiService);
  protected long = WEEKDAY_LONG;
  protected days = signal<DayHours[]>(normalizeWeek([]));
  protected configured = signal(false);
  protected loading = signal(true);
  protected loadError = signal<string | null>(null);
  protected saving = signal(false);
  protected saved = signal(false);
  protected saveError = signal('');
  protected showErrors = signal(false);
  protected errors = computed(() => (this.showErrors() ? weekErrors(this.days()) : {}));

  ngOnInit() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.loadError.set(null);
    this.api.getBusinessHours().subscribe({
      next: (r) => {
        this.configured.set(r.configured);
        this.days.set(normalizeWeek(r.days));
        this.loading.set(false);
      },
      error: (e) => {
        this.loadError.set(errMsg(e));
        this.loading.set(false);
      },
    });
  }

  private patch(weekday: number, p: Partial<DayHours>) {
    this.saved.set(false);
    this.days.update((l) => l.map((d) => (d.weekday === weekday ? { ...d, ...p } : d)));
  }
  toggle(d: DayHours) {
    this.patch(d.weekday, { open: !d.open, opens: d.opens ?? DEFAULT_OPENS, closes: d.closes ?? DEFAULT_CLOSES });
  }
  set(d: DayHours, field: 'opens' | 'closes', value: string | null) {
    this.patch(d.weekday, { [field]: value || null });
  }
  copyToAll(src: DayHours) {
    this.saved.set(false);
    this.days.update((l) => l.map((d) => (d.open ? { ...d, opens: src.opens, closes: src.closes } : d)));
  }

  save() {
    this.showErrors.set(true);
    if (Object.keys(weekErrors(this.days())).length > 0) return;
    this.saving.set(true);
    this.saveError.set('');
    this.api.saveBusinessHours(this.days()).subscribe({
      next: (r) => {
        this.saving.set(false);
        this.configured.set(r.configured);
        this.days.set(normalizeWeek(r.days));
        this.saved.set(true);
      },
      error: (e) => {
        this.saving.set(false);
        this.saveError.set(errMsg(e));
      },
    });
  }
}
