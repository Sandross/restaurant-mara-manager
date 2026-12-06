# mara-manager API Specification

## Problem Statement

O restaurante Dona Mara perde 5-6 h/dia anotando pedidos de WhatsApp de cabeca. A API entrega o cardapio publico, registra pedidos (recalculando o total no servidor) e devolve um link wa.me pronto; o painel admin gerencia cardapio, pedidos, financeiro, estoque e pagamentos de funcionarios. Contrato HTTP: `docs/api-contract.md`.

## Goals

- [ ] Fase A: cardapio publico + criacao de pedido com whatsappUrl.
- [ ] Fase B: admin do cardapio (CRUD, disponibilidade, upload de foto) e pedidos (listagem, status, pagamento).
- [ ] Fase C: financeiro, estoque, funcionarios.

## Out of Scope

| Feature | Reason |
| ------- | ------ |
| Pagamento online, WhatsApp Business API | Fora do MVP |
| Deploy AWS | So o handler lambda.ts e preparado |
| Encargos trabalhistas | Apenas registro de pagamentos |
| Multi-restaurante | Fora do MVP |

---

## Assumptions & Open Questions

| Assumption / decision | Chosen default | Rationale | Confirmed? |
| --------------------- | -------------- | --------- | ---------- |
| ORM | Drizzle ORM + pg + drizzle-kit | Leve para Lambda, sem engine binario | y (decisao do back) |
| Numero WhatsApp / nome do restaurante | env `RESTAURANT_WHATSAPP`, `RESTAURANT_NAME` | Sem tabela de settings no MVP | n |
| isOpen | Sempre true se houver ao menos 1 item disponivel; env `MENU_FORCE_CLOSED=true` fecha | Sem horario definido pelo cliente | n |
| Numero do pedido | Sequence Postgres global crescente | Simples e unico | n |
| Fuso do "dia" | America/Sao_Paulo (UTC-3 fixo) para `date` do cardapio e filtro de pedidos | Cliente em Betim/MG | n |
| Disponibilidade "hoje" | Flag `availableToday` persistente, ligada/desligada pela admin | Contrato v0 | y |
| Pagamento PAID gera INCOME | Cria transacao INCOME vinculada ao pedido (1 por pedido); voltar a PENDING remove-a | Evita duplicidade | n |
| Transicoes de status | RECEIVED->PREPARING->OUT_FOR_DELIVERY->DELIVERED; CANCELED a partir de qualquer nao final; PICKUP pode ir PREPARING->DELIVERED direto; estados finais DELIVERED/CANCELED sem saida | Fluxo do restaurante | n |
| Upload dev | `POST /admin/uploads/photo` devolve `uploadUrl` (PUT para a propria API em /api/admin/uploads/local/:key) e `photoUrl` (/uploads/...) ; interface StorageProvider com impl Local e S3 (pre-assinada, ativada por `S3_BUCKET`) | Contrato pede S3 | n |
| Auth | `DEV_AUTH_BYPASS=true` libera; senao JWT Cognito via JWKS (`COGNITO_REGION`, `COGNITO_USER_POOL_ID`, opcional `COGNITO_CLIENT_ID`) | Contexto | y |
| Exclusao de item de cardapio | Hard delete se nunca pedido; pedidos guardam nome/preco como snapshot, FK nula (set null) | Preserva historico | n |
| Estoque OUT acima do saldo | Rejeita com 400 (saldo nao fica negativo) | Evita erro de contagem | n |

**Open questions:** none - all resolved or logged above.

---

## User Stories

### P1: Cardapio publico e pedido ⭐ MVP

**User Story**: As a cliente, I want ver o cardapio e finalizar no WhatsApp so that o restaurante receba meu pedido pronto.

**Acceptance Criteria**:

1. WHEN GET /api/public/menu is called THEN the system SHALL return only items with availableToday=true ordered by sortOrder, with restaurant, date and isOpen.
2. WHEN a valid order is posted THEN the system SHALL respond 201 with orderId, number, totalCents equal to the sum of qty*current priceCents, and a whatsappUrl.
3. IF type is DELIVERY and address is empty THEN the system SHALL respond 400.
4. IF any item is unavailable or does not exist THEN the system SHALL respond 400 naming the item.
5. IF any qty is not an integer greater than 0, or items is empty THEN the system SHALL respond 400.
6. The system SHALL ignore any price sent by the client and compute totals from stored prices.
7. WHEN the whatsappUrl is built THEN the system SHALL address wa.me/<number> with a url-encoded text containing order number, each item with qty, total in R$, and address (DELIVERY) or "Retirada no local" (PICKUP).
8. WHILE a client exceeds the rate limit on /api/public/* the system SHALL respond 429.

**Independent Test**: curl menu, post order, open whatsappUrl.

---

### P1: Admin cardapio e pedidos

**User Story**: As a administradora, I want editar o cardapio e acompanhar pedidos so that eu pare de anotar de cabeca.

**Acceptance Criteria**:

1. WHEN admin creates/updates/deletes a menu item THEN the system SHALL persist it and return the item with priceCents integer.
2. WHEN POST availability is called THEN the system SHALL set availableToday.
3. WHEN POST uploads/photo is called with contentType image/jpeg|png|webp THEN the system SHALL return uploadUrl and photoUrl.
4. IF contentType is not an allowed image type THEN the system SHALL respond 400.
5. WHEN GET admin orders is called with date and status THEN the system SHALL return matching orders (by America/Sao_Paulo day) with items, newest first.
6. WHEN PATCH status is called with a valid transition THEN the system SHALL update the order.
7. IF the status transition is not allowed THEN the system SHALL respond 409.
8. WHEN PATCH payment sets PAID THEN the system SHALL create exactly one INCOME transaction for the order total.
9. WHEN payment returns to PENDING THEN the system SHALL remove the order's INCOME transaction.
10. WHILE DEV_AUTH_BYPASS is not true, IF no valid Cognito JWT is sent to /api/admin/* THEN the system SHALL respond 401.
11. WHERE DEV_AUTH_BYPASS=true the system SHALL allow all /api/admin/* requests.

**Independent Test**: seed, patch status through the full flow.

---

### P2: Financeiro, estoque, funcionarios

**User Story**: As a administradora, I want controlar caixa, insumos e pagamentos so that eu saiba o saldo e o que falta.

**Acceptance Criteria**:

1. WHEN GET finance summary is called THEN the system SHALL return incomeCents, expenseCents and balanceCents = income - expense for the period.
2. WHEN a stock movement IN is posted THEN the system SHALL add quantity to the item; OUT SHALL subtract it.
3. IF an OUT movement exceeds the current quantity THEN the system SHALL respond 400 and keep the quantity.
4. WHILE quantity <= minQuantity the system SHALL return low=true for the stock item.
5. WHEN an employee payment is posted THEN the system SHALL store amountCents, paidAt, reference and note.
6. IF amountCents or quantity is not positive THEN the system SHALL respond 400.

**Independent Test**: post transactions and read summary; post movements and read low flag.

---

## Edge Cases

- IF a body has unknown properties THEN the system SHALL respond 400 (whitelist, forbidNonWhitelisted).
- IF an id is not a UUID THEN the system SHALL respond 400.
- IF a resource id does not exist THEN the system SHALL respond 404.

---

## Requirement Traceability

| Requirement ID | Story | Phase | Status |
| -------------- | ----- | ----- | ------ |
| API-01 | P1: Cardapio publico e pedido | Execute | Pending |
| API-02 | P1: Admin cardapio e pedidos | Execute | Pending |
| API-03 | P2: Financeiro, estoque, funcionarios | Execute | Pending |
