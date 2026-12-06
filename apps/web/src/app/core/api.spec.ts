import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { environment } from '../../environments/environment';
import { buildOrderPayload } from '../cart/checkout';
import { ApiError } from './api-error';
import { ApiService } from './api.service';
import { authInterceptor, errorInterceptor } from './http.interceptors';

function setup() {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])), provideHttpClientTesting()],
  });
  return { api: TestBed.inject(ApiService), http: TestBed.inject(HttpTestingController) };
}

describe('ApiService + interceptors', () => {
  it('envia o payload do pedido ao endpoint público, sem Authorization', () => {
    const { api, http } = setup();
    const payload = buildOrderPayload(
      { name: 'João', phone: '(31) 99999-9999', type: 'PICKUP', address: '', notes: '' },
      [{ menuItemId: 'u1', name: 'G', priceCents: 2200, qty: 2 }],
    );
    api.createOrder(payload).subscribe();
    const req = http.expectOne(`${environment.apiUrl}/public/orders`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ customerName: 'João', customerPhone: '31999999999', type: 'PICKUP', items: [{ menuItemId: 'u1', qty: 2, notes: null }] });
    expect(req.request.headers.has('Authorization')).toBe(false);
  });

  it('anexa o token nas rotas admin', async () => {
    const { api, http } = setup();
    api.listOrders('2026-12-06').subscribe();
    await Promise.resolve();
    await Promise.resolve();
    const req = http.expectOne((r) => r.url === `${environment.apiUrl}/admin/orders`);
    expect(req.request.params.get('date')).toBe('2026-12-06');
    expect(req.request.headers.get('Authorization')).toBe('Bearer dev-token');
  });

  it('traduz erros da API em ApiError com a mensagem do backend', () => {
    const { api, http } = setup();
    let err: unknown;
    api.getPublicMenu().subscribe({ error: (e) => (err = e) });
    http.expectOne(`${environment.apiUrl}/public/menu`).flush({ statusCode: 400, message: 'Validation failed' }, { status: 400, statusText: 'Bad Request' });
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).message).toBe('Validation failed');
  });
});
