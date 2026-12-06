import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { formatCents, parseToCents } from "../../lib/money";
import { ErrorBox, Field, Loading, errProps } from "../../components/Feedback";

export function FinancePage() {
  const qc = useQueryClient();
  const tx = useQuery({ queryKey: ["tx"], queryFn: () => api.listTransactions() });
  const sum = useQuery({ queryKey: ["tx-sum"], queryFn: () => api.financeSummary() });
  const refresh = () => { qc.invalidateQueries({ queryKey: ["tx"] }); qc.invalidateQueries({ queryKey: ["tx-sum"] }); };
  const [type, setType] = useState<"INCOME" | "EXPENSE">("EXPENSE");
  const [desc, setDesc] = useState("");
  const [amount, setAmount] = useState("");
  const [errs, setErrs] = useState<{ desc?: string; amount?: string }>({});
  const add = useMutation({
    mutationFn: () => api.createTransaction({ type, description: desc.trim(), amountCents: parseToCents(amount), occurredAt: new Date().toISOString() }),
    onSuccess: () => { setDesc(""); setAmount(""); refresh(); },
  });
  const del = useMutation({ mutationFn: api.deleteTransaction, onSuccess: refresh });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const n: typeof errs = {};
    if (desc.trim().length < 2) n.desc = "Descreva o lançamento.";
    const c = parseToCents(amount);
    if (Number.isNaN(c) || c <= 0) n.amount = "Informe um valor maior que zero.";
    setErrs(n);
    if (!n.desc && !n.amount) add.mutate();
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Financeiro</h1>
      {sum.data && (
        <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
          {([["Entradas", sum.data.incomeCents], ["Saídas", sum.data.expenseCents], ["Saldo", sum.data.balanceCents]] as const).map(([l, v]) => (
            <div key={l} className="card p-3"><dt className="text-base text-neutral-300">{l}</dt><dd className="text-lg font-bold">{formatCents(v)}</dd></div>
          ))}
        </dl>
      )}
      <form onSubmit={onSubmit} noValidate className="card mt-5 p-4" aria-label="Novo lançamento">
        <h2 className="mb-3 text-xl font-bold">Novo lançamento</h2>
        <fieldset className="mb-4"><legend className="label">Tipo</legend>
          <div className="grid grid-cols-2 gap-3">
            {(["INCOME", "EXPENSE"] as const).map((t) => (
              <label key={t} className={`btn cursor-pointer ${type === t ? "border-accent bg-accent/15" : "border-line"}`}>
                <input type="radio" name="tx-type" className="sr-only" checked={type === t} onChange={() => setType(t)} />
                {type === t ? "✓ " : ""}{t === "INCOME" ? "Entrada" : "Saída"}
              </label>
            ))}
          </div>
        </fieldset>
        <Field id="tx-desc" label="Descrição" error={errs.desc}><input {...errProps("tx-desc", errs.desc)} className="field" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
        <Field id="tx-amount" label="Valor (R$)" error={errs.amount}><input {...errProps("tx-amount", errs.amount)} className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        {add.isError && <p role="alert" className="err mb-3">⚠ {(add.error as Error).message}</p>}
        <button type="submit" className="btn btn-primary w-full" disabled={add.isPending}>Lançar</button>
      </form>
      {tx.isLoading && <Loading />}
      {tx.isError && <ErrorBox message={(tx.error as Error).message} onRetry={() => tx.refetch()} />}
      <ul className="mt-5 grid gap-2">
        {tx.data?.map((t) => (
          <li key={t.id} className="card flex items-center justify-between gap-3 p-3">
            <div>
              <p className="text-base font-semibold">{t.description}</p>
              <p className="text-base text-neutral-300">{new Date(t.occurredAt).toLocaleDateString("pt-BR")}</p>
            </div>
            <div className="flex items-center gap-2">
              <p className={`text-lg font-bold ${t.type === "INCOME" ? "text-ok" : "text-danger"}`}>{t.type === "INCOME" ? "+ Entrada " : "− Saída "}{formatCents(t.amountCents)}</p>
              <button type="button" className="btn btn-danger" aria-label={`Excluir ${t.description}`} onClick={() => window.confirm("Excluir lançamento?") && del.mutate(t.id)}>🗑</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
