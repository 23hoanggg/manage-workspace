import { NestFactory } from '@nestjs/core';
import { PdfServiceModule } from './pdf-service.module.js';

async function bootstrap() {
  const app = await NestFactory.create(PdfServiceModule);
  await app.listen(process.env.port ?? 3001);
}
await bootstrap();
