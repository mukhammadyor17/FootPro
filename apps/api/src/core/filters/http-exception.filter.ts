import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

interface PostgresDriverError {
  code?: string;
}

const CONFLICT_CODES = new Set([
  '23505', // unique_violation
  '23P01', // exclusion_violation
  '23503', // foreign_key_violation: на запись ещё ссылаются
  '23001', // restrict_violation
]);

@Catch(QueryFailedError)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: QueryFailedError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const driverError = exception.driverError as PostgresDriverError;

    if (driverError?.code && CONFLICT_CODES.has(driverError.code)) {
      response.status(HttpStatus.CONFLICT).json({
        statusCode: HttpStatus.CONFLICT,
        message: 'Conflicts with an existing record',
      });
      return;
    }

    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    });
  }
}
