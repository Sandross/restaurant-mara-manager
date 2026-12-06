# Infraestrutura (AWS) do mara-manager

Conta 244065553681 (compartilhada), região us-east-1, tudo com prefixo `mara-manager-*` e tag `project=mara-manager`.

| Recurso | Para quê |
|---|---|
| Lambda `mara-manager-api` + HTTP API | API NestJS inteira numa função só (cold start aceito) |
| Cognito User Pool `mara-manager-admins` + client sem secret | login da equipe (sem auto-cadastro) |
| S3 `mara-manager-photos-<conta>` | fotos dos pratos (upload por URL pré-assinada; leitura pública só em `menu/*`) |
| Amplify app `mara-manager` | front Angular (deploy manual por zip) |
| S3 `mara-manager-artifacts-<conta>` | zip da Lambda (criado por `deploy.sh`) |
| Banco | Neon PostgreSQL (fora da AWS); URL só em `.env.local` / variável da Lambda |

- Plano sem aplicar: `infra/deploy.sh --plan`
- Aplicar: `infra/deploy.sh`
- Remover: `aws cloudformation delete-stack --stack-name mara-manager` (esvazie os buckets antes).
