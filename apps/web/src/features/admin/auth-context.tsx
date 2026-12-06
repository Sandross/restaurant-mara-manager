import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { getToken, signIn as cognitoSignIn, signOut as cognitoSignOut } from "../../lib/auth";

interface AuthCtx {
  ready: boolean;
  authed: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => void;
}
const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [authed, setAuthed] = useState(false);
  useEffect(() => {
    getToken().then((t) => {
      setAuthed(!!t);
      setReady(true);
    });
  }, []);
  const value: AuthCtx = {
    ready,
    authed,
    signIn: async (e, p) => {
      await cognitoSignIn(e, p);
      setAuthed(true);
    },
    signOut: () => {
      cognitoSignOut();
      setAuthed(false);
    },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth fora de AuthProvider");
  return c;
}
