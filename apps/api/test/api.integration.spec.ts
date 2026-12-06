import 'reflect-metadata';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import request from 'supertest';
import { Pool } from 'pg';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/config/configure-app';
import { weekdayBR } from '../src/domain/time';

let app: INestApplication;
let pool: Pool;
const http = () => request(app.getHttpServer());

async function createItem(over: Record<string, unknown> = {}) {
  const r = await http().post('/api/admin/menu-items').send({ name: 'Marmita Grande', priceCents: 2200, availableToday: true, ...over });
  expect(r.status).toBe(201);
  return r.body as { id: string };
}

const orderBody = (menuItemId: string, over: Record<string, unknown> = {}) => ({
  customerName: 'Maria Silva', customerPhone: '31988887777', type: 'DELIVERY',
  address: 'Rua das Flores, 45, Riviera', items: [{ menuItemId, qty: 2 }], ...over,
});

beforeAll(async () => {
  pool = new Pool({ connectionString: process.env.DATABASE_URL });
  app = await NestFactory.create(AppModule, { logger: false });
  configureApp(app);
  await app.init();
});

afterAll(async () => {
  await app.close();
  await pool.end();
});

beforeEach(async () => {
  await pool.query('truncate transactions, order_items, orders, stock_movements, stock_items, employee_payments, employees, menu_items, business_hours cascade');
  await pool.query('alter sequence order_number_seq restart with 1');
});

describe('cardápio público', () => {
  it('retorna fechado quando não há item disponível hoje', async () => {
    await createItem({ availableToday: false });
    const r = await http().get('/api/public/menu');
    expect(r.status).toBe(200);
    expect(r.body.isOpen).toBe(false);
    expect(r.body.items).toHaveLength(0);
  });

  it('lista só itens disponíveis e informa o WhatsApp do restaurante', async () => {
    await createItem({ name: 'Marmita Média', priceCents: 1800 });
    await createItem({ name: 'Item oculto', availableToday: false });
    const r = await http().get('/api/public/menu');
    expect(r.body.isOpen).toBe(true);
    expect(r.body.items.map((i: { name: string }) => i.name)).toEqual(['Marmita Média']);
    expect(r.body.restaurant.whatsappNumber).toBe('5531999999999');
  });
});

describe('criação de pedido público', () => {
  it('recalcula o total no servidor e devolve a URL do WhatsApp', async () => {
    const item = await createItem();
    const r = await http().post('/api/public/orders').send(orderBody(item.id));
    expect(r.status).toBe(201);
    expect(r.body.number).toBe(1);
    expect(r.body.totalCents).toBe(4400);
    expect(r.body.whatsappUrl).toMatch(/^https:\/\/wa\.me\/5531999999999\?text=/);
    expect(decodeURIComponent(r.body.whatsappUrl)).toContain('Pedido #1');
  });

  it('ignora preço enviado pelo cliente (campo desconhecido é rejeitado)', async () => {
    const item = await createItem();
    const r = await http().post('/api/public/orders').send({ ...orderBody(item.id), totalCents: 1 });
    expect(r.status).toBe(400);
  });

  it('rejeita entrega sem endereço, quantidade zero e telefone inválido', async () => {
    const item = await createItem();
    expect((await http().post('/api/public/orders').send(orderBody(item.id, { address: undefined }))).status).toBe(400);
    expect((await http().post('/api/public/orders').send(orderBody(item.id, { items: [{ menuItemId: item.id, qty: 0 }] }))).status).toBe(400);
    const r = await http().post('/api/public/orders').send(orderBody(item.id, { customerPhone: 'abc' }));
    expect(r.status).toBe(400);
    expect(r.body.message).toBe('Validation failed');
    expect(Array.isArray(r.body.errors)).toBe(true);
  });

  it('aceita retirada sem endereço', async () => {
    const item = await createItem();
    const r = await http().post('/api/public/orders').send(orderBody(item.id, { type: 'PICKUP', address: undefined }));
    expect(r.status).toBe(201);
  });

  it('trata texto com HTML como dado e não executa nada', async () => {
    const item = await createItem();
    const r = await http().post('/api/public/orders').send(orderBody(item.id, { customerName: '<script>alert(1)</script>' }));
    expect(r.status).toBe(201);
    const list = await http().get('/api/admin/orders');
    expect(list.body[0].customerName).toBe('<script>alert(1)</script>');
  });

  it('rejeita item inexistente', async () => {
    const r = await http().post('/api/public/orders').send(orderBody('00000000-0000-4000-8000-000000000000'));
    expect(r.status).toBeGreaterThanOrEqual(400);
    expect(r.status).toBeLessThan(500);
  });
});

describe('pedidos no painel (status e pagamento)', () => {
  async function newOrder(type: 'DELIVERY' | 'PICKUP' = 'DELIVERY') {
    const item = await createItem();
    const r = await http().post('/api/public/orders').send(orderBody(item.id, type === 'PICKUP' ? { type, address: undefined } : {}));
    return r.body.orderId as string;
  }

  it('lista pedidos do dia com itens', async () => {
    await newOrder();
    const r = await http().get('/api/admin/orders');
    expect(r.status).toBe(200);
    expect(r.body).toHaveLength(1);
    expect(r.body[0]).toMatchObject({ number: 1, status: 'RECEIVED', paymentStatus: 'PENDING', totalCents: 4400 });
    expect(r.body[0].items[0]).toMatchObject({ name: 'Marmita Grande', qty: 2, unitPriceCents: 2200 });
  });

  it('percorre o fluxo RECEIVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED', async () => {
    const id = await newOrder();
    for (const status of ['PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
      const r = await http().patch(`/api/admin/orders/${id}/status`).send({ status });
      expect(r.status).toBe(200);
      expect(r.body.status).toBe(status);
    }
  });

  it('responde 409 em transição inválida e em pedido já finalizado', async () => {
    const id = await newOrder();
    expect((await http().patch(`/api/admin/orders/${id}/status`).send({ status: 'DELIVERED' })).status).toBe(409);
    await http().patch(`/api/admin/orders/${id}/status`).send({ status: 'CANCELED' });
    expect((await http().patch(`/api/admin/orders/${id}/status`).send({ status: 'PREPARING' })).status).toBe(409);
  });

  it('permite retirada ir de PREPARING direto a DELIVERED', async () => {
    const id = await newOrder('PICKUP');
    await http().patch(`/api/admin/orders/${id}/status`).send({ status: 'PREPARING' });
    const r = await http().patch(`/api/admin/orders/${id}/status`).send({ status: 'DELIVERED' });
    expect(r.status).toBe(200);
  });

  it('retorna 404 para pedido inexistente e 400 para id inválido', async () => {
    expect((await http().patch('/api/admin/orders/00000000-0000-4000-8000-000000000000/status').send({ status: 'PREPARING' })).status).toBe(404);
    expect((await http().patch('/api/admin/orders/abc/status').send({ status: 'PREPARING' })).status).toBe(400);
  });

  it('marcar como pago cria uma única entrada no financeiro e desfazer remove', async () => {
    const id = await newOrder();
    await http().patch(`/api/admin/orders/${id}/payment`).send({ paymentStatus: 'PAID', paymentMethod: 'PIX' });
    await http().patch(`/api/admin/orders/${id}/payment`).send({ paymentStatus: 'PAID', paymentMethod: 'PIX' });
    let s = await http().get('/api/admin/finance/summary');
    expect(s.body).toEqual({ incomeCents: 4400, expenseCents: 0, balanceCents: 4400 });
    const tx = await http().get('/api/admin/finance/transactions');
    expect(tx.body).toHaveLength(1);
    expect(tx.body[0].category).toBe('Vendas');
    await http().patch(`/api/admin/orders/${id}/payment`).send({ paymentStatus: 'PENDING' });
    s = await http().get('/api/admin/finance/summary');
    expect(s.body.incomeCents).toBe(0);
  });
});

describe('cardápio no painel', () => {
  it('cria, edita, liga/desliga disponibilidade e remove um item', async () => {
    const item = await createItem({ availableToday: false });
    const patched = await http().patch(`/api/admin/menu-items/${item.id}`).send({ priceCents: 2500 });
    expect(patched.body.priceCents).toBe(2500);
    const on = await http().post(`/api/admin/menu-items/${item.id}/availability`).send({ availableToday: true });
    expect(on.body.availableToday).toBe(true);
    expect((await http().get('/api/admin/menu-items')).body).toHaveLength(1);
    expect((await http().delete(`/api/admin/menu-items/${item.id}`)).status).toBe(204);
    expect((await http().get('/api/admin/menu-items')).body).toHaveLength(0);
  });

  it('rejeita preço negativo ou decimal', async () => {
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: -1 })).status).toBe(400);
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: 22.5 })).status).toBe(400);
  });

  it('mantém nome e preço no pedido antigo depois de apagar o item', async () => {
    const item = await createItem();
    await http().post('/api/public/orders').send(orderBody(item.id));
    await http().delete(`/api/admin/menu-items/${item.id}`);
    const list = await http().get('/api/admin/orders');
    expect(list.body[0].items[0]).toMatchObject({ name: 'Marmita Grande', unitPriceCents: 2200 });
  });
});

describe('financeiro', () => {
  it('registra entrada e saída e calcula o saldo', async () => {
    const day = '2026-12-06';
    await http().post('/api/admin/finance/transactions').send({ type: 'INCOME', description: 'Venda balcão', amountCents: 10000, occurredAt: `${day}T15:00:00Z` });
    const out = await http().post('/api/admin/finance/transactions').send({ type: 'EXPENSE', description: 'Gás', amountCents: 3500, occurredAt: `${day}T16:00:00Z` });
    expect(out.status).toBe(201);
    const s = await http().get(`/api/admin/finance/summary?from=${day}&to=${day}`);
    expect(s.body).toEqual({ incomeCents: 10000, expenseCents: 3500, balanceCents: 6500 });
    expect((await http().delete(`/api/admin/finance/transactions/${out.body.id}`)).status).toBe(204);
  });

  it('rejeita valor zero', async () => {
    const r = await http().post('/api/admin/finance/transactions').send({ type: 'EXPENSE', description: 'X', amountCents: 0, occurredAt: '2026-12-06T10:00:00Z' });
    expect(r.status).toBe(400);
  });
});

describe('estoque', () => {
  it('atualiza saldo por movimentação, sinaliza estoque baixo e impede saída acima do saldo', async () => {
    const created = await http().post('/api/admin/stock/items').send({ name: 'Arroz', unit: 'kg', quantity: 10, minQuantity: 5 });
    expect(created.status).toBe(201);
    const id = created.body.id;
    const out = await http().post(`/api/admin/stock/items/${id}/movements`).send({ type: 'OUT', quantity: 6 });
    expect(out.body).toMatchObject({ quantity: 4, low: true });
    const tooMuch = await http().post(`/api/admin/stock/items/${id}/movements`).send({ type: 'OUT', quantity: 100 });
    expect(tooMuch.status).toBe(400);
    const back = await http().post(`/api/admin/stock/items/${id}/movements`).send({ type: 'IN', quantity: 10 });
    expect(back.body).toMatchObject({ quantity: 14, low: false });
  });
});

describe('funcionários', () => {
  it('cadastra funcionário e registra pagamento sem gerar saída no financeiro', async () => {
    const e = await http().post('/api/admin/employees').send({ name: 'Ana', role: 'Cozinheira', monthlySalaryCents: 200000 });
    expect(e.status).toBe(201);
    const p = await http().post(`/api/admin/employees/${e.body.id}/payments`).send({ amountCents: 200000, paidAt: '2026-12-05', reference: '12/2026' });
    expect(p.status).toBe(201);
    expect((await http().get(`/api/admin/employees/${e.body.id}/payments`)).body).toHaveLength(1);
    expect((await http().get('/api/admin/finance/transactions')).body).toHaveLength(0);
  });
});

describe('autenticação do painel (Cognito, falha fechada)', () => {
  const OLD = { ...process.env };
  afterEach(() => { process.env = { ...OLD }; });

  it('retorna 401 sem token e com token inválido quando o bypass está desligado', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    process.env.COGNITO_REGION = 'us-east-1';
    process.env.COGNITO_USER_POOL_ID = 'us-east-1_TESTE';
    expect((await http().get('/api/admin/orders')).status).toBe(401);
    expect((await http().get('/api/admin/orders').set('Authorization', 'Bearer abc.def.ghi')).status).toBe(401);
  });

  it('retorna 401 (não libera) quando a autenticação não está configurada', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    delete process.env.COGNITO_REGION;
    delete process.env.COGNITO_USER_POOL_ID;
    expect((await http().get('/api/admin/menu-items')).status).toBe(401);
  });

  it('a rota de montar cardápio exige login', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    expect((await http().post('/api/admin/menu-items/apply-weekday').send({})).status).toBe(401);
  });

  it('mantém as rotas públicas abertas sem token', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    expect((await http().get('/api/public/menu')).status).toBe(200);
  });
});

describe('saúde da API (monitoramento)', () => {
  it('responde 200 sem token mesmo com a autenticação do painel ligada', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    try {
      expect((await http().get('/api/health')).status).toBe(200);
    } finally {
      process.env.DEV_AUTH_BYPASS = 'true';
    }
  });

  it('GET /api/health responde ok com o banco acessível e sem exigir login', async () => {
    const r = await http().get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body).toMatchObject({ status: 'ok', db: 'up' });
  });
});

describe('cardápio por dia da semana', () => {
  it('monta o cardápio do dia ligando só os pratos programados para o dia escolhido', async () => {
    const seg = await createItem({ name: 'Feijoada', availableToday: false, weekdays: [1, 3] });
    const qua = await createItem({ name: 'Frango assado', availableToday: true, weekdays: [3] });
    const r = await http().post('/api/admin/menu-items/apply-weekday').send({ weekday: 1 });
    expect(r.status).toBe(200);
    const byId = Object.fromEntries(r.body.items.map((i: { id: string; availableToday: boolean }) => [i.id, i.availableToday]));
    expect(byId[seg.id]).toBe(true);
    expect(byId[qua.id]).toBe(false);
    const menu = await http().get('/api/public/menu');
    expect(menu.body.items.map((i: { name: string }) => i.name)).toEqual(['Feijoada']);
  });

  it('sem dia informado usa o dia da semana de hoje (fuso de São Paulo) e liga só os programados', async () => {
    const hoje = await createItem({ name: 'Do dia', availableToday: false, weekdays: [weekdayBR()] });
    const outro = await createItem({ name: 'De outro dia', availableToday: true, weekdays: [(weekdayBR() + 1) % 7] });
    const r = await http().post('/api/admin/menu-items/apply-weekday').send({});
    expect(r.status).toBe(200);
    expect(r.body.weekday).toBe(weekdayBR());
    const byId = Object.fromEntries(r.body.items.map((i: { id: string; availableToday: boolean }) => [i.id, i.availableToday]));
    expect(byId[hoje.id]).toBe(true);
    expect(byId[outro.id]).toBe(false);
  });

  it('recusa (409) montar o cardápio quando nenhum prato está programado e não altera nada', async () => {
    const item = await createItem({ availableToday: true, weekdays: [] });
    const r = await http().post('/api/admin/menu-items/apply-weekday').send({ weekday: 2 });
    expect(r.status).toBe(409);
    expect(r.body.message).toContain('terça-feira');
    expect((await http().get('/api/public/menu')).body.items.map((i: { id: string }) => i.id)).toEqual([item.id]);
  });

  it('com force desliga todos os pratos e o cardápio público fica fechado', async () => {
    await createItem({ availableToday: true, weekdays: [] });
    const r = await http().post('/api/admin/menu-items/apply-weekday').send({ weekday: 2, force: true });
    expect(r.status).toBe(200);
    const menu = await http().get('/api/public/menu');
    expect(menu.body.isOpen).toBe(false);
    expect(menu.body.items).toHaveLength(0);
  });

  it('rejeita dia da semana inválido e valores fora de 0 a 6', async () => {
    expect((await http().post('/api/admin/menu-items/apply-weekday').send({ weekday: 7 })).status).toBe(400);
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: 100, weekdays: [8] })).status).toBe(400);
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: 100, weekdays: [1, 1] })).status).toBe(400);
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: 100, weekdays: null })).status).toBe(400);
    expect((await http().post('/api/admin/menu-items').send({ name: 'X', priceCents: 100, weekdays: '1' })).status).toBe(400);
    const item = await createItem();
    expect((await http().patch(`/api/admin/menu-items/${item.id}`).send({ weekdays: null })).status).toBe(400);
    for (const weekday of [1.5, -1, 'abc']) {
      expect((await http().post('/api/admin/menu-items/apply-weekday').send({ weekday })).status).toBe(400);
    }
  });

  it('permite editar nome, descrição e dias de um prato existente', async () => {
    const item = await createItem();
    const r = await http().patch(`/api/admin/menu-items/${item.id}`).send({ name: 'Marmita do Chef', description: 'Arroz, feijão e carne', weekdays: [0, 6] });
    expect(r.body).toMatchObject({ name: 'Marmita do Chef', description: 'Arroz, feijão e carne', weekdays: [0, 6] });
  });
});

describe('horário de funcionamento', () => {
  const week = (over: Record<number, Record<string, unknown>> = {}) => ({
    days: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({ weekday, open: true, opens: '00:00', closes: '23:59', ...over[weekday] })),
  });

  it('sem grade configurada não limita o atendimento', async () => {
    const r = await http().get('/api/admin/business-hours');
    expect(r.status).toBe(200);
    expect(r.body).toEqual({ configured: false, days: [] });
    await createItem();
    expect((await http().get('/api/public/menu')).body.isOpen).toBe(true);
  });

  it('salva e devolve a grade; dias fechados perdem os horários', async () => {
    const r = await http().put('/api/admin/business-hours').send(week({ 0: { open: false, opens: '10:00', closes: '14:00' } }));
    expect(r.status).toBe(200);
    expect(r.body.configured).toBe(true);
    expect(r.body.days).toHaveLength(7);
    expect(r.body.days[0]).toEqual({ weekday: 0, open: false, opens: null, closes: null });
    const again = await http().put('/api/admin/business-hours').send(week());
    expect(again.body.days.every((d: { open: boolean }) => d.open)).toBe(true);
  });

  it('com o dia de hoje fechado o cardápio fecha e o pedido é recusado (409)', async () => {
    const item = await createItem();
    await http().put('/api/admin/business-hours').send(week({ [weekdayBR()]: { open: false } }));
    const menu = await http().get('/api/public/menu');
    expect(menu.body.isOpen).toBe(false);
    expect(menu.body.hours.today.open).toBe(false);
    const order = await http().post('/api/public/orders').send(orderBody(item.id));
    expect(order.status).toBe(409);
    expect(order.body.message).toContain('fora do horário');
  });

  it('dentro do horário o pedido é aceito e o menu expõe o horário de hoje', async () => {
    const item = await createItem();
    await http().put('/api/admin/business-hours').send(week());
    const menu = await http().get('/api/public/menu');
    expect(menu.body.isOpen).toBe(true);
    expect(menu.body.hours.today).toMatchObject({ open: true, opens: '00:00', closes: '23:59' });
    expect((await http().post('/api/public/orders').send(orderBody(item.id))).status).toBe(201);
  });

  it('valida a grade (7 dias, formato HH:MM, fechar depois de abrir)', async () => {
    const put = (b: unknown) => http().put('/api/admin/business-hours').send(b as object);
    expect((await put({ days: week().days.slice(0, 6) })).status).toBe(400);
    expect((await put(week({ 1: { opens: '25:00' } }))).status).toBe(400);
    expect((await put(week({ 1: { opens: '14:00', closes: '10:00' } }))).status).toBe(400);
    expect((await put(week({ 1: { opens: null } }))).status).toBe(400);
    expect((await put({ days: week().days.map((d) => ({ ...d, weekday: 1 })) })).status).toBe(400);
    expect((await put({})).status).toBe(400);
  });

  it('exige login para ver e alterar a grade', async () => {
    process.env.DEV_AUTH_BYPASS = 'false';
    try {
      expect((await http().get('/api/admin/business-hours')).status).toBe(401);
      expect((await http().put('/api/admin/business-hours').send(week())).status).toBe(401);
    } finally {
      process.env.DEV_AUTH_BYPASS = 'true';
    }
  });
});
