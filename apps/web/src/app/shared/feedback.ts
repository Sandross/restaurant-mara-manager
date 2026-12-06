import { Component, Directive, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-loading',
  template: `<p role="status" class="p-6 text-center text-lg text-neutral-300">{{ label() }}</p>`,
})
export class Loading {
  readonly label = input('Carregando...');
}

@Component({
  selector: 'app-error-box',
  template: `
    <div role="alert" class="card m-4 p-5 border-danger text-center">
      <p class="text-lg font-semibold text-danger">Não deu certo</p>
      <p class="mt-1 text-base">{{ message() }}</p>
      @if (retryable()) {
        <button type="button" class="btn btn-secondary mt-4" (click)="retry.emit()">Tentar de novo</button>
      }
    </div>
  `,
})
export class ErrorBox {
  readonly message = input.required<string>();
  readonly retryable = input(true);
  readonly retry = output<void>();
}

/** Rótulo + dica + mensagem de erro (role="alert") em volta de um controle projetado. */
@Component({
  selector: 'app-field',
  template: `
    <div class="mb-4">
      <label [attr.for]="fieldId()" class="label">{{ label() }}</label>
      @if (hint()) {
        <p [id]="fieldId() + '-hint'" class="text-base text-neutral-300 mb-1">{{ hint() }}</p>
      }
      <ng-content />
      @if (error()) {
        <p [id]="fieldId() + '-err'" role="alert" class="err">⚠ {{ error() }}</p>
      }
    </div>
  `,
})
export class Field {
  readonly fieldId = input.required<string>();
  readonly label = input.required<string>();
  readonly error = input<string | null | undefined>(null);
  readonly hint = input<string | null>(null);
}

/** Liga aria-invalid / aria-describedby do controle ao erro e à dica do <app-field>. */
@Directive({
  selector: '[appErr]',
  host: {
    '[attr.aria-invalid]': 'appErr() ? true : null',
    '[attr.aria-describedby]': 'describedBy()',
  },
})
export class ErrAria {
  readonly appErr = input<string | null | undefined>(null);
  readonly appHint = input(false);
  readonly id = input.required<string>();
  protected describedBy = computed(
    () => [this.appErr() ? `${this.id()}-err` : '', this.appHint() ? `${this.id()}-hint` : ''].filter(Boolean).join(' ') || null,
  );
}
