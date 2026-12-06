# mara-manager — Contexto do projeto (cliente: Restaurante Dona Mara)

Projeto acadêmico (Projeto de Software, Experiência Prática 1) feito para um parceiro real:
**Restaurante Dona Mara** (marmitex), Rua Jacinto Franco Amaral, 100, Riviera, Betim/MG.
Contato: Kelly Kinter (administradora). Equipe: 3 pessoas (administradora, cozinheira, caixa). Até 100 marmitas/dia, pico 10h–14h.

## Dor principal (entrevista de 03/12/2026)
O restaurante não tem lista de transmissão no WhatsApp: manda o cardápio do dia pessoa por pessoa
(enviar em massa pode ser tratado como spam). Gasta 5–6 h/dia respondendo e anotando pedidos, sem registro
de pedidos, finanças, estoque ou pagamentos (tudo de cabeça). Quer: um site com o cardápio do dia que ela edite
com fotos; o cliente monta um carrinho e finaliza sendo redirecionado ao WhatsApp com o pedido e o endereço.

## Escopo do MVP
1. Painel admin (login): editar o cardápio do dia (itens, preço, foto, disponibilidade).
2. Página pública do cardápio (link único) + carrinho + finalizar → abre WhatsApp (wa.me) com a mensagem do pedido pronta.
3. Gestão de pedidos no painel, com status: RECEIVED → PREPARING → OUT_FOR_DELIVERY → DELIVERED (ou CANCELED), e pagamento PAID/PENDING.
4. Controle financeiro (entradas/saídas/saldo).
5. Controle de estoque (insumos, quantidades, movimentações).
6. Pagamento de funcionários (somente REGISTRO de valores e datas, sem encargos trabalhistas).

Fora do escopo: pagamento online (Pix/cartão), API oficial do WhatsApp Business, nota fiscal, app nativo, multi-restaurante.

## Usuários e contexto de uso
- Kelly e equipe: celular, em pé, correria, pouca familiaridade com sistemas → botões grandes, poucos passos.
- Clientes: abrem o link vindo do WhatsApp no celular; NÃO criam conta.

## Stack (decidida)
- Monorepo pnpm: `apps/web` (**Angular** + TypeScript — padrão principal autorizado pela disciplina; migrado de React), `apps/api` (NestJS + TypeScript, tecnologia de apoio).
- Infra alvo: AWS (S3+CloudFront, API Gateway + Lambda, Cognito só para a equipe) + PostgreSQL no Neon. Deploy NÃO é escopo agora: tudo precisa rodar localmente.
- Dev local: Postgres via `docker-compose` ou `DATABASE_URL` do Neon; auth do admin com `DEV_AUTH_BYPASS=true` em dev, validação de JWT do Cognito (JWKS) em produção.
- ORM sugerido: Drizzle (ou Prisma, decisão do agente de back, avisar o main).
- Contrato HTTP: `docs/api-contract.md` (fonte da verdade, dono: agente de back).

## Identidade visual
Logo em `apps/web/public/logo-dona-mara.png`: círculo preto/branco, "Dona Mara" em tipografia cursiva, chapéu de chef.
Tema escuro/preto e branco como base, com um acento quente discreto. Mobile-first.

## Regras de trabalho dos agentes
- Dois agentes: **backend** (dono de `apps/api`) e **frontend** (dono de `apps/web`). Nunca edite a pasta do outro.
- Arquivos compartilhados na raiz e `docs/`: mudanças só via o agente "main" (a sessão principal).
- Fluxo obrigatório: usar a skill **tlc-spec-driven** (Specify → Design → Tasks → Execute), guardando specs em `docs/specs/<agente>/`.
- Falar APENAS com o `main` (SendMessage para "main"). Não pergunte nada ao usuário diretamente: o main faz a mediação.
  Dúvidas, mudanças de contrato ou algo que você precisa do outro agente: mande uma mensagem curta e objetiva ao main
  (indique `[BACK→FRONT]` ou `[FRONT→BACK]`), e siga em frente com o que não depende da resposta.
- Não faça `git commit` (o main commita). Não instale nada globalmente.
- Entregue em fases e avise o main ao fim de cada uma: **A** cardápio público + carrinho + criar pedido;
  **B** admin do cardápio (com upload de foto) + pedidos/status/pagamento; **C** financeiro, estoque, funcionários.
