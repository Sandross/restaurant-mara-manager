import type { ReactNode } from "react";

export function Loading({ label = "Carregando..." }: { label?: string }) {
  return (
    <p role="status" className="p-6 text-center text-lg text-neutral-300">
      {label}
    </p>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="card m-4 p-5 border-danger text-center">
      <p className="text-lg font-semibold text-danger">Não deu certo</p>
      <p className="mt-1 text-base">{message}</p>
      {onRetry && (
        <button type="button" className="btn btn-secondary mt-4" onClick={onRetry}>
          Tentar de novo
        </button>
      )}
    </div>
  );
}

export function Field({ id, label, error, children, hint }: { id: string; label: string; error?: string; hint?: string; children: ReactNode }) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="label">{label}</label>
      {hint && <p id={`${id}-hint`} className="text-base text-neutral-300 mb-1">{hint}</p>}
      {children}
      {error && <p id={`${id}-err`} className="err">⚠ {error}</p>}
    </div>
  );
}

export const errProps = (id: string, error?: string, hint?: string) => ({
  id,
  "aria-invalid": error ? (true as const) : undefined,
  "aria-describedby": [error ? `${id}-err` : "", hint ? `${id}-hint` : ""].filter(Boolean).join(" ") || undefined,
});
