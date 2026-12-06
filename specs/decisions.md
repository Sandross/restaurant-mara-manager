# Registro de decisões

## 2026-12-06 — Spec 001: ajustes da rodada 1 de usabilidade
**Tasks concluídas:** 001-T1 a 001-T5 (ver `specs/001-usability-round-1/tasks.md`).

**Decisões técnicas**
- Estado do pedido e pagamento viraram dois selos independentes e rotulados no `OrderCard` ("Pedido: …" / "Pagamento: …"). Pendente usa texto, símbolo (⏳) e borda tracejada, então a informação não depende só de cor.
- `methodLabel` (computed) traduz `PaymentMethod` por um `Record` tipado, para o enum da API não vazar para a interface.
- Confirmação do pedido: tela "Pedido #N registrado" com link "Abrir o WhatsApp" e redirecionamento automático após 3 s, para dar segurança antes de sair do site.
- Preço em etiqueta de alto contraste (texto preto sobre âmbar).
- Quality gate versionado em `scripts/verify.sh`, com os mesmos checks do CI.
- Testes de integração da API usam Postgres real (`mara_test`) em vez de mocks, para cobrir SQL, enums e transações.

- Revisão independente (REQUEST_CHANGES) apontou redirecionamento não cancelável, requisição sem unsubscribe e foco perdido na confirmação. Corrigido com `Subscription` + `clearTimeout` no `ngOnDestroy`, guarda contra envio duplo, foco no título da confirmação e `isWhatsappUrl` (só `wa.me` e `api.whatsapp.com`).

**Alternativas descartadas**
- Manter um selo único com "Em preparo · Pago": mistura duas máquinas de estado e foi o que gerou a dúvida na rodada 1.
- Redirecionar ao WhatsApp imediatamente: sem feedback de que o pedido foi gravado.
- Mocks de banco nos testes de integração: não pegariam erros de migração ou de enum.
- Pagamento de funcionários gerando saída automática no financeiro: fora do escopo do MVP (só registro).

## 2026-12-06 — Infraestrutura (decidido, ainda não implementado)
- Front no AWS Amplify Hosting; API como uma única Lambda (NestJS via `serverless-express`) atrás de API Gateway HTTP API; PostgreSQL no Neon; Cognito para a equipe; S3 para fotos dos pratos.
- Uma só Lambda monolítica: uso de uma pessoa por vez, cold start aceito.
