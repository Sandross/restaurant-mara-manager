import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { DomainError } from '../domain/errors';

/** Normaliza erros para { statusCode, message, errors? } */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly log = new Logger('Errors');

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let body: { statusCode: number; message: string; errors?: string[] } = { statusCode, message: 'Internal server error' };

    if (exception instanceof DomainError) {
      statusCode = exception.kind === 'conflict' ? HttpStatus.CONFLICT : HttpStatus.BAD_REQUEST;
      body = { statusCode, message: exception.message };
    } else if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const r = exception.getResponse() as any;
      if (typeof r === 'string') body = { statusCode, message: r };
      else if (Array.isArray(r.message)) body = { statusCode, message: 'Validation failed', errors: r.message };
      else body = { statusCode, message: r.message ?? exception.message, ...(r.errors ? { errors: r.errors } : {}) };
    } else {
      this.log.error(exception instanceof Error ? exception.stack : String(exception));
    }
    res.status(statusCode).json(body);
  }
}
