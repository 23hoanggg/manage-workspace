import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';

import { AuthGuard } from './auth.guard.js';
import { PrismaModule } from './database/prisma.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { ShelvesModule } from './shelves/shelves.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [PrismaModule, JobsModule, ShelvesModule, ProductsModule],
  providers: [
    // Áp dụng AuthGuard cho mọi route
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
