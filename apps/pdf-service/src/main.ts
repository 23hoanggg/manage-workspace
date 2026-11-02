import './env.js';

import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { PdfModule } from './pdf.module.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(PdfModule);
  app.enableCors({
    origin: process.env.WEB_URL ?? 'http://localhost:3000',
    credentials: true,
  });
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
