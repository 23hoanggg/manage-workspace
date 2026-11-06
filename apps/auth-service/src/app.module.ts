import { Module } from '@nestjs/common';
import { AuthModule } from '@thallesp/nestjs-better-auth';

import { auth } from './auth/auth.js';
import { PrismaModule } from './database/prisma.module.js';
import { AuthGrpcModule } from './grpc/auth-grpc.module.js';

@Module({
  imports: [PrismaModule, AuthModule.forRoot({ auth }), AuthGrpcModule],
})
export class AppModule {}
