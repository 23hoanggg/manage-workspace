import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { PrismaModule } from './database/prisma.module.js';
import { queues } from './queues.js';
import { S3Service } from './storage/s3.service.js';
import { PdfController } from './conversion/pdf.controller.js';
import { PdfService } from './conversion/pdf.service.js';
import { PdfProcessor } from './conversion/pdf.processor.js';
import { PdfConverterService } from './conversion/pdf-converter.service.js';
import { PdfAnnotatorService } from './conversion/pdf-annotator.service.js';
import { RunpodService } from './runpod/runpod.service.js';
import { RunpodProcessor } from './runpod/runpod.processor.js';
import { RunpodPollProcessor } from './runpod/runpod-poll.processor.js';

// redis
const redis = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
};

@Module({
  imports: [
    PrismaModule,
    BullModule.forRoot({ connection: redis }),
    BullModule.registerQueue(...queues),
  ],
  controllers: [PdfController],
  providers: [
    S3Service,
    // conversion: upload, list, detail, delete, pdf -> images
    PdfService,
    PdfProcessor,
    PdfConverterService,
    PdfAnnotatorService,
    // runpod: send pdf, check status
    RunpodService,
    RunpodProcessor,
    RunpodPollProcessor,
  ],
})
export class PdfModule {}
