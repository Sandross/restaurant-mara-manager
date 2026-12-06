import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/api";
import { formatCents } from "../../lib/money";
import { Brand } from "../../components/Brand";
import { ErrorBox, Loading } from "../../components/Feedback";
import { useCart } from "./CartContext";
import { CartPanel } from "./CartPanel";

export function MenuPage() {
  const { lines, dispatch, totalCents, count } = useCart();
  const [open, setOpen] = useState(false);
  const q = useQuery({ queryKey: ["public-menu"], queryFn: api.getPublicMenu });

  useEffect(() => {
    if (q.data) dispatch({ type: "sync", available: q.data.items });
  }, [q.data, dispatch]);

  const qtyOf = (id: string) => lines.find((l) => l.menuItemId === id)?.qty ?? 0;
  const canOrder = !!q.data && q.data.isOpen && q.data.items.length > 0;
  const dateLabel = q.data
    ? new Date(q.data.date + "T12:00:00").toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" })
    : "";

  return (
    <div className="mx-auto max-w-2xl pb-28">
      <header className="flex items-center justify-between px-4 py-4 border-b border-line">
        <Brand />
      </header>
      <main id="conteudo" className="px-4">
        <h1 className="mt-5 text-2xl font-bold">Cardápio do dia</h1>
        {dateLabel && <p className="text-base text-neutral-300 first-letter:uppercase">{dateLabel}</p>}

        {q.isLoading && <Loading label="Carregando o cardápio..." />}
        {q.isError && <ErrorBox message={(q.error as Error).message} onRetry={() => q.refetch()} />}
        {q.data && !canOrder && (
          <div role="status" className="card mt-5 p-5 text-center text-lg">
            {q.data.isOpen
              ? "Ainda não publicamos o cardápio de hoje. Volte daqui a pouco!"
              : "Hoje não estamos recebendo pedidos pelo site. Volte amanhã!"}
          </div>
        )}

        <ul className="mt-4 grid gap-4">
          {q.data?.items.map((item) => {
            const qty = qtyOf(item.id);
            return (
              <li key={item.id} className="card overflow-hidden">
                {item.photoUrl ? (
                  <img src={item.photoUrl} alt={`Foto de ${item.name}`} loading="lazy" className="h-48 w-full object-cover" />
                ) : (
                  <div className="h-24 w-full bg-black/40 grid place-items-center font-script text-2xl text-neutral-400" aria-hidden="true">Dona Mara</div>
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-xl font-bold">{item.name}</h2>
                    <p className="text-xl font-bold text-accent whitespace-nowrap">{formatCents(item.priceCents)}</p>
                  </div>
                  <p className="mt-1 text-base text-neutral-300">{item.description}</p>
                  <div className="mt-4 flex items-center gap-3">
                    {qty === 0 ? (
                      <button type="button" className="btn btn-primary w-full" disabled={!canOrder}
                        onClick={() => dispatch({ type: "add", item })}>
                        Adicionar ao pedido
                      </button>
                    ) : (
                      <>
                        <button type="button" className="btn btn-secondary" aria-label={`Diminuir ${item.name}`}
                          onClick={() => dispatch({ type: "setQty", menuItemId: item.id, qty: qty - 1 })}>−</button>
                        <span className="min-w-10 text-center text-xl font-bold" aria-live="polite" aria-label={`${qty} no pedido`}>{qty}</span>
                        <button type="button" className="btn btn-primary" aria-label={`Aumentar ${item.name}`}
                          onClick={() => dispatch({ type: "add", item })}>+</button>
                      </>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </main>

      {count > 0 && !open && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-line bg-ink/95 p-3 backdrop-blur">
          <button type="button" className="btn btn-primary mx-auto flex w-full max-w-2xl justify-between" onClick={() => setOpen(true)}>
            <span>Ver pedido ({count} {count === 1 ? "item" : "itens"})</span>
            <span>{formatCents(totalCents)}</span>
          </button>
        </div>
      )}
      {open && <CartPanel onClose={() => setOpen(false)} />}
      <footer className="px-4 pt-8 text-center text-base text-neutral-400">
        Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG
      </footer>
    </div>
  );
}
