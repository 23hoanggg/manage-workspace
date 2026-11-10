import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { PdfController } from './pdf.controller.js';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'PDF_PACKAGE',
        transport: Transport.GRPC,
        options: {
          package: 'pdf',
          protoPath: join(process.cwd(), 'proto/pdf.proto'),
          url: process.env.PDF_GRPC_URL ?? 'localhost:50053',
          loader: { arrays: true, defaults: true, enums: String },
        },
      },
    ]),
  ],
  controllers: [PdfController],
})
export class PdfModule {}
