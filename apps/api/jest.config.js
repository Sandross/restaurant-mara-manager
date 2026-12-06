module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  // jose v6 é ESM puro: o ts-jest também o transpila para CommonJS nos testes
  transform: { '^.+\\.(t|j)s$': ['ts-jest', { diagnostics: { ignoreCodes: [151001] }, tsconfig: { allowJs: true, esModuleInterop: true, module: 'commonjs', target: 'es2022', experimentalDecorators: true, emitDecoratorMetadata: true } }] },
  transformIgnorePatterns: ['/node_modules/(?!\\.pnpm/jose@|jose/)'],
  testEnvironment: 'node',
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  globalSetup: '<rootDir>/test/global-setup.js',
  setupFiles: ['<rootDir>/test/setup-env.js'],
  maxWorkers: 1,
  collectCoverageFrom: ['src/**/*.ts', '!src/main.ts', '!src/lambda.ts', '!src/db/migrate.ts', '!src/db/seed.ts'],
};
