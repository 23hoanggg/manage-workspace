import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';

export function notFound(message: string) {
  return new RpcException({ code: status.NOT_FOUND, message });
}
