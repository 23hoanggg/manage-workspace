import { Module } from '@nestjs/common';
import { AuthModule } from '@thallesp/nestjs-better-auth';

import { auth } from './auth/auth.js';
import { AuthController } from './auth/auth.controller.js';
import { PrismaModule } from './database/prisma.module.js';
import { AuthGrpcModule } from './grpc/auth-grpc.module.js';

@Module({
  imports: [PrismaModule, AuthModule.forRoot({ auth }), AuthGrpcModule],
  controllers: [AuthController],
})
export class AppModule {}
