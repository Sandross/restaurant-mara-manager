# Tasks — 001 Ajustes da rodada 1 de usabilidade

- [x] 001-T1 Separar estado do pedido e pagamento em selos rotulados (`order-card.ts`)
- [x] 001-T2 Destacar o preço no cardápio (`menu.page.ts`)
- [x] 001-T3 Endereço de entrega obrigatório com exemplo (`cart-panel.ts`)
- [x] 001-T4 Tela de confirmação "Pedido registrado" antes do WhatsApp (`cart-panel.ts`)
- [x] 001-T5 Testes unitários dos selos e `scripts/verify.sh`
- [x] 001-T5a Revisão independente (REQUEST_CHANGES): cancelar timer e requisição ao fechar o painel, bloquear envio duplo, focar o título da confirmação, validar link do WhatsApp, testes do `CartPanel`, `verify.sh` com `--wait` e checagem de segredos no início
- [ ] 001-T6 Filtro de pedidos (pendentes de pagamento / a preparar) — sugestão da rodada 2
- [x] 001-T7 Cardápio por dia da semana no painel: dias em cada prato, botão "Montar o cardápio de hoje" (`POST /api/admin/menu-items/apply-weekday`)
- [x] 001-T8 `GET /api/health` para monitoramento (API + banco)
