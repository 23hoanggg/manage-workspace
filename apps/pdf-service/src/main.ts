import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { resolve } from 'node:path';
import { PdfServiceModule } from './pdf.module.js';

async function bootstrap() {
  const app =
    await NestFactory.create<NestExpressApplication>(PdfServiceModule);
  app.useStaticAssets(resolve('storage'), { prefix: '/storage' });
  await app.listen(process.env.port ?? 3001);
}
await bootstrap();
