import { Module } from '@nestjs/common';
import { AuthGrpcController } from './auth-grpc.controller.js';
import { AuthGrpcService } from './auth-grpc.service.js';

@Module({
  controllers: [AuthGrpcController],
  providers: [AuthGrpcService],
})
export class AuthGrpcModule {}
