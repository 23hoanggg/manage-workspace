import { Module } from '@nestjs/common';

import { PrismaModule } from './database/prisma.module.js';
import { JobsModule } from './jobs/jobs.module.js';
import { ShelvesModule } from './shelves/shelves.module.js';
import { ProductsModule } from './products/products.module.js';

@Module({
  imports: [PrismaModule, JobsModule, ShelvesModule, ProductsModule],
})
export class AppModule {}
