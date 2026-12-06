import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../../lib/api";
import type { OrderStatus, PaymentStatus } from "../../lib/types";
import { ErrorBox, Loading } from "../../components/Feedback";
import { OrderCard } from "../../features/admin/OrderCard";
import { isFinal } from "../../features/admin/orderStatus";

export const POLL_MS = 12_000;
const todayStr = () => new Date().toLocaleDateString("sv-SE"); // YYYY-MM-DD, data local

export function OrdersPage() {
  const qc = useQueryClient();
  const date = todayStr();
  const q = useQuery({ queryKey: ["orders", date], queryFn: () => api.listOrders(date), refetchInterval: POLL_MS });
  const done = () => qc.invalidateQueries({ queryKey: ["orders"] });
  const status = useMutation({ mutationFn: (v: { id: string; s: OrderStatus }) => api.setOrderStatus(v.id, v.s), onSuccess: done });
  const payment = useMutation({ mutationFn: (v: { id: string; p: PaymentStatus }) => api.setOrderPayment(v.id, v.p, v.p === "PAID" ? "CASH" : undefined), onSuccess: done });

  const orders = q.data ?? [];
  const open = orders.filter((o) => !isFinal(o.status));
  const closed = orders.filter((o) => isFinal(o.status));
  const pending = orders.filter((o) => o.paymentStatus === "PENDING" && o.status !== "CANCELED").length;
  const err = status.error ?? payment.error;

  const render = (list: typeof orders) => (
    <ul className="grid gap-4">
      {list.map((o) => (
        <OrderCard key={o.id} order={o} busy={status.isPending || payment.isPending}
          onStatus={(id, s) => status.mutate({ id, s })} onPayment={(id, p) => payment.mutate({ id, p })} />
      ))}
    </ul>
  );

  return (
    <>
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-2xl font-bold">Pedidos de hoje</h1>
        <button type="button" className="btn btn-secondary" onClick={() => q.refetch()}>Atualizar</button>
      </div>
      <p className="mt-1 text-base text-neutral-300" aria-live="polite">
        {open.length} em andamento · {pending} com pagamento pendente · atualiza sozinho
      </p>
      {q.isLoading && <Loading />}
      {q.isError && <ErrorBox message={(q.error as Error).message} onRetry={() => q.refetch()} />}
      {err && <p role="alert" className="err my-3">⚠ {(err as Error).message}</p>}
      {q.data && orders.length === 0 && <p className="card mt-5 p-5 text-center text-lg">Nenhum pedido hoje ainda.</p>}
      <section aria-label="Em andamento" className="mt-4">{render(open)}</section>
      {closed.length > 0 && (
        <section aria-labelledby="fin" className="mt-8">
          <h2 id="fin" className="mb-3 text-xl font-bold">Finalizados</h2>
          {render(closed)}
        </section>
      )}
    </>
  );
}
