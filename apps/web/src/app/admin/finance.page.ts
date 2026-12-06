import { Component, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { Query, errMsg } from '../core/query';
import { formatCents, parseToCents } from '../core/money';
import { ErrorBox, ErrAria, Field, Loading } from '../shared/feedback';

@Component({
  selector: 'app-finance-page',
  imports: [ReactiveFormsModule, ErrorBox, ErrAria, Field, Loading],
  template: `
    <h1 class="text-2xl font-bold">Financeiro</h1>
    @if (sum.data(); as s) {
      <dl class="mt-4 grid grid-cols-3 gap-2 text-center">
        <div class="card p-3"><dt class="text-base text-neutral-300">Entradas</dt><dd class="text-lg font-bold">{{ money(s.incomeCents) }}</dd></div>
        <div class="card p-3"><dt class="text-base text-neutral-300">Saídas</dt><dd class="text-lg font-bold">{{ money(s.expenseCents) }}</dd></div>
        <div class="card p-3"><dt class="text-base text-neutral-300">Saldo</dt><dd class="text-lg font-bold">{{ money(s.balanceCents) }}</dd></div>
      </dl>
    }
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card mt-5 p-4" aria-label="Novo lançamento">
      <h2 class="mb-3 text-xl font-bold">Novo lançamento</h2>
      <fieldset class="mb-4">
        <legend class="label">Tipo</legend>
        <div class="grid grid-cols-2 gap-3">
          @for (t of types; track t.value) {
            <label class="btn cursor-pointer" [class]="form.controls.type.value === t.value ? 'border-accent bg-accent/15' : 'border-line'">
              <input type="radio" formControlName="type" [value]="t.value" class="sr-only" />
              {{ form.controls.type.value === t.value ? '✓ ' : '' }}{{ t.label }}
            </label>
          }
        </div>
      </fieldset>
      <app-field fieldId="tx-desc" label="Descrição" [error]="errs().desc">
        <input id="tx-desc" formControlName="desc" class="field" [appErr]="errs().desc" />
      </app-field>
      <app-field fieldId="tx-amount" label="Valor (R$)" [error]="errs().amount">
        <input id="tx-amount" formControlName="amount" class="field" inputmode="decimal" [appErr]="errs().amount" />
      </app-field>
      @if (addError()) {
        <p role="alert" class="err mb-3">⚠ {{ addError() }}</p>
      }
      <button type="submit" class="btn btn-primary w-full" [disabled]="adding()">Lançar</button>
    </form>
    @if (tx.loading()) {
      <app-loading />
    }
    @if (tx.error(); as e) {
      <app-error-box [message]="e" (retry)="refresh()" />
    }
    <ul class="mt-5 grid gap-2">
      @for (t of tx.data(); track t.id) {
        <li class="card flex items-center justify-between gap-3 p-3">
          <div>
            <p class="text-base font-semibold">{{ t.description }}</p>
            <p class="text-base text-neutral-300">{{ date(t.occurredAt) }}</p>
          </div>
          <div class="flex items-center gap-2">
            <p class="text-lg font-bold" [class]="t.type === 'INCOME' ? 'text-ok' : 'text-danger'">{{ t.type === 'INCOME' ? '+ Entrada ' : '− Saída ' }}{{ money(t.amountCents) }}</p>
            <button type="button" class="btn btn-danger" [attr.aria-label]="'Excluir ' + t.description" (click)="remove(t.id)">🗑</button>
          </div>
        </li>
      }
    </ul>
  `,
})
export class FinancePage implements OnInit {
  private api = inject(ApiService);
  protected tx = new Query(() => this.api.listTransactions());
  protected sum = new Query(() => this.api.financeSummary());
  protected money = formatCents;
  protected types = [
    { value: 'INCOME', label: 'Entrada' },
    { value: 'EXPENSE', label: 'Saída' },
  ] as const;
  protected form = new FormGroup({
    type: new FormControl<'INCOME' | 'EXPENSE'>('EXPENSE', { nonNullable: true }),
    desc: new FormControl('', { nonNullable: true }),
    amount: new FormControl('', { nonNullable: true }),
  });
  protected errs = signal<{ desc?: string; amount?: string }>({});
  protected adding = signal(false);
  protected addError = signal('');

  ngOnInit() {
    this.refresh();
  }
  refresh() {
    this.tx.load();
    this.sum.load();
  }
  date(iso: string) {
    return new Date(iso).toLocaleDateString('pt-BR');
  }

  submit() {
    const v = this.form.getRawValue();
    const n: { desc?: string; amount?: string } = {};
    if (v.desc.trim().length < 2) n.desc = 'Descreva o lançamento.';
    const c = parseToCents(v.amount);
    if (Number.isNaN(c) || c <= 0) n.amount = 'Informe um valor maior que zero.';
    this.errs.set(n);
    if (n.desc || n.amount) return;
    this.adding.set(true);
    this.addError.set('');
    this.api.createTransaction({ type: v.type, description: v.desc.trim(), amountCents: c, occurredAt: new Date().toISOString() }).subscribe({
      next: () => {
        this.adding.set(false);
        this.form.patchValue({ desc: '', amount: '' });
        this.refresh();
      },
      error: (e) => {
        this.adding.set(false);
        this.addError.set(errMsg(e));
      },
    });
  }
  remove(id: string) {
    if (!window.confirm('Excluir lançamento?')) return;
    this.api.deleteTransaction(id).subscribe({ next: () => this.refresh(), error: (e) => this.addError.set(errMsg(e)) });
  }
}
