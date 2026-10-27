import { Module } from '@nestjs/common';
import { AuthModule } from '@thallesp/nestjs-better-auth';

import { auth } from './auth/auth.js';
import { AuthController } from './auth/auth.controller.js';
import { PrismaModule } from './database/prisma.module.js';

@Module({
  imports: [
    PrismaModule,
    // Tạo sẵn các route /api/auth/* (sign-in, sign-up, get-session, admin...)
    AuthModule.forRoot({ auth }),
  ],
  controllers: [AuthController],
})
export class AppModule {}
