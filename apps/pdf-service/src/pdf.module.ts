import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PdfService } from './pdf.service.js';
import { PdfConverterService } from './pdf-converter.service.js';
import { PdfController } from './pdf.controller.js';
import { PdfProcessor } from './pdf.processor.js';
import { PrismaModule } from './database/prisma.module.js';
import { S3Service } from './s3.service.js';

@Module({
  imports: [
    PrismaModule,
    BullModule.forRoot({
      connection: {
        host: process.env.REDIS_HOST ?? 'localhost',
        port: Number(process.env.REDIS_PORT ?? 6379),
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'fixed', delay: 2000 },
      },
    }),
    BullModule.registerQueue({ name: 'pdf_queue' }),
  ],
  controllers: [PdfController],
  providers: [PdfService, PdfConverterService, PdfProcessor, S3Service],
})
export class PdfModule {}
