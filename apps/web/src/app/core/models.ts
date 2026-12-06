export type OrderType = "DELIVERY" | "PICKUP";
export type OrderStatus = "RECEIVED" | "PREPARING" | "OUT_FOR_DELIVERY" | "DELIVERED" | "CANCELED";
export type PaymentStatus = "PENDING" | "PAID";
export type PaymentMethod = "CASH" | "PIX" | "CARD" | "OTHER";

export interface PublicMenuItem {
  id: string;
  name: string;
  description: string;
  priceCents: number;
  photoUrl: string | null;
}
export interface DayHours {
  weekday: number; // 0 = domingo ... 6 = sábado
  open: boolean;
  opens: string | null; // 'HH:MM'
  closes: string | null;
}
export interface BusinessHours {
  configured: boolean;
  days: DayHours[];
}
export interface PublicMenu {
  restaurant: { name: string; whatsappNumber: string };
  date: string;
  isOpen: boolean;
  hours?: BusinessHours & { today: DayHours | null };
  items: PublicMenuItem[];
}
export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  type: OrderType;
  address?: string;
  notes?: string;
  items: { menuItemId: string; qty: number; notes: string | null }[];
}
export interface CreateOrderResponse {
  orderId: string;
  number: number;
  totalCents: number;
  whatsappUrl: string;
}
export interface AdminMenuItem extends PublicMenuItem {
  availableToday: boolean;
  sortOrder: number;
  /** Dias da semana (0 = domingo ... 6 = sábado) em que o prato entra ao montar o cardápio do dia. */
  weekdays: number[];
}
export interface AdminOrder {
  id: string;
  number: number;
  customerName: string;
  customerPhone: string;
  type: OrderType;
  address: string | null;
  notes: string | null;
  status: OrderStatus;
  paymentMethod: PaymentMethod | null;
  paymentStatus: PaymentStatus;
  totalCents: number;
  createdAt: string;
  items: { name: string; qty: number; unitPriceCents: number; notes: string | null }[];
}
export interface Transaction {
  id: string;
  type: "INCOME" | "EXPENSE";
  description: string;
  amountCents: number;
  category?: string | null;
  occurredAt: string;
}
export interface FinanceSummary {
  incomeCents: number;
  expenseCents: number;
  balanceCents: number;
}
export interface StockItem {
  id: string;
  name: string;
  unit: string;
  quantity: number;
  minQuantity: number;
  low?: boolean;
}
export interface Employee {
  id: string;
  name: string;
  role: string;
  monthlySalaryCents: number;
}
export interface EmployeePayment {
  id: string;
  amountCents: number;
  paidAt: string;
  reference?: string | null;
  note?: string | null;
}
