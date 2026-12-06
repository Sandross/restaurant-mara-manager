import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { OrderCard } from './order-card';
import { nextStatus } from './order-status';
import type { AdminOrder } from '../core/models';

const order: AdminOrder = {
  id: 'o1', number: 7, customerName: 'Ana', customerPhone: '31999990000', type: 'DELIVERY',
  address: 'Rua A, 1', notes: null, status: 'RECEIVED', paymentMethod: null, paymentStatus: 'PENDING',
  totalCents: 2200, createdAt: new Date().toISOString(), items: [{ name: 'Marmita G', qty: 1, unitPriceCents: 2200, notes: null }],
};

function render(o: AdminOrder) {
  const fixture = TestBed.createComponent(OrderCard);
  fixture.componentRef.setInput('order', o);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const btn = (re: RegExp) => [...el.querySelectorAll('button')].find((b) => re.test(b.textContent ?? ''));
  return { fixture, el, btn };
}

describe('fluxo de status', () => {
  it('segue RECEIVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED', () => {
    expect(nextStatus('RECEIVED')).toBe('PREPARING');
    expect(nextStatus('PREPARING')).toBe('OUT_FOR_DELIVERY');
    expect(nextStatus('OUT_FOR_DELIVERY')).toBe('DELIVERED');
    expect(nextStatus('DELIVERED')).toBeNull();
    expect(nextStatus('CANCELED')).toBeNull();
  });
  it('retirada pula a saída para entrega', () => {
    expect(nextStatus('PREPARING', 'PICKUP')).toBe('DELIVERED');
  });
});

describe('OrderCard', () => {
  it('o botão principal avança para o próximo status', () => {
    const { fixture, btn } = render(order);
    const spy = vi.fn();
    fixture.componentInstance.status.subscribe(spy);
    btn(/aceitar e começar preparo/i)!.click();
    expect(spy).toHaveBeenCalledWith({ id: 'o1', status: 'PREPARING' });
  });
  it('pedido de retirada em preparo avança direto para entregue', () => {
    const { fixture, btn } = render({ ...order, type: 'PICKUP', status: 'PREPARING' });
    const spy = vi.fn();
    fixture.componentInstance.status.subscribe(spy);
    btn(/marcar como entregue/i)!.click();
    expect(spy).toHaveBeenCalledWith({ id: 'o1', status: 'DELIVERED' });
  });
  it('alterna pagamento PENDING → PAID e PAID → PENDING', () => {
    const a = render(order);
    const spy = vi.fn();
    a.fixture.componentInstance.payment.subscribe(spy);
    a.btn(/marcar como pago/i)!.click();
    expect(spy).toHaveBeenCalledWith({ id: 'o1', paymentStatus: 'PAID' });
    const b = render({ ...order, paymentStatus: 'PAID' });
    b.fixture.componentInstance.payment.subscribe(spy);
    b.btn(/pago \(desfazer\)/i)!.click();
    expect(spy).toHaveBeenLastCalledWith({ id: 'o1', paymentStatus: 'PENDING' });
  });
  it('cancelar pede confirmação', () => {
    const { fixture, btn } = render(order);
    const spy = vi.fn();
    fixture.componentInstance.status.subscribe(spy);
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    btn(/^cancelar$/i)!.click();
    expect(spy).not.toHaveBeenCalled();
    btn(/^cancelar$/i)!.click();
    expect(spy).toHaveBeenCalledWith({ id: 'o1', status: 'CANCELED' });
    confirm.mockRestore();
  });
  it('pedido entregue não mostra ação de avanço nem cancelar', () => {
    const { el, btn } = render({ ...order, status: 'DELIVERED' });
    expect(btn(/cancelar/i)).toBeUndefined();
    expect(el.querySelector('[data-testid=status]')!.textContent).toContain('Entregue');
  });
  it('mostra estado do pedido e pagamento em selos separados e rotulados', () => {
    const { el } = render({ ...order, status: 'PREPARING', paymentStatus: 'PAID', paymentMethod: 'CASH' });
    expect(el.querySelector('[data-testid=status]')!.textContent).toContain('Pedido: Em preparo');
    expect(el.querySelector('[data-testid=payment]')!.textContent).toContain('Pagamento: pago');
    expect(el.querySelector('[data-testid=payment]')!.textContent).toContain('Dinheiro');
  });
  it('pagamento pendente é dito por texto e símbolo', () => {
    const { el } = render(order);
    expect(el.querySelector('[data-testid=payment]')!.textContent).toContain('⏳ Pagamento: pendente');
  });
  it('sem método de pagamento não mostra parênteses vazios', () => {
    const { el } = render({ ...order, paymentStatus: 'PAID', paymentMethod: null });
    expect(el.querySelector('[data-testid=payment]')!.textContent!.trim()).toBe('✓ Pagamento: pago');
  });
});
