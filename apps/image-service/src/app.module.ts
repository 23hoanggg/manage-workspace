import { Module } from '@nestjs/common';

import { AuthModule } from './auth/auth.module.js';
import { PrismaModule } from './database/prisma.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { ShelvesModule } from './shelves/shelves.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [
    AuthModule,
    PrismaModule,
    JobsModule,
    ShelvesModule,
    ProductsModule,
  ],
})
export class AppModule {}
