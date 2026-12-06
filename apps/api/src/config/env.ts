export const env = () => ({
  port: Number(process.env.PORT ?? 3000),
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:5173').split(',').map((s) => s.trim()),
  publicBaseUrl: (process.env.PUBLIC_BASE_URL ?? `http://localhost:${process.env.PORT ?? 3000}`).replace(/\/$/, ''),
  restaurantName: process.env.RESTAURANT_NAME ?? 'Restaurante Dona Mara',
  restaurantWhatsapp: process.env.RESTAURANT_WHATSAPP ?? '5531999999999',
  menuForceClosed: process.env.MENU_FORCE_CLOSED === 'true',
  devAuthBypass: process.env.DEV_AUTH_BYPASS === 'true',
  cognito: {
    region: process.env.COGNITO_REGION,
    userPoolId: process.env.COGNITO_USER_POOL_ID,
    clientId: process.env.COGNITO_CLIENT_ID,
  },
  uploadDir: process.env.UPLOAD_DIR ?? 'uploads',
  s3: {
    bucket: process.env.S3_BUCKET,
    region: process.env.S3_REGION ?? process.env.AWS_REGION ?? 'us-east-1',
    publicBaseUrl: process.env.S3_PUBLIC_BASE_URL,
  },
});
