import { TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiService } from '../core/api.service';
import { CartPanel, isWhatsappUrl } from './cart-panel';
import { CartStore } from './cart.store';

const WA = 'https://wa.me/5531999999999?text=Pedido';
const reply = { orderId: 'o1', number: 7, totalCents: 2200, whatsappUrl: WA };

function setup(createOrder: () => unknown) {
  localStorage.clear();
  TestBed.configureTestingModule({ providers: [{ provide: ApiService, useValue: { createOrder } }] });
  TestBed.inject(CartStore).dispatch({ type: 'add', item: { id: 'a', name: 'Marmita G', priceCents: 2200 } });
  const fixture = TestBed.createComponent(CartPanel);
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const redirect = vi.spyOn(fixture.componentInstance as unknown as { redirect(u: string): void }, 'redirect').mockImplementation(() => {});
  const fill = () => {
    const set = (id: string, v: string) => {
      const i = el.querySelector<HTMLInputElement | HTMLTextAreaElement>('#' + id)!;
      i.value = v;
      i.dispatchEvent(new Event('input'));
    };
    set('f-name', 'Maria Silva');
    set('f-phone', '31 98888-7777');
    set('f-address', 'Rua das Flores, 45, Riviera');
  };
  const submit = () => {
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    fixture.detectChanges();
  };
  return { fixture, el, redirect, fill, submit };
}

describe('CartPanel — confirmação e redirecionamento', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('mostra o número do pedido e redireciona ao WhatsApp uma única vez após 3 s', () => {
    const { el, redirect, fill, submit, fixture } = setup(() => of(reply));
    fill();
    submit();
    expect(el.querySelector('#confirm-title')!.textContent).toContain('Pedido #7 registrado');
    expect(el.querySelector('a')!.getAttribute('href')).toBe(WA);
    expect(redirect).not.toHaveBeenCalled();
    vi.advanceTimersByTime(3000);
    expect(redirect).toHaveBeenCalledTimes(1);
    expect(redirect).toHaveBeenCalledWith(WA);
    fixture.destroy();
  });

  it('fechar o painel antes dos 3 s cancela o redirecionamento', () => {
    const { redirect, fill, submit, fixture } = setup(() => of(reply));
    fill();
    submit();
    fixture.destroy();
    vi.advanceTimersByTime(5000);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('fechar o painel com a requisição em andamento não redireciona depois', () => {
    const pending$ = new Subject<typeof reply>();
    const { redirect, fill, submit, fixture } = setup(() => pending$);
    fill();
    submit();
    fixture.destroy();
    pending$.next(reply);
    vi.advanceTimersByTime(5000);
    expect(redirect).not.toHaveBeenCalled();
  });

  it('segundo envio enquanto aguarda a resposta é ignorado', () => {
    const create = vi.fn(() => new Subject());
    const { fill, submit, fixture } = setup(create);
    fill();
    submit();
    submit();
    expect(create).toHaveBeenCalledTimes(1);
    fixture.destroy();
  });

  it('erro da API mantém o formulário utilizável e mostra a mensagem', () => {
    const { el, redirect, fill, submit, fixture } = setup(() => throwError(() => new Error('falhou')));
    fill();
    submit();
    expect(el.querySelector('form')).not.toBeNull();
    expect(el.querySelector('[role=alert]')).not.toBeNull();
    expect(el.querySelector<HTMLButtonElement>('button[type=submit]')!.disabled).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(redirect).not.toHaveBeenCalled();
    fixture.destroy();
  });

  it('não redireciona automaticamente para link fora do WhatsApp', () => {
    const { el, redirect, fill, submit, fixture } = setup(() => of({ ...reply, whatsappUrl: 'https://exemplo.com/x' }));
    fill();
    submit();
    expect(el.querySelector('a')).toBeNull();
    vi.advanceTimersByTime(5000);
    expect(redirect).not.toHaveBeenCalled();
    fixture.destroy();
  });
});

describe('isWhatsappUrl', () => {
  it('aceita wa.me e api.whatsapp.com e recusa o resto', () => {
    expect(isWhatsappUrl(WA)).toBe(true);
    expect(isWhatsappUrl('https://api.whatsapp.com/send?phone=1')).toBe(true);
    expect(isWhatsappUrl('http://wa.me/1')).toBe(false);
    expect(isWhatsappUrl('https://wa.me.evil.com/1')).toBe(false);
    expect(isWhatsappUrl('javascript:alert(1)')).toBe(false);
  });
});
