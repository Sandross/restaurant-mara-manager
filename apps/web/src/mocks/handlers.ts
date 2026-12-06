import { http, HttpResponse } from "msw";
import { env } from "../lib/env";
import type * as T from "../lib/types";

const photo = (label: string, color: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400"><rect width="640" height="400" fill="${color}"/><circle cx="320" cy="200" r="130" fill="#fff" opacity=".9"/><circle cx="320" cy="200" r="100" fill="${color}" opacity=".35"/><text x="320" y="360" font-size="34" text-anchor="middle" fill="#fff" font-family="sans-serif">${label}</text></svg>`,
  )}`;

let menu: T.AdminMenuItem[] = [
  { id: "m1", name: "Marmita G", description: "Arroz, feijão, frango grelhado, salada e farofa", priceCents: 2200, photoUrl: photo("Marmita G", "#8a4b2a"), availableToday: true, sortOrder: 1 },
  { id: "m2", name: "Marmita M", description: "Arroz, feijão, bife acebolado e legumes", priceCents: 1800, photoUrl: photo("Marmita M", "#556b2f"), availableToday: true, sortOrder: 2 },
  { id: "m3", name: "Feijoada completa", description: "Feijão preto, linguiça, costelinha, couve e laranja", priceCents: 2800, photoUrl: photo("Feijoada", "#3d2b1f"), availableToday: true, sortOrder: 3 },
  { id: "m4", name: "Parmegiana de frango", description: "Filé empanado com molho e queijo, arroz e batata frita", priceCents: 2500, photoUrl: null, availableToday: false, sortOrder: 4 },
  { id: "m5", name: "Suco natural 500ml", description: "Laranja, limão ou maracujá", priceCents: 700, photoUrl: photo("Suco", "#c9751b"), availableToday: true, sortOrder: 5 },
];

const today = () => new Date().toISOString();
let orders: T.AdminOrder[] = [
  { id: "o1", number: 1, customerName: "João Silva", customerPhone: "31999990001", type: "DELIVERY", address: "Rua das Flores, 45, Riviera", notes: "sem cebola", status: "RECEIVED", paymentMethod: null, paymentStatus: "PENDING", totalCents: 4400, createdAt: today(), items: [{ name: "Marmita G", qty: 2, unitPriceCents: 2200, notes: null }] },
  { id: "o2", number: 2, customerName: "Maria Souza", customerPhone: "31999990002", type: "PICKUP", address: null, notes: null, status: "PREPARING", paymentMethod: "PIX", paymentStatus: "PAID", totalCents: 2500, createdAt: today(), items: [{ name: "Marmita M", qty: 1, unitPriceCents: 1800, notes: null }, { name: "Suco natural 500ml", qty: 1, unitPriceCents: 700, notes: null }] },
  { id: "o3", number: 3, customerName: "Carlos Lima", customerPhone: "31999990003", type: "DELIVERY", address: "Av. Principal, 300, apto 12", notes: "interfone quebrado, ligar", status: "OUT_FOR_DELIVERY", paymentMethod: null, paymentStatus: "PENDING", totalCents: 2800, createdAt: today(), items: [{ name: "Feijoada completa", qty: 1, unitPriceCents: 2800, notes: null }] },
];
let transactions: T.Transaction[] = [
  { id: "t1", type: "INCOME", description: "Pedido #2", amountCents: 2500, category: "Vendas", occurredAt: today() },
  { id: "t2", type: "EXPENSE", description: "Compra de frango", amountCents: 18000, category: "Insumos", occurredAt: today() },
];
let stock: T.StockItem[] = [
  { id: "s1", name: "Arroz", unit: "kg", quantity: 25, minQuantity: 10 },
  { id: "s2", name: "Feijão", unit: "kg", quantity: 6, minQuantity: 8 },
  { id: "s3", name: "Frango", unit: "kg", quantity: 14, minQuantity: 10 },
];
let employees: T.Employee[] = [
  { id: "e1", name: "Kelly Kinter", role: "Administradora", monthlySalaryCents: 280000 },
  { id: "e2", name: "Cozinheira", role: "Cozinha", monthlySalaryCents: 220000 },
];
const payments: Record<string, T.EmployeePayment[]> = {
  e1: [{ id: "p1", amountCents: 280000, paidAt: today(), reference: "11/2026", note: null }],
};

const withLow = (s: T.StockItem): T.StockItem => ({ ...s, low: s.quantity <= s.minQuantity });
const base = env.apiUrl;
const id = () => crypto.randomUUID();

export const handlers = [
  http.get(`${base}/public/menu`, () =>
    HttpResponse.json({
      restaurant: { name: "Restaurante Dona Mara", whatsappNumber: "5531900000000" },
      date: new Date().toISOString().slice(0, 10),
      isOpen: true,
      items: menu.filter((m) => m.availableToday).map(({ id, name, description, priceCents, photoUrl }) => ({ id, name, description, priceCents, photoUrl })),
    }),
  ),
  http.post(`${base}/public/orders`, async ({ request }) => {
    const b = (await request.json()) as T.CreateOrderPayload;
    if (b.type === "DELIVERY" && !b.address) {
      return HttpResponse.json({ statusCode: 400, message: "Endereço é obrigatório para entrega." }, { status: 400 });
    }
    const lines = b.items.map((i) => ({ item: menu.find((m) => m.id === i.menuItemId), i }));
    const total = lines.reduce((s, l) => s + (l.item?.priceCents ?? 0) * l.i.qty, 0);
    const number = orders.length + 1;
    orders.push({
      id: id(), number, customerName: b.customerName, customerPhone: b.customerPhone, type: b.type,
      address: b.address ?? null, notes: b.notes ?? null, status: "RECEIVED", paymentMethod: null,
      paymentStatus: "PENDING", totalCents: total, createdAt: today(),
      items: lines.map((l) => ({ name: l.item?.name ?? "?", qty: l.i.qty, unitPriceCents: l.item?.priceCents ?? 0, notes: l.i.notes })),
    });
    const text = encodeURIComponent(`Pedido #${number} - ${b.customerName}`);
    return HttpResponse.json({ orderId: id(), number, totalCents: total, whatsappUrl: `https://wa.me/5531900000000?text=${text}` }, { status: 201 });
  }),

  http.get(`${base}/admin/menu-items`, () => HttpResponse.json(menu)),
  http.post(`${base}/admin/menu-items`, async ({ request }) => {
    const b = (await request.json()) as Partial<T.AdminMenuItem>;
    const item: T.AdminMenuItem = { id: id(), name: b.name ?? "", description: b.description ?? "", priceCents: b.priceCents ?? 0, photoUrl: b.photoUrl ?? null, availableToday: b.availableToday ?? false, sortOrder: menu.length + 1 };
    menu.push(item);
    return HttpResponse.json(item, { status: 201 });
  }),
  http.patch(`${base}/admin/menu-items/:id`, async ({ request, params }) => {
    const b = (await request.json()) as Partial<T.AdminMenuItem>;
    menu = menu.map((m) => (m.id === params.id ? { ...m, ...b } : m));
    return HttpResponse.json(menu.find((m) => m.id === params.id));
  }),
  http.delete(`${base}/admin/menu-items/:id`, ({ params }) => {
    menu = menu.filter((m) => m.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${base}/admin/menu-items/:id/availability`, async ({ request, params }) => {
    const b = (await request.json()) as { availableToday: boolean };
    menu = menu.map((m) => (m.id === params.id ? { ...m, availableToday: b.availableToday } : m));
    return HttpResponse.json(menu.find((m) => m.id === params.id));
  }),
  http.post(`${base}/admin/uploads/photo`, () =>
    HttpResponse.json({ uploadUrl: "https://mock-upload.invalid/photo", photoUrl: photo("Nova foto", "#444") }),
  ),
  http.put("https://mock-upload.invalid/photo", () => new HttpResponse(null, { status: 200 })),

  http.get(`${base}/admin/orders`, () => HttpResponse.json(orders)),
  http.patch(`${base}/admin/orders/:id/status`, async ({ request, params }) => {
    const b = (await request.json()) as { status: T.OrderStatus };
    orders = orders.map((o) => (o.id === params.id ? { ...o, status: b.status } : o));
    return HttpResponse.json(orders.find((o) => o.id === params.id));
  }),
  http.patch(`${base}/admin/orders/:id/payment`, async ({ request, params }) => {
    const b = (await request.json()) as { paymentStatus: T.PaymentStatus; paymentMethod?: T.PaymentMethod };
    orders = orders.map((o) => (o.id === params.id ? { ...o, paymentStatus: b.paymentStatus, paymentMethod: b.paymentMethod ?? o.paymentMethod } : o));
    return HttpResponse.json(orders.find((o) => o.id === params.id));
  }),

  http.get(`${base}/admin/finance/transactions`, () => HttpResponse.json(transactions)),
  http.post(`${base}/admin/finance/transactions`, async ({ request }) => {
    const t = { ...((await request.json()) as Omit<T.Transaction, "id">), id: id() };
    transactions.push(t);
    return HttpResponse.json(t, { status: 201 });
  }),
  http.delete(`${base}/admin/finance/transactions/:id`, ({ params }) => {
    transactions = transactions.filter((t) => t.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${base}/admin/finance/summary`, () => {
    const inc = transactions.filter((t) => t.type === "INCOME").reduce((s, t) => s + t.amountCents, 0);
    const exp = transactions.filter((t) => t.type === "EXPENSE").reduce((s, t) => s + t.amountCents, 0);
    return HttpResponse.json({ incomeCents: inc, expenseCents: exp, balanceCents: inc - exp });
  }),

  http.get(`${base}/admin/stock/items`, () => HttpResponse.json(stock.map(withLow))),
  http.post(`${base}/admin/stock/items`, async ({ request }) => {
    const s = { ...((await request.json()) as Omit<T.StockItem, "id">), id: id() };
    stock.push(s);
    return HttpResponse.json(withLow(s), { status: 201 });
  }),
  http.patch(`${base}/admin/stock/items/:id`, async ({ request, params }) => {
    const b = (await request.json()) as Partial<T.StockItem>;
    stock = stock.map((s) => (s.id === params.id ? { ...s, ...b } : s));
    return HttpResponse.json(withLow(stock.find((s) => s.id === params.id)!));
  }),
  http.delete(`${base}/admin/stock/items/:id`, ({ params }) => {
    stock = stock.filter((s) => s.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.post(`${base}/admin/stock/items/:id/movements`, async ({ request, params }) => {
    const b = (await request.json()) as { type: "IN" | "OUT"; quantity: number };
    stock = stock.map((s) => (s.id === params.id ? { ...s, quantity: s.quantity + (b.type === "IN" ? b.quantity : -b.quantity) } : s));
    return HttpResponse.json(withLow(stock.find((s) => s.id === params.id)!), { status: 201 });
  }),

  http.get(`${base}/admin/employees`, () => HttpResponse.json(employees)),
  http.post(`${base}/admin/employees`, async ({ request }) => {
    const e = { ...((await request.json()) as Omit<T.Employee, "id">), id: id() };
    employees.push(e);
    return HttpResponse.json(e, { status: 201 });
  }),
  http.patch(`${base}/admin/employees/:id`, async ({ request, params }) => {
    const b = (await request.json()) as Partial<T.Employee>;
    employees = employees.map((e) => (e.id === params.id ? { ...e, ...b } : e));
    return HttpResponse.json(employees.find((e) => e.id === params.id));
  }),
  http.delete(`${base}/admin/employees/:id`, ({ params }) => {
    employees = employees.filter((e) => e.id !== params.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${base}/admin/employees/:id/payments`, ({ params }) => HttpResponse.json(payments[params.id as string] ?? [])),
  http.post(`${base}/admin/employees/:id/payments`, async ({ request, params }) => {
    const p = { ...((await request.json()) as Omit<T.EmployeePayment, "id">), id: id() };
    (payments[params.id as string] ??= []).push(p);
    return HttpResponse.json(p, { status: 201 });
  }),
];
