import { env } from "./env";
import { getToken } from "./auth";
import type * as T from "./types";

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public errors?: unknown,
  ) {
    super(message);
  }
}

async function request<R>(method: string, path: string, body?: unknown, admin = false): Promise<R> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (admin) {
    const token = await getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${env.apiUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, "Sem conexão com o servidor. Verifique a internet e tente de novo.");
  }
  if (!res.ok) {
    let data: { message?: string | string[]; errors?: unknown } = {};
    try {
      data = await res.json();
    } catch {
      /* corpo vazio */
    }
    const msg = Array.isArray(data.message) ? data.message.join(" ") : data.message;
    throw new ApiError(res.status, msg ?? "Algo deu errado. Tente novamente.", data.errors);
  }
  if (res.status === 204) return undefined as R;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as R;
}

const qs = (p: Record<string, string | undefined>) => {
  const s = new URLSearchParams();
  for (const [k, v] of Object.entries(p)) if (v) s.set(k, v);
  const str = s.toString();
  return str ? `?${str}` : "";
};

const a = <R>(m: string, p: string, b?: unknown) => request<R>(m, p, b, true);

export const api = {
  getPublicMenu: () => request<T.PublicMenu>("GET", "/public/menu"),
  createOrder: (payload: T.CreateOrderPayload) =>
    request<T.CreateOrderResponse>("POST", "/public/orders", payload),

  listMenuItems: () => a<T.AdminMenuItem[]>("GET", "/admin/menu-items"),
  createMenuItem: (b: Partial<T.AdminMenuItem>) => a<T.AdminMenuItem>("POST", "/admin/menu-items", b),
  updateMenuItem: (id: string, b: Partial<T.AdminMenuItem>) =>
    a<T.AdminMenuItem>("PATCH", `/admin/menu-items/${id}`, b),
  deleteMenuItem: (id: string) => a<void>("DELETE", `/admin/menu-items/${id}`),
  setAvailability: (id: string, availableToday: boolean) =>
    a<T.AdminMenuItem>("POST", `/admin/menu-items/${id}/availability`, { availableToday }),
  requestPhotoUpload: (contentType: string) =>
    a<{ uploadUrl: string; photoUrl: string }>("POST", "/admin/uploads/photo", { contentType }),

  listOrders: (date: string, status?: string) =>
    a<T.AdminOrder[]>("GET", `/admin/orders${qs({ date, status })}`),
  setOrderStatus: (id: string, status: T.OrderStatus) =>
    a<T.AdminOrder>("PATCH", `/admin/orders/${id}/status`, { status }),
  setOrderPayment: (id: string, paymentStatus: T.PaymentStatus, paymentMethod?: T.PaymentMethod) =>
    a<T.AdminOrder>("PATCH", `/admin/orders/${id}/payment`, { paymentStatus, paymentMethod }),

  listTransactions: (from?: string, to?: string) =>
    a<T.Transaction[]>("GET", `/admin/finance/transactions${qs({ from, to })}`),
  createTransaction: (b: Omit<T.Transaction, "id">) => a<T.Transaction>("POST", "/admin/finance/transactions", b),
  deleteTransaction: (id: string) => a<void>("DELETE", `/admin/finance/transactions/${id}`),
  financeSummary: (from?: string, to?: string) =>
    a<T.FinanceSummary>("GET", `/admin/finance/summary${qs({ from, to })}`),

  listStock: () => a<T.StockItem[]>("GET", "/admin/stock/items"),
  createStock: (b: Omit<T.StockItem, "id" | "low">) => a<T.StockItem>("POST", "/admin/stock/items", b),
  updateStock: (id: string, b: Partial<T.StockItem>) => a<T.StockItem>("PATCH", `/admin/stock/items/${id}`, b),
  deleteStock: (id: string) => a<void>("DELETE", `/admin/stock/items/${id}`),
  stockMovement: (id: string, b: { type: "IN" | "OUT"; quantity: number; note?: string }) =>
    a<T.StockItem>("POST", `/admin/stock/items/${id}/movements`, b),

  listEmployees: () => a<T.Employee[]>("GET", "/admin/employees"),
  createEmployee: (b: Omit<T.Employee, "id">) => a<T.Employee>("POST", "/admin/employees", b),
  updateEmployee: (id: string, b: Partial<T.Employee>) => a<T.Employee>("PATCH", `/admin/employees/${id}`, b),
  deleteEmployee: (id: string) => a<void>("DELETE", `/admin/employees/${id}`),
  listPayments: (id: string) => a<T.EmployeePayment[]>("GET", `/admin/employees/${id}/payments`),
  createPayment: (id: string, b: Omit<T.EmployeePayment, "id">) =>
    a<T.EmployeePayment>("POST", `/admin/employees/${id}/payments`, b),
};
