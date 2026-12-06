# Frontend (Angular) - Design
Estrutura `apps/web/src/app`:
- `core/`: `models.ts` (tipos do contrato), `money.ts`, `api.service.ts` (HttpClient tipado), `http.interceptors.ts` (`authInterceptor` Bearer só em `/admin`; `errorInterceptor` -> `ApiError{statusCode,message,errors}` com mensagem pt-BR), `auth.service.ts` (signals `ready`/`authed`, Cognito sob demanda, bypass), `auth.guard.ts` (`CanActivateFn`), `query.ts` (`Query<T>`: data/loading/error em signals).
- `shared/`: `Brand`, `Loading`, `ErrorBox` (role="alert"), `Field` + diretiva `ErrAria` (aria-invalid/aria-describedby), `NotFound`.
- `cart/`: `cart.ts` (reducer puro + seletores), `cart.store.ts` (signals + localStorage), `checkout.ts` (`validateCheckout`, `buildOrderPayload` puros), `menu.page.ts` (rota `/`), `cart-panel.ts` (diálogo modal, Reactive Forms).
- `admin/`: `admin-layout.ts` (nav + `router-outlet`), `login.page.ts`, `orders.page.ts` (polling), `order-card.ts`, `order-status.ts` (`nextStatus()` puro), `admin-menu.page.ts` (editor + upload), `finance.page.ts`, `stock.page.ts`, `employees.page.ts`.
- Rotas (`app.routes.ts`, todas lazy): `/`, `/admin/login`, `/admin` (guard) com filhas `''`, `cardapio`, `financeiro`, `estoque`, `funcionarios`, e `**`.
- `environments/`: `environment.ts` (dev) e `environment.prod.ts`.
- Estilo: Tailwind v4 (`src/styles.css`, `@theme` com ink/panel/line/accent/danger/ok; classes `.btn/.field/.card` em `@layer components`).
- Layout público: header com logo, cardápio em 1 coluna mobile, barra fixa inferior com total e "Ver pedido".
