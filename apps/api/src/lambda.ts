import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { configure } from '@codegenie/serverless-express';
import type { Context, Handler } from 'aws-lambda';
import { AppModule } from './app.module';
import { configureApp } from './config/configure-app';

let cached: Handler | undefined;

async function bootstrap(): Promise<Handler> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger: ['error', 'warn'] });
  configureApp(app);
  await app.init();
  return configure({ app: app.getHttpAdapter().getInstance() });
}

/** Handler AWS Lambda (API Gateway HTTP/REST). Deploy fora de escopo. */
export const handler: Handler = async (event: unknown, context: Context, callback) => {
  cached ??= await bootstrap();
  return cached(event, context, callback);
};
