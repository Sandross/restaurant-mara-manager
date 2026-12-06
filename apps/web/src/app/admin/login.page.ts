import { Component, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../core/auth.service';
import { Brand } from '../shared/brand';
import { Field } from '../shared/feedback';

@Component({
  selector: 'app-login-page',
  imports: [ReactiveFormsModule, Brand, Field],
  template: `
    <main id="conteudo" tabindex="-1" class="mx-auto max-w-md px-4 py-10 outline-none">
      <app-brand />
      <h1 class="mt-8 mb-4 text-2xl font-bold">Entrar no painel</h1>
      <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
        <app-field fieldId="email" label="E-mail">
          <input id="email" formControlName="email" class="field" type="email" autocomplete="username" />
        </app-field>
        <app-field fieldId="password" label="Senha">
          <input id="password" formControlName="password" class="field" type="password" autocomplete="current-password" />
        </app-field>
        @if (error()) {
          <p role="alert" class="err mb-3 text-lg">⚠ {{ error() }}</p>
        }
        <button type="submit" class="btn btn-primary w-full" [disabled]="busy()">{{ busy() ? 'Entrando...' : 'Entrar' }}</button>
      </form>
    </main>
  `,
})
export class LoginPage {
  private auth = inject(AuthService);
  private router = inject(Router);
  protected form = new FormGroup({
    email: new FormControl('', { nonNullable: true }),
    password: new FormControl('', { nonNullable: true }),
  });
  protected error = signal('');
  protected busy = signal(false);

  constructor() {
    this.auth.init().then(() => this.auth.authed() && this.router.navigate(['/admin'], { replaceUrl: true }));
  }

  async submit() {
    const { email, password } = this.form.getRawValue();
    if (!email || !password) return this.error.set('Preencha e-mail e senha.');
    this.busy.set(true);
    this.error.set('');
    try {
      await this.auth.signIn(email.trim(), password);
      await this.router.navigate(['/admin'], { replaceUrl: true });
    } catch (err) {
      const m = (err as Error).message;
      this.error.set(m.includes('Incorrect') ? 'E-mail ou senha incorretos.' : m);
    } finally {
      this.busy.set(false);
    }
  }
}
