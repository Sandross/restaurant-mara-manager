import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { ApiService } from '../core/api.service';
import { Query, errMsg } from '../core/query';
import { formatCents, parseToCents } from '../core/money';
import type { Employee } from '../core/models';
import { ErrorBox, ErrAria, Field, Loading } from '../shared/feedback';

@Component({
  selector: 'app-payments',
  imports: [ReactiveFormsModule, ErrAria, Field, Loading],
  template: `
    <div class="mt-3 border-t border-line pt-3">
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-field [fieldId]="'pa-' + emp().id" label="Registrar pagamento (R$)" [error]="err()">
          <input [id]="'pa-' + emp().id" formControlName="amount" class="field" inputmode="decimal" [appErr]="err()" />
        </app-field>
        <app-field [fieldId]="'pr-' + emp().id" label="Referência (ex.: 12/2026)">
          <input [id]="'pr-' + emp().id" formControlName="ref" class="field" />
        </app-field>
        @if (addError()) {
          <p role="alert" class="err mb-3">⚠ {{ addError() }}</p>
        }
        <button type="submit" class="btn btn-primary w-full" [disabled]="adding()">Registrar pagamento</button>
      </form>
      @if (q.loading()) {
        <app-loading />
      }
      <ul class="mt-3 text-base">
        @for (p of q.data(); track p.id) {
          <li>{{ date(p.paidAt) }} · {{ money(p.amountCents) }}{{ p.reference ? ' · ' + p.reference : '' }}</li>
        }
        @if (q.data()?.length === 0) {
          <li class="text-neutral-300">Nenhum pagamento registrado.</li>
        }
      </ul>
    </div>
  `,
})
export class Payments implements OnInit {
  readonly emp = input.required<Employee>();
  private api = inject(ApiService);
  protected q = new Query(() => this.api.listPayments(this.emp().id));
  protected form = new FormGroup({ amount: new FormControl('', { nonNullable: true }), ref: new FormControl('', { nonNullable: true }) });
  protected err = signal('');
  protected adding = signal(false);
  protected addError = signal('');
  protected money = formatCents;

  ngOnInit() {
    this.form.patchValue({ amount: String(this.emp().monthlySalaryCents / 100).replace('.', ',') });
    this.q.load();
  }
  date(iso: string) {
    // paidAt vem como YYYY-MM-DD (data local, sem fuso)
    return new Date(iso.length === 10 ? iso + 'T12:00:00' : iso).toLocaleDateString('pt-BR');
  }
  submit() {
    const v = this.form.getRawValue();
    const c = parseToCents(v.amount);
    if (Number.isNaN(c) || c <= 0) return this.err.set('Informe um valor maior que zero.');
    this.err.set('');
    this.adding.set(true);
    this.addError.set('');
    this.api.createPayment(this.emp().id, { amountCents: c, paidAt: new Date().toISOString(), reference: v.ref || null, note: null }).subscribe({
      next: () => {
        this.adding.set(false);
        this.form.patchValue({ ref: '' });
        this.q.load();
      },
      error: (e) => {
        this.adding.set(false);
        this.addError.set(errMsg(e));
      },
    });
  }
}

@Component({
  selector: 'app-employees-page',
  imports: [ReactiveFormsModule, ErrorBox, ErrAria, Field, Loading, Payments],
  template: `
    <h1 class="text-2xl font-bold">Equipe</h1>
    <p class="mt-1 text-base text-neutral-300">Somente registro de valores e datas pagas (sem encargos).</p>
    <form [formGroup]="form" (ngSubmit)="submit()" novalidate class="card mt-4 p-4" aria-label="Novo funcionário">
      <h2 class="mb-3 text-xl font-bold">Novo funcionário</h2>
      <app-field fieldId="em-name" label="Nome" [error]="errs().name">
        <input id="em-name" formControlName="name" class="field" [appErr]="errs().name" />
      </app-field>
      <app-field fieldId="em-role" label="Função">
        <input id="em-role" formControlName="role" class="field" />
      </app-field>
      <app-field fieldId="em-salary" label="Salário mensal (R$)" [error]="errs().salary">
        <input id="em-salary" formControlName="salary" class="field" inputmode="decimal" [appErr]="errs().salary" />
      </app-field>
      @if (addError()) {
        <p role="alert" class="err mb-3">⚠ {{ addError() }}</p>
      }
      <button type="submit" class="btn btn-primary w-full" [disabled]="adding()">Adicionar</button>
    </form>
    @if (q.loading()) {
      <app-loading />
    }
    @if (q.error(); as e) {
      <app-error-box [message]="e" (retry)="q.load()" />
    }
    <ul class="mt-5 grid gap-3">
      @for (e of q.data(); track e.id) {
        <li class="card p-4">
          <div class="flex justify-between gap-3">
            <div><p class="text-lg font-bold">{{ e.name }}</p><p class="text-base text-neutral-300">{{ e.role }}</p></div>
            <p class="text-lg font-bold">{{ money(e.monthlySalaryCents) }}</p>
          </div>
          <div class="mt-3 grid grid-cols-2 gap-3">
            <button type="button" class="btn btn-secondary" [attr.aria-expanded]="open() === e.id" (click)="open.set(open() === e.id ? null : e.id)">Pagamentos</button>
            <button type="button" class="btn btn-danger" [attr.aria-label]="'Excluir ' + e.name" (click)="remove(e)">Excluir</button>
          </div>
          @if (open() === e.id) {
            <app-payments [emp]="e" />
          }
        </li>
      }
    </ul>
  `,
})
export class EmployeesPage implements OnInit {
  private api = inject(ApiService);
  protected q = new Query(() => this.api.listEmployees());
  protected money = formatCents;
  protected form = new FormGroup({
    name: new FormControl('', { nonNullable: true }),
    role: new FormControl('', { nonNullable: true }),
    salary: new FormControl('', { nonNullable: true }),
  });
  protected errs = signal<{ name?: string; salary?: string }>({});
  protected open = signal<string | null>(null);
  protected adding = signal(false);
  protected addError = signal('');

  ngOnInit() {
    this.q.load();
  }
  submit() {
    const v = this.form.getRawValue();
    const n: { name?: string; salary?: string } = {};
    if (v.name.trim().length < 2) n.name = 'Informe o nome.';
    if (Number.isNaN(parseToCents(v.salary))) n.salary = 'Informe o salário mensal, por exemplo 2200,00.';
    this.errs.set(n);
    if (n.name || n.salary) return;
    this.adding.set(true);
    this.addError.set('');
    this.api.createEmployee({ name: v.name.trim(), role: v.role.trim(), monthlySalaryCents: parseToCents(v.salary) }).subscribe({
      next: () => {
        this.adding.set(false);
        this.form.reset();
        this.q.load();
      },
      error: (e) => {
        this.adding.set(false);
        this.addError.set(errMsg(e));
      },
    });
  }
  remove(e: Employee) {
    if (!window.confirm(`Excluir ${e.name}?`)) return;
    this.api.deleteEmployee(e.id).subscribe({ next: () => this.q.load(), error: (er) => this.addError.set(errMsg(er)) });
  }
}
