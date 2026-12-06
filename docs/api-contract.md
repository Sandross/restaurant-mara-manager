# Contrato da API (v0 — rascunho inicial do main)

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
