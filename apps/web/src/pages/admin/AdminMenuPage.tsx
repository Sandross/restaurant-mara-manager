import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { centsToInput, formatCents, parseToCents } from "../../lib/money";
import type { AdminMenuItem } from "../../lib/types";
import { ErrorBox, Field, Loading, errProps } from "../../components/Feedback";

async function uploadPhoto(file: File): Promise<string> {
  const { uploadUrl, photoUrl } = await api.requestPhotoUpload(file.type || "image/jpeg");
  const res = await fetch(uploadUrl, { method: "PUT", headers: { "Content-Type": file.type || "image/jpeg" }, body: file });
  if (!res.ok) throw new Error("Não foi possível enviar a foto. Tente de novo.");
  return photoUrl;
}

function ItemEditor({ item, onClose }: { item: AdminMenuItem | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [name, setName] = useState(item?.name ?? "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [price, setPrice] = useState(item ? centsToInput(item.priceCents) : "");
  const [photoUrl, setPhotoUrl] = useState(item?.photoUrl ?? null);
  const [errs, setErrs] = useState<{ name?: string; price?: string }>({});

  const upload = useMutation({ mutationFn: uploadPhoto, onSuccess: setPhotoUrl });
  const save = useMutation({
    mutationFn: () => {
      const body = { name: name.trim(), description: description.trim(), priceCents: parseToCents(price), photoUrl };
      return item ? api.updateMenuItem(item.id, body) : api.createMenuItem({ ...body, availableToday: true });
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-menu"] }); onClose(); },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const next: typeof errs = {};
    if (name.trim().length < 2) next.name = "Informe o nome do prato.";
    if (Number.isNaN(parseToCents(price))) next.price = "Informe o preço, por exemplo 22,00.";
    setErrs(next);
    if (!next.name && !next.price) save.mutate();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card mb-5 p-4" aria-label={item ? `Editar ${item.name}` : "Novo prato"}>
      <h2 className="mb-3 text-xl font-bold">{item ? "Editar prato" : "Novo prato"}</h2>
      <Field id="mi-name" label="Nome" error={errs.name}><input {...errProps("mi-name", errs.name)} className="field" value={name} onChange={(e) => setName(e.target.value)} /></Field>
      <Field id="mi-desc" label="Descrição"><textarea id="mi-desc" className="field" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} /></Field>
      <Field id="mi-price" label="Preço (R$)" error={errs.price}><input {...errProps("mi-price", errs.price)} className="field" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
      <div className="mb-4">
        <label htmlFor="mi-photo" className="label">Foto</label>
        {photoUrl && <img src={photoUrl} alt="Foto atual do prato" className="mb-2 h-32 w-full rounded-xl object-cover" />}
        <input id="mi-photo" type="file" accept="image/*" className="field" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload.mutate(f); }} />
        {upload.isPending && <p role="status" className="mt-1 text-base">Enviando foto...</p>}
        {upload.isError && <p role="alert" className="err">⚠ {(upload.error as Error).message}</p>}
      </div>
      {save.isError && <p role="alert" className="err mb-3">⚠ {(save.error as Error).message}</p>}
      <div className="grid grid-cols-2 gap-3">
        <button type="submit" className="btn btn-primary" disabled={save.isPending || upload.isPending}>{save.isPending ? "Salvando..." : "Salvar"}</button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancelar</button>
      </div>
    </form>
  );
}

export function AdminMenuPage() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: ["admin-menu"], queryFn: api.listMenuItems });
  const [editing, setEditing] = useState<AdminMenuItem | "new" | null>(null);
  const toggle = useMutation({
    mutationFn: (v: { id: string; on: boolean }) => api.setAvailability(v.id, v.on),
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: ["admin-menu"] });
      qc.setQueryData<AdminMenuItem[]>(["admin-menu"], (old) => old?.map((i) => (i.id === v.id ? { ...i, availableToday: v.on } : i)));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: ["admin-menu"] }),
  });
  const del = useMutation({ mutationFn: api.deleteMenuItem, onSuccess: () => qc.invalidateQueries({ queryKey: ["admin-menu"] }) });
  const on = q.data?.filter((i) => i.availableToday).length ?? 0;

  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Cardápio do dia</h1>
        <button type="button" className="btn btn-primary" onClick={() => setEditing("new")}>+ Novo prato</button>
      </div>
      <p className="mt-1 text-base text-neutral-300" aria-live="polite">{on} prato(s) disponível(is) hoje. Toque no botão para ligar ou desligar.</p>
      <div className="mt-4">
        {editing && <ItemEditor key={editing === "new" ? "new" : editing.id} item={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      </div>
      {q.isLoading && <Loading />}
      {q.isError && <ErrorBox message={(q.error as Error).message} onRetry={() => q.refetch()} />}
      <ul className="grid gap-3">
        {q.data?.map((i) => (
          <li key={i.id} className="card flex gap-3 p-3">
            {i.photoUrl ? <img src={i.photoUrl} alt="" className="h-20 w-20 shrink-0 rounded-xl object-cover" /> : <div className="h-20 w-20 shrink-0 rounded-xl bg-black/40" aria-hidden="true" />}
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold">{i.name}</p>
              <p className="text-base text-accent">{formatCents(i.priceCents)}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" role="switch" aria-checked={i.availableToday} aria-label={`${i.name} disponível hoje`}
                  className={`btn ${i.availableToday ? "btn-primary" : "btn-secondary"}`}
                  onClick={() => toggle.mutate({ id: i.id, on: !i.availableToday })}>
                  {i.availableToday ? "✓ Disponível" : "✕ Indisponível"}
                </button>
                <button type="button" className="btn btn-secondary" aria-label={`Editar ${i.name}`} onClick={() => setEditing(i)}>Editar</button>
                <button type="button" className="btn btn-danger" aria-label={`Excluir ${i.name}`}
                  onClick={() => window.confirm(`Excluir "${i.name}"?`) && del.mutate(i.id)}>Excluir</button>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
