import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Brand } from "../../components/Brand";
import { Field, errProps } from "../../components/Feedback";
import { useAuth } from "../../features/admin/auth-context";

export function LoginPage() {
  const { authed, signIn } = useAuth();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (authed) return <Navigate to="/admin" replace />;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email || !password) return setError("Preencha e-mail e senha.");
    setBusy(true);
    setError("");
    try {
      await signIn(email.trim(), password);
      nav("/admin", { replace: true });
    } catch (err) {
      setError((err as Error).message.includes("Incorrect") ? "E-mail ou senha incorretos." : (err as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Brand />
      <h1 className="mt-8 mb-4 text-2xl font-bold">Entrar no painel</h1>
      <form onSubmit={onSubmit} noValidate>
        <Field id="email" label="E-mail">
          <input {...errProps("email")} className="field" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field id="password" label="Senha">
          <input {...errProps("password")} className="field" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        {error && <p role="alert" className="err mb-3 text-lg">⚠ {error}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button>
      </form>
    </main>
  );
}
