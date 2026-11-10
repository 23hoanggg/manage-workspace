import './env.js';

import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { PdfModule } from './pdf.module.js';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    PdfModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'pdf',
        protoPath: join(process.cwd(), 'proto/pdf.proto'),
        url: process.env.GRPC_URL ?? '0.0.0.0:50053',
        loader: { arrays: true, defaults: true, enums: String },
        maxReceiveMessageLength: 50 * 1024 * 1024,
      },
    },
  );

  await app.listen();
}

await bootstrap();
