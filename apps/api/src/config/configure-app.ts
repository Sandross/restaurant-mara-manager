import { BadRequestException, INestApplication, ValidationError, ValidationPipe } from '@nestjs/common';
import { NestExpressApplication } from '@nestjs/platform-express';
import { resolve } from 'path';
import { AllExceptionsFilter } from '../common/http-exception.filter';
import { env } from './env';

function flatten(errs: ValidationError[], path = ''): string[] {
  return errs.flatMap((e) => {
    const p = path ? `${path}.${e.property}` : e.property;
    return [...Object.values(e.constraints ?? {}).map((m) => (path ? `${p}: ${m}` : m)), ...flatten(e.children ?? [], p)];
  });
}

export function configureApp(app: INestApplication): void {
  const e = env();
  const x = app as NestExpressApplication;
  x.set('trust proxy', true);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: e.corsOrigin, methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'], allowedHeaders: ['Content-Type', 'Authorization'] });
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true, forbidNonWhitelisted: true, transform: true,
    exceptionFactory: (errs) => new BadRequestException({ message: flatten(errs) }),
  }));
  app.useGlobalFilters(new AllExceptionsFilter());
  // upload local (dev): corpo binario da imagem
  x.useBodyParser('raw', { type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' });
  if (!e.s3.bucket) x.useStaticAssets(resolve(process.cwd(), e.uploadDir), { prefix: '/uploads' });
}
