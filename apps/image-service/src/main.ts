import './env.js';

import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { type MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'image',
        protoPath: join(process.cwd(), 'proto/image.proto'),
        url: process.env.GRPC_URL ?? '0.0.0.0:50052',
        loader: { arrays: true, defaults: true },
      },
    },
  );

  await app.listen();
}

await bootstrap();
