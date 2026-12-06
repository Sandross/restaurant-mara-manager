import { Injectable, signal } from '@angular/core';
import type { CognitoUserPool } from 'amazon-cognito-identity-js';
import { environment } from '../../environments/environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly ready = signal(false);
  readonly authed = signal(false);
  private initPromise?: Promise<void>;

  /** Resolve a sessão inicial uma única vez (usado pelo guard). */
  init(): Promise<void> {
    this.initPromise ??= this.getToken().then((t) => {
      this.authed.set(!!t);
      this.ready.set(true);
    });
    return this.initPromise;
  }

  /** Carrega o SDK do Cognito sob demanda (só no modo com login real). */
  private async cognito() {
    // amazon-cognito-identity-js (CommonJS) espera `global` no navegador.
    (globalThis as { global?: unknown }).global ??= globalThis;
    return import('amazon-cognito-identity-js');
  }

  private async pool(): Promise<CognitoUserPool> {
    const { userPoolId, clientId } = environment.cognito;
    if (!userPoolId || !clientId) {
      throw new Error('Cognito não configurado (environment.cognito.userPoolId / clientId).');
    }
    const { CognitoUserPool } = await this.cognito();
    return new CognitoUserPool({ UserPoolId: userPoolId, ClientId: clientId });
  }

  async getToken(): Promise<string | null> {
    if (environment.devAuthBypass) return 'dev-token';
    if (!environment.cognito.userPoolId) return null;
    const user = (await this.pool()).getCurrentUser();
    if (!user) return null;
    return new Promise((resolve) => {
      user.getSession((err: Error | null, session: { isValid(): boolean; getIdToken(): { getJwtToken(): string } } | null) => {
        if (err || !session || !session.isValid()) resolve(null);
        else resolve(session.getIdToken().getJwtToken());
      });
    });
  }

  async signIn(email: string, password: string): Promise<void> {
    const { AuthenticationDetails, CognitoUser } = await this.cognito();
    const pool = await this.pool();
    await new Promise<void>((resolve, reject) => {
      const user = new CognitoUser({ Username: email, Pool: pool });
      user.authenticateUser(new AuthenticationDetails({ Username: email, Password: password }), {
        onSuccess: () => resolve(),
        onFailure: (e: Error) => reject(e),
        newPasswordRequired: () => reject(new Error('É necessário definir uma nova senha. Fale com a administração.')),
      });
    });
    this.authed.set(true);
  }

  async signOut(): Promise<void> {
    this.authed.set(false);
    if (!environment.devAuthBypass && environment.cognito.userPoolId) {
      (await this.pool()).getCurrentUser()?.signOut();
    }
  }
}
