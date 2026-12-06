# Frontend - Design
Estrutura apps/web/src: `lib/` (money, api client, auth, env), `mocks/` (MSW handlers+db), `features/{cart,public,admin}`, `components/` (ui), `pages/`.
- `lib/api.ts`: fetch tipado, injeta Bearer (token Cognito), erro `ApiError{statusCode,message,errors}`.
- `lib/types.ts`: tipos do contrato.
- Cart: reducer puro `cartReducer` + selectors (`cartTotalCents`) testáveis.
- Checkout: `validateCheckout()` e `buildOrderPayload()` puros testáveis.
- Admin: `OrderCard` com botão "próximo status" grande; `nextStatus()` puro.
- Layout público: header com logo, cardápio em grid 1 coluna mobile, barra fixa inferior com total e "Ver carrinho".
