export const env = {
  apiUrl: import.meta.env.VITE_API_URL ?? "http://localhost:3000/api",
  useMocks: import.meta.env.VITE_USE_MOCKS === "true",
  devAuthBypass: import.meta.env.VITE_DEV_AUTH_BYPASS === "true",
  cognitoPoolId: import.meta.env.VITE_COGNITO_USER_POOL_ID ?? "",
  cognitoClientId: import.meta.env.VITE_COGNITO_CLIENT_ID ?? "",
};
