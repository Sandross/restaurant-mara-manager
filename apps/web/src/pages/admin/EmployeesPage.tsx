import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { formatCents, parseToCents } from "../../lib/money";
import { ErrorBox, Field, Loading, errProps } from "../../components/Feedback";
import type { Employee } from "../../lib/types";

function Payments({ emp }: { emp: Employee }) {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["payments", emp.id], queryFn: () => api.listPayments(emp.id) });
  const [amount, setAmount] = useState(String(emp.monthlySalaryCents / 100).replace(".", ","));
  const [ref, setRef] = useState("");
  const [err, setErr] = useState("");
  const add = useMutation({
    mutationFn: () => api.createPayment(emp.id, { amountCents: parseToCents(amount), paidAt: new Date().toISOString(), reference: ref || null, note: null }),
    onSuccess: () => { setRef(""); qc.invalidateQueries({ queryKey: ["payments", emp.id] }); },
  });
  function submit(e: FormEvent) {
    e.preventDefault();
    const c = parseToCents(amount);
    if (Number.isNaN(c) || c <= 0) return setErr("Informe um valor maior que zero.");
    setErr("");
    add.mutate();
  }
  return (
    <div className="mt-3 border-t border-line pt-3">
      <form onSubmit={submit} noValidate>
        <Field id={`pa-${emp.id}`} label="Registrar pagamento (R$)" error={err}><input {...errProps(`pa-${emp.id}`, err)} className="field" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} /></Field>
        <Field id={`pr-${emp.id}`} label="Referência (ex.: 12/2026)"><input id={`pr-${emp.id}`} className="field" value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
        <button type="submit" className="btn btn-primary w-full" disabled={add.isPending}>Registrar pagamento</button>
      </form>
      {q.isLoading && <Loading />}
      <ul className="mt-3 text-base">
        {q.data?.map((p) => <li key={p.id}>{new Date(p.paidAt).toLocaleDateString("pt-BR")} · {formatCents(p.amountCents)}{p.reference ? ` · ${p.reference}` : ""}</li>)}
        {q.data?.length === 0 && <li className="text-neutral-300">Nenhum pagamento registrado.</li>}
      </ul>
    </div>
  );
}

export function EmployeesPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["employees"], queryFn: api.listEmployees });
  const refresh = () => qc.invalidateQueries({ queryKey: ["employees"] });
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [salary, setSalary] = useState("");
  const [errs, setErrs] = useState<{ name?: string; salary?: string }>({});
  const [open, setOpen] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: () => api.createEmployee({ name: name.trim(), role: role.trim(), monthlySalaryCents: parseToCents(salary) }),
    onSuccess: () => { setName(""); setRole(""); setSalary(""); refresh(); },
  });
  const del = useMutation({ mutationFn: api.deleteEmployee, onSuccess: refresh });

  function submit(e: FormEvent) {
    e.preventDefault();
    const n: typeof errs = {};
    if (name.trim().length < 2) n.name = "Informe o nome.";
    if (Number.isNaN(parseToCents(salary))) n.salary = "Informe o salário mensal, por exemplo 2200,00.";
    setErrs(n);
    if (!n.name && !n.salary) add.mutate();
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Equipe</h1>
      <p className="mt-1 text-base text-neutral-300">Somente registro de valores e datas pagas (sem encargos).</p>
      <form onSubmit={submit} noValidate className="card mt-4 p-4" aria-label="Novo funcionário">
        <h2 className="mb-3 text-xl font-bold">Novo funcionário</h2>
        <Field id="em-name" label="Nome" error={errs.name}><input {...errProps("em-name", errs.name)} className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field id="em-role" label="Função"><input id="em-role" className="field" value={role} onChange={(e) => setRole(e.target.value)} /></Field>
        <Field id="em-salary" label="Salário mensal (R$)" error={errs.salary}><input {...errProps("em-salary", errs.salary)} className="field" inputMode="decimal" value={salary} onChange={(e) => setSalary(e.target.value)} /></Field>
        <button type="submit" className="btn btn-primary w-full" disabled={add.isPending}>Adicionar</button>
      </form>
      {q.isLoading && <Loading />}
      {q.isError && <ErrorBox message={(q.error as Error).message} onRetry={() => q.refetch()} />}
      <ul className="mt-5 grid gap-3">
        {q.data?.map((e) => (
          <li key={e.id} className="card p-4">
            <div className="flex justify-between gap-3">
              <div><p className="text-lg font-bold">{e.name}</p><p className="text-base text-neutral-300">{e.role}</p></div>
              <p className="text-lg font-bold">{formatCents(e.monthlySalaryCents)}</p>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button type="button" className="btn btn-secondary" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)}>Pagamentos</button>
              <button type="button" className="btn btn-danger" aria-label={`Excluir ${e.name}`} onClick={() => window.confirm(`Excluir ${e.name}?`) && del.mutate(e.id)}>Excluir</button>
            </div>
            {open === e.id && <Payments emp={e} />}
          </li>
        ))}
      </ul>
    </>
  );
}
