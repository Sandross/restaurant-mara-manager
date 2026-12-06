# Contrato da API (v1 — implementado pelo backend)

Dono: agente de backend. Mudanças: o backend avisa o main, que repassa ao frontend. Frontend: pode propor ajustes via main.

Convenções: JSON; IDs UUID; datas ISO-8601 (UTC); **dinheiro em centavos (inteiro)**; erros `{ "statusCode", "message", "errors"? }`.
Base: `/api`. Rotas `/api/admin/*` exigem `Authorization: Bearer <JWT Cognito>` (em dev: `DEV_AUTH_BYPASS=true`). Rotas `/api/public/*` são abertas (com rate limit).

## Público

### GET /api/public/menu
```json
{ "restaurant": { "name": "Restaurante Dona Mara", "whatsappNumber": "55319XXXXXXXX" },
  "date": "2026-12-06",
  "isOpen": true,
  "items": [ { "id": "uuid", "name": "Marmita G", "description": "Arroz, feijão, frango", "priceCents": 2200, "photoUrl": "https://..." } ] }
```
Só itens com `availableToday = true`.

### POST /api/public/orders
Body:
```json
{ "customerName": "João", "customerPhone": "31999999999", "type": "DELIVERY",
  "address": "Rua X, 10, Riviera", "notes": "sem cebola",
  "items": [ { "menuItemId": "uuid", "qty": 2, "notes": null } ] }
```
`type`: `DELIVERY` (address obrigatório) | `PICKUP`. O servidor recalcula o total (nunca confia no cliente).
Resposta 201: `{ "orderId": "uuid", "number": 42, "totalCents": 4400, "whatsappUrl": "https://wa.me/55319...?text=..." }`
O front redireciona o cliente para `whatsappUrl` (mensagem pronta: número do pedido, itens, total, endereço/retirada).

## Admin — cardápio
- `GET /api/admin/menu-items` → lista todos os itens `{ id, name, description, priceCents, photoUrl, availableToday, sortOrder }`
- `POST /api/admin/menu-items` · `PATCH /api/admin/menu-items/:id` · `DELETE /api/admin/menu-items/:id`
- `POST /api/admin/menu-items/:id/availability` `{ "availableToday": true }` (atalho para ligar/desligar no dia)
- `POST /api/admin/uploads/photo` `{ "contentType": "image/jpeg" }` → `{ "uploadUrl", "photoUrl" }` (URL pré-assinada S3; em dev pode gravar em disco local e devolver URL local)

- Item ganhou `weekdays: number[]` (0 = domingo … 6 = sábado; `POST`/`PATCH` aceitam lista sem repetição, `null` → 400).
- `POST /api/admin/menu-items/apply-weekday` `{ "weekday"?: 0..6, "force"?: boolean }` → liga (`availableToday=true`) os pratos programados para o dia (default: hoje, fuso America/Sao_Paulo) e desliga os demais. Devolve `{ weekday, weekdayName, scheduled, items }`. Se nenhum prato está programado → 409, a menos que `force: true` (fecha o cardápio).

## Admin — horário de funcionamento
- `GET /api/admin/business-hours` → `{ configured, days: [{ weekday 0..6, open, opens "HH:MM"|null, closes "HH:MM"|null }] }`. Sem grade salva: `configured: false`, `days: []` e o site não é limitado por horário.
- `PUT /api/admin/business-hours` `{ days: [7 itens, um por dia] }` substitui a grade. Dia aberto exige `opens`/`closes` (HH:MM) com `closes > opens`; dia fechado ignora os horários. Inválido → 400.
- Com grade salva, `GET /api/public/menu` traz `hours: { configured, today, days }` e `isOpen` fica `false` fora do horário (America/Sao_Paulo); `POST /api/public/orders` fora do horário → 409.

## Saúde (monitoramento)
- `GET /api/health` (aberto, com rate limit) → 200 `{ status: "ok", db: "up", time }`; 503 `{ status: "down", db: "down" }` se o banco falhar ou demorar mais de 3 s.

## Admin — pedidos
- `GET /api/admin/orders?date=YYYY-MM-DD&status=` → `[ { id, number, customerName, customerPhone, type, address, notes, status, paymentMethod, paymentStatus, totalCents, createdAt, items: [{ name, qty, unitPriceCents, notes }] } ]`
- `PATCH /api/admin/orders/:id/status` `{ "status": "PREPARING" }` — `RECEIVED | PREPARING | OUT_FOR_DELIVERY | DELIVERED | CANCELED`
- `PATCH /api/admin/orders/:id/payment` `{ "paymentStatus": "PAID", "paymentMethod": "PIX" }` — `PENDING | PAID`; método `CASH | PIX | CARD | OTHER`
- Marcar `PAID` pode gerar automaticamente uma entrada (INCOME) no financeiro (decisão do back; documentar).

## Admin — financeiro
- `GET /api/admin/finance/transactions?from=&to=` · `POST` `{ type: "INCOME"|"EXPENSE", description, amountCents, category?, occurredAt }` · `DELETE /:id`
- `GET /api/admin/finance/summary?from=&to=` → `{ incomeCents, expenseCents, balanceCents }`

## Admin — estoque
- `GET/POST /api/admin/stock/items` `{ name, unit, quantity, minQuantity }` · `PATCH /:id` · `DELETE /:id`
- `POST /api/admin/stock/items/:id/movements` `{ type: "IN"|"OUT", quantity, note? }` (atualiza a quantidade; flag `low` na listagem quando `quantity <= minQuantity`)

## Admin — funcionários
- `GET/POST /api/admin/employees` `{ name, role, monthlySalaryCents }` · `PATCH /:id` · `DELETE /:id`
- `GET/POST /api/admin/employees/:id/payments` `{ amountCents, paidAt, reference?, note? }`

---

## Detalhes da v1 (implementação)

**Erros**: sempre `{ statusCode, message, errors? }`. Validação → 400 `message: "Validation failed"`, `errors: string[]` (ex. `"items.0.qty: qty must not be less than 1"`). Regra de negócio inválida → 400; transição de status inválida → 409; não encontrado → 404; sem token → 401; rate limit → 429. Campos desconhecidos no body → 400.

**Público**
- Menu: `date` no fuso America/Sao_Paulo; `isOpen = false` se não houver item disponível (ou `MENU_FORCE_CLOSED=true`). `photoUrl` pode ser `null`.
- `POST /public/orders`: `customerPhone` aceita dígitos/`+ ( ) -`/espaço (8-20); `qty` inteiro 1..100; até 50 itens; `address` ignorado em PICKUP. Rate limit: 60 req/min/IP em `/public/*` e 10 pedidos/min/IP.
- `whatsappUrl` = `https://wa.me/<RESTAURANT_WHATSAPP>?text=<mensagem codificada>`; mensagem: `*Pedido #N*`, cliente, `2x Item - R$ 44,00`, `*Total*`, `Entrega: <endereço>` ou `Retirada no local`, `Obs:`.

**Admin — cardápio**
- Item: `{ id, name, description, priceCents, photoUrl, availableToday, sortOrder, createdAt }`. `POST` exige `name`, `priceCents` (int >= 0); opcionais `description`, `photoUrl` (URL), `availableToday` (default false), `sortOrder`. `PATCH` aceita qualquer subconjunto. `DELETE` → 204 (pedidos antigos mantêm nome/preço).
- `POST /admin/menu-items/:id/availability` → 200 com o item atualizado.
- `POST /admin/uploads/photo` `{ contentType: image/jpeg|image/png|image/webp }` → `{ uploadUrl, photoUrl }`. O front faz `PUT uploadUrl` com o binário e `Content-Type` igual (máx 5 MB) e depois grava `photoUrl` no item. Em dev (sem `S3_BUCKET`) o `uploadUrl` é `http://localhost:3000/api/admin/uploads/local/<uuid>.<ext>` (**exige o header Authorization como as demais rotas admin**; em bypass não precisa) e a foto é servida em `/uploads/<arquivo>`. Com `S3_BUCKET` o `uploadUrl` é pré-assinado do S3 (PUT direto, sem Authorization).

**Admin — pedidos**
- `GET /admin/orders?date=YYYY-MM-DD&status=` — `date` default = hoje (America/Sao_Paulo); mais recentes primeiro.
- Transições permitidas: `RECEIVED→PREPARING→OUT_FOR_DELIVERY→DELIVERED`; `PREPARING→DELIVERED` direto só para `PICKUP`; `CANCELED` a partir de qualquer estado não final; `DELIVERED`/`CANCELED` são finais. Inválida → 409.
- `PATCH status` e `PATCH payment` devolvem o pedido completo (com `items`). `paymentMethod` é opcional (se omitido, mantém o anterior).
- **Pagamento → financeiro**: `paymentStatus=PAID` cria exatamente 1 transação INCOME (`category: "Vendas"`, valor = total do pedido, `description: "Pedido #N (R$ ...)"`), idempotente; voltar a `PENDING` remove essa transação. Cancelar um pedido não mexe no financeiro (reverta o pagamento antes, se for o caso).

**Admin — financeiro**
- `from`/`to`: `YYYY-MM-DD` (dia local, inclusivo) ou ISO-8601; ambos opcionais. Transação: `{ id, type, description, amountCents (>0), category, occurredAt, orderId|null, createdAt }`. `DELETE` → 204.

**Admin — estoque**
- Item: `{ id, name, unit, quantity, minQuantity, low, createdAt }` (quantidades decimais, até 3 casas). `POST .../movements` `{ type, quantity (>0), note? }` → item atualizado; `OUT` acima do saldo → 400. Extra: `GET /admin/stock/items/:id/movements`.

**Admin — funcionários**
- Funcionário: `{ id, name, role, monthlySalaryCents, active, createdAt }`. Pagamento: `{ id, employeeId, amountCents (>0), paidAt "YYYY-MM-DD", reference, note }` (`paidAt` aceita ISO, grava só a data). Pagamento de funcionário NÃO gera saída automática no financeiro (apenas registro).
