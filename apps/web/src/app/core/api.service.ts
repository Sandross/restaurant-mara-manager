import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import * as T from './models';

const params = (p: Record<string, string | undefined>) => {
  let hp = new HttpParams();
  for (const [k, v] of Object.entries(p)) if (v) hp = hp.set(k, v);
  return hp;
};

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  private base = environment.apiUrl;

  getPublicMenu() {
    return this.http.get<T.PublicMenu>(`${this.base}/public/menu`);
  }
  createOrder(payload: T.CreateOrderPayload) {
    return this.http.post<T.CreateOrderResponse>(`${this.base}/public/orders`, payload);
  }

  listMenuItems() {
    return this.http.get<T.AdminMenuItem[]>(`${this.base}/admin/menu-items`);
  }
  createMenuItem(b: Partial<T.AdminMenuItem>) {
    return this.http.post<T.AdminMenuItem>(`${this.base}/admin/menu-items`, b);
  }
  updateMenuItem(id: string, b: Partial<T.AdminMenuItem>) {
    return this.http.patch<T.AdminMenuItem>(`${this.base}/admin/menu-items/${id}`, b);
  }
  applyWeekday(force = false) {
    return this.http.post<{ weekday: number; weekdayName: string; scheduled: number; items: T.AdminMenuItem[] }>(`${this.base}/admin/menu-items/apply-weekday`, force ? { force: true } : {});
  }
  getBusinessHours() {
    return this.http.get<T.BusinessHours>(`${this.base}/admin/business-hours`);
  }
  saveBusinessHours(days: T.DayHours[]) {
    return this.http.put<T.BusinessHours>(`${this.base}/admin/business-hours`, { days });
  }
  deleteMenuItem(id: string) {
    return this.http.delete<void>(`${this.base}/admin/menu-items/${id}`);
  }
  setAvailability(id: string, availableToday: boolean) {
    return this.http.post<T.AdminMenuItem>(`${this.base}/admin/menu-items/${id}/availability`, { availableToday });
  }
  requestPhotoUpload(contentType: string) {
    return this.http.post<{ uploadUrl: string; photoUrl: string }>(`${this.base}/admin/uploads/photo`, { contentType });
  }
  /** PUT do binário na URL pré-assinada (ou rota local em dev). */
  putPhoto(uploadUrl: string, file: File): Observable<unknown> {
    return this.http.put(uploadUrl, file, { headers: { 'Content-Type': file.type || 'image/jpeg' } });
  }

  listOrders(date: string, status?: string) {
    return this.http.get<T.AdminOrder[]>(`${this.base}/admin/orders`, { params: params({ date, status }) });
  }
  setOrderStatus(id: string, status: T.OrderStatus) {
    return this.http.patch<T.AdminOrder>(`${this.base}/admin/orders/${id}/status`, { status });
  }
  setOrderPayment(id: string, paymentStatus: T.PaymentStatus, paymentMethod?: T.PaymentMethod) {
    return this.http.patch<T.AdminOrder>(`${this.base}/admin/orders/${id}/payment`, { paymentStatus, paymentMethod });
  }

  listTransactions(from?: string, to?: string) {
    return this.http.get<T.Transaction[]>(`${this.base}/admin/finance/transactions`, { params: params({ from, to }) });
  }
  createTransaction(b: Omit<T.Transaction, 'id'>) {
    return this.http.post<T.Transaction>(`${this.base}/admin/finance/transactions`, b);
  }
  deleteTransaction(id: string) {
    return this.http.delete<void>(`${this.base}/admin/finance/transactions/${id}`);
  }
  financeSummary(from?: string, to?: string) {
    return this.http.get<T.FinanceSummary>(`${this.base}/admin/finance/summary`, { params: params({ from, to }) });
  }

  listStock() {
    return this.http.get<T.StockItem[]>(`${this.base}/admin/stock/items`);
  }
  createStock(b: Omit<T.StockItem, 'id' | 'low'>) {
    return this.http.post<T.StockItem>(`${this.base}/admin/stock/items`, b);
  }
  deleteStock(id: string) {
    return this.http.delete<void>(`${this.base}/admin/stock/items/${id}`);
  }
  stockMovement(id: string, b: { type: 'IN' | 'OUT'; quantity: number; note?: string }) {
    return this.http.post<T.StockItem>(`${this.base}/admin/stock/items/${id}/movements`, b);
  }

  listEmployees() {
    return this.http.get<T.Employee[]>(`${this.base}/admin/employees`);
  }
  createEmployee(b: Omit<T.Employee, 'id'>) {
    return this.http.post<T.Employee>(`${this.base}/admin/employees`, b);
  }
  deleteEmployee(id: string) {
    return this.http.delete<void>(`${this.base}/admin/employees/${id}`);
  }
  listPayments(id: string) {
    return this.http.get<T.EmployeePayment[]>(`${this.base}/admin/employees/${id}/payments`);
  }
  createPayment(id: string, b: Omit<T.EmployeePayment, 'id'>) {
    return this.http.post<T.EmployeePayment>(`${this.base}/admin/employees/${id}/payments`, b);
  }
}
