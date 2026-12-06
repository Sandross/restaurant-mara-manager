import { Component, Directive, computed, input, output } from '@angular/core';

@Component({
  selector: 'app-loading',
  template: `
    <div role="status" class="grid gap-3 p-2" [attr.aria-label]="label()">
      <span class="sr-only">{{ label() }}</span>
      <div class="skeleton h-28" aria-hidden="true"></div>
      <div class="skeleton h-28" aria-hidden="true"></div>
    </div>
  `,
})
export class Loading {
  readonly label = input('Carregando...');
}

@Component({
  selector: 'app-error-box',
  template: `
    <div role="alert" class="card my-4 border-danger/60 p-5 text-center">
      <i class="ph-bold ph-warning-circle text-3xl text-danger" aria-hidden="true"></i>
      <p class="mt-1 text-lg font-semibold text-danger">Não deu certo</p>
      <p class="mt-1 text-base">{{ message() }}</p>
      @if (retryable()) {
        <button type="button" class="btn btn-secondary mt-4" (click)="retry.emit()"><i class="ph-bold ph-arrow-clockwise" aria-hidden="true"></i>Tentar de novo</button>
      }
    </div>
  `,
})
export class ErrorBox {
  readonly message = input.required<string>();
  readonly retryable = input(true);
  readonly retry = output<void>();
}

@Component({
  selector: 'app-empty',
  template: `
    <div class="card grid place-items-center gap-2 px-6 py-10 text-center">
      <span class="grid size-14 place-items-center rounded-full bg-raised text-accent"><i class="ph-bold text-2xl" [class]="icon()" aria-hidden="true"></i></span>
      <p class="text-lg font-semibold">{{ title() }}</p>
      @if (text()) { <p class="max-w-sm text-base text-muted">{{ text() }}</p> }
    </div>
  `,
})
export class Empty {
  readonly icon = input('ph-tray');
  readonly title = input.required<string>();
  readonly text = input('');
}

/** Rótulo + dica + mensagem de erro (role="alert") em volta de um controle projetado. */
@Component({
  selector: 'app-field',
  template: `
    <div class="mb-4">
      <label [attr.for]="fieldId()" class="label">{{ label() }}</label>
      @if (hint()) {
        <p [id]="fieldId() + '-hint'" class="mb-2 text-sm text-muted">{{ hint() }}</p>
      }
      <ng-content />
      @if (error()) {
        <p [id]="fieldId() + '-err'" role="alert" class="err"><i class="ph-bold ph-warning-circle mt-0.5" aria-hidden="true"></i><span>{{ error() }}</span></p>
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
