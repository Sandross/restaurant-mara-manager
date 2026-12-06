import { formatCents } from "../../lib/money";
import type { AdminOrder, OrderStatus, PaymentStatus } from "../../lib/types";
import { NEXT_ACTION_LABEL, STATUS_LABEL, isFinal, nextStatus } from "./orderStatus";

interface Props {
  order: AdminOrder;
  busy?: boolean;
  onStatus: (id: string, s: OrderStatus) => void;
  onPayment: (id: string, p: PaymentStatus) => void;
}

export function OrderCard({ order, busy, onStatus, onPayment }: Props) {
  const next = nextStatus(order.status, order.type);
  const paid = order.paymentStatus === "PAID";
  const time = new Date(order.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return (
    <li className="card p-4" aria-label={`Pedido ${order.number} de ${order.customerName}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xl font-bold">#{order.number} · {order.customerName}</p>
          <p className="text-base text-neutral-300">{time} · {order.type === "DELIVERY" ? "Entrega" : "Retirada"}</p>
        </div>
        <p className="text-xl font-bold text-accent">{formatCents(order.totalCents)}</p>
      </div>

      <p className="mt-2 inline-block rounded-lg border-2 border-white px-3 py-1 text-base font-semibold" data-testid="status">
        {STATUS_LABEL[order.status]}
      </p>

      <ul className="mt-3 text-base">
        {order.items.map((i, idx) => (
          <li key={idx}>{i.qty}x {i.name}{i.notes ? ` (${i.notes})` : ""}</li>
        ))}
      </ul>
      {order.type === "DELIVERY" && order.address && <p className="mt-2 text-base">📍 {order.address}</p>}
      {order.notes && <p className="mt-1 text-base">📝 {order.notes}</p>}
      <p className="mt-1 text-base">
        <a className="underline" href={`tel:${order.customerPhone}`}>📞 {order.customerPhone}</a>
      </p>

      <div className="mt-4 grid gap-3">
        {next && (
          <button type="button" className="btn btn-primary w-full min-h-[56px]" disabled={busy}
            onClick={() => onStatus(order.id, next)}>
            {order.status === "RECEIVED" ? "Aceitar e começar preparo" : NEXT_ACTION_LABEL[next]}
          </button>
        )}
        <div className="grid grid-cols-2 gap-3">
          <button type="button" className={`btn ${paid ? "btn-secondary" : "btn-primary"}`} disabled={busy}
            aria-pressed={paid} onClick={() => onPayment(order.id, paid ? "PENDING" : "PAID")}>
            {paid ? "✓ Pago (desfazer)" : "Marcar como pago"}
          </button>
          {!isFinal(order.status) ? (
            <button type="button" className="btn btn-danger" disabled={busy}
              onClick={() => window.confirm(`Cancelar o pedido #${order.number}?`) && onStatus(order.id, "CANCELED")}>
              Cancelar
            </button>
          ) : <span />}
        </div>
        <p className="text-base">Pagamento: <strong>{paid ? "✓ Pago" : "⏳ Pendente"}</strong>{order.paymentMethod ? ` (${order.paymentMethod})` : ""}</p>
      </div>
    </li>
  );
}
