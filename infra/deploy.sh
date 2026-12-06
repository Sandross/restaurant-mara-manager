#!/usr/bin/env bash
# Deploy completo: API (Lambda), Cognito, S3, Amplify (front). Uso: infra/deploy.sh [--plan]
# Requer: perfil AWS 'default' na conta 244065553681 e .env.local com DATABASE_URL (Neon, pooled).
set -euo pipefail
cd "$(dirname "$0")/.."
export AWS_REGION=us-east-1 AWS_DEFAULT_REGION=us-east-1
ACCOUNT=$(aws sts get-caller-identity --query Account --output text)
[ "$ACCOUNT" = "244065553681" ] || { echo "Conta errada: $ACCOUNT"; exit 1; }
STACK=mara-manager
ART=mara-manager-artifacts-$ACCOUNT
set -a; . ./.env.local; set +a
: "${DATABASE_URL:?DATABASE_URL ausente no .env.local}"

./infra/build-lambda.sh
aws s3api head-bucket --bucket "$ART" 2>/dev/null || aws s3 mb "s3://$ART" >/dev/null
KEY="api-$(shasum -a 256 infra/dist/api.zip | cut -c1-16).zip"
aws s3 cp infra/dist/api.zip "s3://$ART/$KEY" >/dev/null

FLAGS=()
[ "${1:-}" = "--plan" ] && FLAGS+=(--no-execute-changeset)
aws cloudformation deploy --stack-name $STACK --template-file infra/template.yaml \
  --capabilities CAPABILITY_NAMED_IAM --tags project=mara-manager ${FLAGS[@]+"${FLAGS[@]}"} \
  --parameter-overrides "DatabaseUrl=$DATABASE_URL" "CodeBucket=$ART" "CodeKey=$KEY" \
  "RestaurantWhatsapp=${RESTAURANT_WHATSAPP:-5531999999999}"
[ "${1:-}" = "--plan" ] && exit 0

out() { aws cloudformation describe-stacks --stack-name $STACK --query "Stacks[0].Outputs[?OutputKey=='$1'].OutputValue" --output text; }
API=$(out ApiUrl); APP=$(out WebAppId)
# Front: environment.prod.ts com os valores reais e deploy manual no Amplify
cat > apps/web/src/environments/environment.prod.ts <<TS
export const environment = {
  production: true,
  apiUrl: '$API',
  devAuthBypass: false,
  cognito: { userPoolId: '$(out UserPoolId)', clientId: '$(out UserPoolClientId)' },
};
TS
pnpm --filter web build
(cd apps/web/dist/web/browser && rm -f ../web.zip && zip -qr ../web.zip .)
R=$(aws amplify create-deployment --app-id "$APP" --branch-name main --output json)
curl -sf -T apps/web/dist/web/web.zip "$(echo "$R" | python3 -c 'import sys,json;print(json.load(sys.stdin)["zipUploadUrl"])')"
aws amplify start-deployment --app-id "$APP" --branch-name main --job-id "$(echo "$R" | python3 -c 'import sys,json;print(json.load(sys.stdin)["jobId"])')" >/dev/null
echo "API: $API"; echo "WEB: $(out WebUrl)"
