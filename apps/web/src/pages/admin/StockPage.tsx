import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { ErrorBox, Field, Loading, errProps } from "../../components/Feedback";

export function StockPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["stock"], queryFn: api.listStock });
  const refresh = () => qc.invalidateQueries({ queryKey: ["stock"] });
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [min, setMin] = useState("");
  const [err, setErr] = useState("");
  const add = useMutation({
    mutationFn: () => api.createStock({ name: name.trim(), unit, quantity: 0, minQuantity: Number(min.replace(",", ".")) || 0 }),
    onSuccess: () => { setName(""); setMin(""); refresh(); },
  });
  const move = useMutation({
    mutationFn: (v: { id: string; type: "IN" | "OUT"; quantity: number }) => api.stockMovement(v.id, { type: v.type, quantity: v.quantity }),
    onSuccess: refresh,
  });
  const del = useMutation({ mutationFn: api.deleteStock, onSuccess: refresh });
  const [qty, setQty] = useState<Record<string, string>>({});

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return setErr("Informe o nome do insumo.");
    setErr("");
    add.mutate();
  }
  function doMove(id: string, type: "IN" | "OUT") {
    const n = Number((qty[id] ?? "").replace(",", "."));
    if (!n || n <= 0) return window.alert("Informe a quantidade (maior que zero).");
    move.mutate({ id, type, quantity: n });
    setQty((s) => ({ ...s, [id]: "" }));
  }

  return (
    <>
      <h1 className="text-2xl font-bold">Estoque</h1>
      <form onSubmit={onSubmit} noValidate className="card mt-4 p-4" aria-label="Novo insumo">
        <h2 className="mb-3 text-xl font-bold">Novo insumo</h2>
        <Field id="st-name" label="Nome" error={err}><input {...errProps("st-name", err)} className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field id="st-unit" label="Unidade"><select id="st-unit" className="field" value={unit} onChange={(e) => setUnit(e.target.value)}>{["kg", "g", "L", "un", "cx"].map((u) => <option key={u}>{u}</option>)}</select></Field>
          <Field id="st-min" label="Estoque mínimo"><input id="st-min" className="field" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} /></Field>
        </div>
        <button type="submit" className="btn btn-primary w-full" disabled={add.isPending}>Adicionar</button>
      </form>
      {q.isLoading && <Loading />}
      {q.isError && <ErrorBox message={(q.error as Error).message} onRetry={() => q.refetch()} />}
      {move.isError && <p role="alert" className="err mt-3">⚠ {(move.error as Error).message}</p>}
      <ul className="mt-5 grid gap-3">
        {q.data?.map((s) => (
          <li key={s.id} className={`card p-4 ${s.low ? "border-danger border-2" : ""}`}>
            <div className="flex justify-between gap-3">
              <p className="text-lg font-bold">{s.name}</p>
              <p className="text-lg font-bold">{s.quantity} {s.unit}</p>
            </div>
            {s.low && <p className="mt-1 text-base font-semibold text-danger">⚠ Estoque baixo (mínimo {s.minQuantity} {s.unit})</p>}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <label htmlFor={`q-${s.id}`} className="sr-only">Quantidade de {s.name}</label>
              <input id={`q-${s.id}`} className="field !w-28" inputMode="decimal" placeholder="Qtd" value={qty[s.id] ?? ""} onChange={(e) => setQty((v) => ({ ...v, [s.id]: e.target.value }))} />
              <button type="button" className="btn btn-primary" onClick={() => doMove(s.id, "IN")}>+ Entrada</button>
              <button type="button" className="btn btn-secondary" onClick={() => doMove(s.id, "OUT")}>− Saída</button>
              <button type="button" className="btn btn-danger" aria-label={`Excluir ${s.name}`} onClick={() => window.confirm(`Excluir ${s.name}?`) && del.mutate(s.id)}>🗑</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
