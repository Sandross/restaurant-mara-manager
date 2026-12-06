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
    <main id="conteudo" tabindex="-1" class="mx-auto grid min-h-dvh max-w-md content-center px-4 py-10 outline-none">
      <app-brand />
      <div class="card sheet mt-8 p-6">
        <h1 class="text-2xl font-extrabold">Entrar no painel</h1>
        <p class="mb-5 mt-1 text-base text-muted">Acesso da equipe do restaurante.</p>
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
          <app-field fieldId="email" label="E-mail">
            <input id="email" formControlName="email" class="field" type="email" autocomplete="username" />
          </app-field>
          <app-field fieldId="password" label="Senha">
            <input id="password" formControlName="password" class="field" type="password" autocomplete="current-password" />
          </app-field>
          @if (error()) {
            <p role="alert" class="err mb-3 text-lg"><i class="ph-bold ph-warning-circle mt-1" aria-hidden="true"></i><span>{{ error() }}</span></p>
          }
          <button type="submit" class="btn btn-primary w-full min-h-[56px]" [disabled]="busy()"><i class="ph-bold ph-sign-in" aria-hidden="true"></i>{{ busy() ? 'Entrando...' : 'Entrar' }}</button>
        </form>
      </div>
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
