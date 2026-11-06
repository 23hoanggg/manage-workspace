import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import { status } from '@grpc/grpc-js';
import type { Response } from 'express';

@Catch()
export class GrpcExceptionFilter implements ExceptionFilter {
  catch(exception: any, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();

    if (exception instanceof HttpException) {
      return response
        .status(exception.getStatus())
        .json(exception.getResponse());
    }

    //  gRPC error
    if (exception.code === status.NOT_FOUND) {
      return response
        .status(404)
        .json({ statusCode: 404, message: exception.details });
    }
    if (exception.code === status.UNAVAILABLE) {
      return response
        .status(503)
        .json({ statusCode: 503, message: 'Service đang tắt' });
    }

    console.error(exception);
    return response
      .status(500)
      .json({ statusCode: 500, message: 'Internal server error' });
  }
}
