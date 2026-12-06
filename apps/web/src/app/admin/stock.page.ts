import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { Query, errMsg } from '../core/query';
import { ErrorBox, ErrAria, Field, Loading } from '../shared/feedback';

@Component({
  selector: 'app-stock-page',
  imports: [ReactiveFormsModule, ErrorBox, ErrAria, Field, Loading],
  template: `
    <h1 class="text-2xl font-bold">Estoque</h1>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card mt-4 p-4" aria-label="Novo insumo">
      <h2 class="mb-3 text-xl font-bold">Novo insumo</h2>
      <app-field fieldId="st-name" label="Nome" [error]="err()">
        <input id="st-name" formControlName="name" class="field" [appErr]="err()" />
      </app-field>
      <div class="grid grid-cols-2 gap-3">
        <app-field fieldId="st-unit" label="Unidade">
          <select id="st-unit" formControlName="unit" class="field">
            @for (u of units; track u) {
              <option [value]="u">{{ u }}</option>
            }
          </select>
        </app-field>
        <app-field fieldId="st-min" label="Estoque mínimo">
          <input id="st-min" formControlName="min" class="field" inputmode="decimal" />
        </app-field>
      </div>
      <button type="submit" class="btn btn-primary w-full" [disabled]="adding()">Adicionar</button>
    </form>
    @if (q.loading()) {
      <app-loading />
    }
    @if (q.error(); as e) {
      <app-error-box [message]="e" (retry)="q.load()" />
    }
    @if (actionError()) {
      <p role="alert" class="err mt-3">⚠ {{ actionError() }}</p>
    }
    <ul class="mt-5 grid gap-3">
      @for (s of q.data(); track s.id) {
        <li class="card p-4" [class]="s.low ? 'border-danger border-2' : ''">
          <div class="flex justify-between gap-3">
            <p class="text-lg font-bold">{{ s.name }}</p>
            <p class="text-lg font-bold">{{ s.quantity }} {{ s.unit }}</p>
          </div>
          @if (s.low) {
            <p class="mt-1 text-base font-semibold text-danger">⚠ Estoque baixo (mínimo {{ s.minQuantity }} {{ s.unit }})</p>
          }
          <div class="mt-3 flex flex-wrap items-center gap-2">
            <label [attr.for]="'q-' + s.id" class="sr-only">Quantidade de {{ s.name }}</label>
            <input [id]="'q-' + s.id" class="field !w-28" inputmode="decimal" placeholder="Qtd" [value]="qty()[s.id] || ''" (input)="setQty(s.id, $any($event.target).value)" />
            <button type="button" class="btn btn-primary" (click)="move(s.id, 'IN')">+ Entrada</button>
            <button type="button" class="btn btn-secondary" (click)="move(s.id, 'OUT')">− Saída</button>
            <button type="button" class="btn btn-danger" [attr.aria-label]="'Excluir ' + s.name" (click)="remove(s.id, s.name)">🗑</button>
          </div>
        </li>
      }
    </ul>
  `,
})
export class StockPage implements OnInit {
  private api = inject(ApiService);
  protected q = new Query(() => this.api.listStock());
  protected units = ['kg', 'g', 'L', 'un', 'cx'];
  protected form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    unit: new FormControl('kg', { nonNullable: true }),
    min: new FormControl('', { nonNullable: true }),
  });
  protected err = signal('');
  protected adding = signal(false);
  protected actionError = signal('');
  protected qty = signal<Record<string, string>>({});

  ngOnInit() {
    this.q.load();
  }
  setQty(id: string, v: string) {
    this.qty.update((s) => ({ ...s, [id]: v }));
  }

  submit() {
    const v = this.form.getRawValue();
    if (v.name.trim().length < 2) return this.err.set('Informe o nome do insumo.');
    this.err.set('');
    this.adding.set(true);
    this.api.createStock({ name: v.name.trim(), unit: v.unit, quantity: 0, minQuantity: Number(v.min.replace(',', '.')) || 0 }).subscribe({
      next: () => {
        this.adding.set(false);
        this.form.patchValue({ name: '', min: '' });
        this.q.load();
      },
      error: (e) => {
        this.adding.set(false);
        this.actionError.set(errMsg(e));
      },
    });
  }
  move(id: string, type: 'IN' | 'OUT') {
    const n = Number((this.qty()[id] ?? '').replace(',', '.'));
    if (!n || n <= 0) return window.alert('Informe a quantidade (maior que zero).');
    this.actionError.set('');
    this.api.stockMovement(id, { type, quantity: n }).subscribe({
      next: () => this.q.load(),
      error: (e) => this.actionError.set(errMsg(e)),
    });
    this.setQty(id, '');
  }
  remove(id: string, name: string) {
    if (!window.confirm(`Excluir ${name}?`)) return;
    this.api.deleteStock(id).subscribe({ next: () => this.q.load(), error: (e) => this.actionError.set(errMsg(e)) });
  }
}
