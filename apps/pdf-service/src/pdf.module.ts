import { Module } from '@nestjs/common';
import { BullModule, type RegisterQueueOptions } from '@nestjs/bullmq';
import { PdfService } from './pdf.service.js';
import { PdfConverterService } from './pdf-converter.service.js';
import { PdfController } from './pdf.controller.js';
import { PdfProcessor } from './pdf.processor.js';
import { PrismaModule } from './database/prisma.module.js';
import { S3Service } from './s3.service.js';
import { RunpodService } from './runpod.service.js';
import { RunpodProcessor } from './runpod.processor.js';
import { RunpodPollProcessor } from './runpod-poll.processor.js';

// redis
const redis = {
  host: process.env.REDIS_HOST ?? 'localhost',
  port: Number(process.env.REDIS_PORT ?? 6379),
};

// pdf queue
const pdfQueue: RegisterQueueOptions = {
  name: 'pdf_queue',
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 2000 } },
};

// runpod queue
const runpodQueue: RegisterQueueOptions = {
  name: 'runpod_queue',
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 50000 } },
};

// runpod poll queue
const runpodPollQueue: RegisterQueueOptions = {
  name: 'runpod_poll_queue',
  defaultJobOptions: {
    removeOnComplete: true,
    attempts: 3,
    backoff: { type: 'fixed', delay: 5000 },
  },
};

@Module({
  imports: [
    PrismaModule,
    BullModule.forRoot({ connection: redis }),
    BullModule.registerQueue(pdfQueue, runpodQueue, runpodPollQueue),
  ],
  controllers: [PdfController],
  providers: [
    PdfService,
    PdfConverterService,
    PdfProcessor,
    S3Service,
    RunpodService,
    RunpodProcessor,
    RunpodPollProcessor,
  ],
})
export class PdfModule {}
