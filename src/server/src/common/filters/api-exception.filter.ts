import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Response } from 'express';

type ErrorWithDetails = Error & {
  statusCode?: number;
  status?: number;
  errorCode?: string;
  details?: unknown;
  isOperational?: boolean;
};

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    if (!(exception instanceof HttpException)) {
      console.error('[API_EXCEPTION]', exception);
    }
    const error = exception instanceof Error ? exception as ErrorWithDetails : null;
    const httpStatus = exception instanceof HttpException
      ? exception.getStatus()
      : error?.statusCode ?? error?.status ?? 500;
    const responseBody = exception instanceof HttpException
      ? exception.getResponse()
      : null;

    const responseMessage = typeof responseBody === 'object'
      && responseBody !== null
      && 'message' in responseBody
      ? responseBody.message
      : undefined;
    const message = typeof responseMessage === 'string'
      ? responseMessage
      : Array.isArray(responseMessage)
        ? responseMessage.map(String).join('; ')
        : exception instanceof HttpException
          ? exception.message
          : error && (error.isOperational || httpStatus < 500)
            ? error.message
            : 'Đã xảy ra lỗi máy chủ.';
    const details = error?.details
      ?? (typeof responseBody === 'object' && responseBody !== null && 'details' in responseBody
        ? responseBody.details
        : undefined);

    response.status(httpStatus).json({
      status: 'error',
      message,
      ...(error?.errorCode && { errorCode: error.errorCode }),
      ...(details !== undefined ? { details } : {}),
    });
  }
}
