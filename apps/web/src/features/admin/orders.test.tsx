import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { OrderCard } from "./OrderCard";
import { nextStatus } from "./orderStatus";
import type { AdminOrder } from "../../lib/types";

const order: AdminOrder = {
  id: "o1", number: 7, customerName: "Ana", customerPhone: "31999990000", type: "DELIVERY",
  address: "Rua A, 1", notes: null, status: "RECEIVED", paymentMethod: null, paymentStatus: "PENDING",
  totalCents: 2200, createdAt: new Date().toISOString(), items: [{ name: "Marmita G", qty: 1, unitPriceCents: 2200, notes: null }],
};

describe("fluxo de status", () => {
  it("segue RECEIVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED", () => {
    expect(nextStatus("RECEIVED")).toBe("PREPARING");
    expect(nextStatus("PREPARING")).toBe("OUT_FOR_DELIVERY");
    expect(nextStatus("OUT_FOR_DELIVERY")).toBe("DELIVERED");
    expect(nextStatus("DELIVERED")).toBeNull();
    expect(nextStatus("CANCELED")).toBeNull();
  });
  it("retirada pula a saída para entrega", () => {
    expect(nextStatus("PREPARING", "PICKUP")).toBe("DELIVERED");
  });
});

describe("OrderCard", () => {
  it("o botão principal avança para o próximo status", async () => {
    const onStatus = vi.fn();
    render(<OrderCard order={order} onStatus={onStatus} onPayment={vi.fn()} />);
    await userEvent.click(screen.getByRole("button", { name: /aceitar e começar preparo/i }));
    expect(onStatus).toHaveBeenCalledWith("o1", "PREPARING");
  });
  it("alterna pagamento PENDING → PAID e PAID → PENDING", async () => {
    const onPayment = vi.fn();
    const { rerender } = render(<OrderCard order={order} onStatus={vi.fn()} onPayment={onPayment} />);
    await userEvent.click(screen.getByRole("button", { name: /marcar como pago/i }));
    expect(onPayment).toHaveBeenCalledWith("o1", "PAID");
    rerender(<OrderCard order={{ ...order, paymentStatus: "PAID" }} onStatus={vi.fn()} onPayment={onPayment} />);
    await userEvent.click(screen.getByRole("button", { name: /pago \(desfazer\)/i }));
    expect(onPayment).toHaveBeenLastCalledWith("o1", "PENDING");
  });
  it("pedido entregue não mostra ação de avanço nem cancelar", () => {
    render(<OrderCard order={{ ...order, status: "DELIVERED" }} onStatus={vi.fn()} onPayment={vi.fn()} />);
    expect(screen.queryByRole("button", { name: /cancelar/i })).toBeNull();
    expect(screen.getByTestId("status")).toHaveTextContent("Entregue");
  });
});
