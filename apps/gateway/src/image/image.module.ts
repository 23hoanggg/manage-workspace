import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { JobsController } from './jobs.controller.js';
import { ProductsController } from './products.controller.js';
import { ShelvesController } from './shelves.controller.js';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'IMAGE_PACKAGE',
        transport: Transport.GRPC,
        options: {
          package: 'image',
          protoPath: join(process.cwd(), 'proto/image.proto'),
          url: process.env.IMAGE_GRPC_URL ?? 'localhost:50052',
          loader: { arrays: true, defaults: true },
        },
      },
    ]),
  ],
  controllers: [JobsController, ShelvesController, ProductsController],
})
export class ImageModule {}
