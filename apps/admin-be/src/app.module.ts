import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config'; // <-- 1. Import thêm ConfigModule
import { AuthModule } from '@thallesp/nestjs-better-auth';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { auth } from './lib/auth.js';
import { PrismaModule } from './lib/prisma.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { ShelvesModule } from './shelves/shelves.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      envFilePath: 'apps/admin-be/.env',
      isGlobal: true,
    }),
    PrismaModule,
    AuthModule.forRoot({ auth }),
    JobsModule,
    ShelvesModule,
    ProductsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
