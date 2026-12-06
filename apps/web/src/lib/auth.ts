import {
  AuthenticationDetails,
  CognitoUser,
  CognitoUserPool,
} from "amazon-cognito-identity-js";
import { env } from "./env";

function pool(): CognitoUserPool {
  if (!env.cognitoPoolId || !env.cognitoClientId) {
    throw new Error("Cognito não configurado (VITE_COGNITO_USER_POOL_ID / VITE_COGNITO_CLIENT_ID).");
  }
  return new CognitoUserPool({ UserPoolId: env.cognitoPoolId, ClientId: env.cognitoClientId });
}

export function getToken(): Promise<string | null> {
  if (env.devAuthBypass) return Promise.resolve("dev-token");
  if (!env.cognitoPoolId) return Promise.resolve(null);
  const user = pool().getCurrentUser();
  if (!user) return Promise.resolve(null);
  return new Promise((resolve) => {
    user.getSession((err: Error | null, session: { isValid(): boolean; getIdToken(): { getJwtToken(): string } } | null) => {
      if (err || !session || !session.isValid()) resolve(null);
      else resolve(session.getIdToken().getJwtToken());
    });
  });
}

export function signIn(email: string, password: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const user = new CognitoUser({ Username: email, Pool: pool() });
    user.authenticateUser(new AuthenticationDetails({ Username: email, Password: password }), {
      onSuccess: () => resolve(),
      onFailure: (e: Error) => reject(e),
      newPasswordRequired: () => reject(new Error("É necessário definir uma nova senha. Fale com a administração.")),
    });
  });
}

export function signOut(): void {
  if (env.devAuthBypass || !env.cognitoPoolId) return;
  pool().getCurrentUser()?.signOut();
}
