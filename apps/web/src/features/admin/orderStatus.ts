import type { OrderStatus } from "../../lib/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  RECEIVED: "Recebido",
  PREPARING: "Em preparo",
  OUT_FOR_DELIVERY: "Saiu para entrega",
  DELIVERED: "Entregue",
  CANCELED: "Cancelado",
};

/** Próximo passo do fluxo; pedidos de retirada pulam "Saiu para entrega". */
export function nextStatus(status: OrderStatus, type: "DELIVERY" | "PICKUP" = "DELIVERY"): OrderStatus | null {
  switch (status) {
    case "RECEIVED":
      return "PREPARING";
    case "PREPARING":
      return type === "PICKUP" ? "DELIVERED" : "OUT_FOR_DELIVERY";
    case "OUT_FOR_DELIVERY":
      return "DELIVERED";
    default:
      return null;
  }
}

export const NEXT_ACTION_LABEL: Record<OrderStatus, string> = {
  RECEIVED: "",
  PREPARING: "Começar preparo",
  OUT_FOR_DELIVERY: "Saiu para entrega",
  DELIVERED: "Marcar como entregue",
  CANCELED: "",
};

export const isFinal = (s: OrderStatus) => s === "DELIVERED" || s === "CANCELED";
