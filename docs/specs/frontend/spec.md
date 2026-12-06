# Frontend (apps/web) - Spec

Escopo: Large. Fases A (público), B (admin cardápio/pedidos/login), C (financeiro/estoque/funcionários).

## Decisões adotadas (sem consultar o usuário)
- FD-001: Tailwind v3 + React Router v6 + TanStack Query v5 + MSW v2 (mocks com `VITE_USE_MOCKS=true`).
- FD-002: Carrinho em Context + useReducer, persistido em localStorage; itens no carrinho são removidos se não existirem mais no cardápio.
- FD-003: Auth admin com `amazon-cognito-identity-js`; `VITE_DEV_AUTH_BYPASS=true` pula o login.
- FD-004: Dinheiro sempre em centavos; formatação pt-BR via Intl.
- FD-005: Tema escuro (preto/branco) com acento âmbar `#F5B544`; fonte cursiva (Pacifico, via Google Fonts) só em títulos de marca; corpo em sans do sistema ≥16px.
- FD-006: Painel de pedidos com polling de 12 s (refetchInterval).
- FD-007: Telefone validado como 10-11 dígitos (DDD + número), enviado só com dígitos.
- FD-008: Upload de foto: POST /admin/uploads/photo -> PUT binário no uploadUrl -> PATCH item com photoUrl.

## Requisitos (EARS)
- FE-PUB-01: Quando o cliente abre `/`, o sistema deve listar itens do dia com foto, nome, descrição e preço.
- FE-PUB-02: Se `isOpen=false` ou não há itens, o sistema deve exibir mensagem clara e desabilitar o pedido.
- FE-CART-01: Quando o cliente toca em adicionar, o sistema deve incluir o item com qty 1 ou incrementar a quantidade.
- FE-CART-02: O sistema deve permitir aumentar, diminuir e remover itens; qty 0 remove o item.
- FE-CART-03: O sistema deve exibir subtotal por item e total em reais calculados a partir de centavos.
- FE-CHK-01: Quando tipo=DELIVERY e o endereço está vazio, o sistema deve bloquear o envio e exibir erro associado ao campo.
- FE-CHK-02: O sistema deve exigir nome e telefone válido.
- FE-CHK-03: Quando o envio é válido, o sistema deve chamar POST /public/orders com o payload do contrato e redirecionar para `whatsappUrl`.
- FE-CHK-04: Se a API falhar, o sistema deve mostrar mensagem de erro e manter o carrinho.
- FE-ADM-01: Rotas /admin/* exigem sessão, salvo bypass de dev; sem sessão redireciona a /admin/login.
- FE-ADM-02: O painel de pedidos deve atualizar sozinho a cada 12 s e permitir avançar status e alternar pagamento com um toque.
- FE-ADM-03: O cardápio admin deve permitir ligar/desligar disponibilidade com um toque, editar nome/descrição/preço e enviar foto.
- FE-ADM-04: Financeiro (lançamentos, resumo), estoque (itens, entrada/saída, alerta baixo), funcionários (cadastro, pagamentos).
- FE-A11Y-01: Contraste AA, alvos >= 44px, foco visível, labels/aria, texto >= 16px, estado nunca só por cor.
