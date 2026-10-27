import { Module } from '@nestjs/common';
import { PdfService } from './pdf.service.js';
import { PdfController } from './pdf.controller.js';
import { BullModule } from '@nestjs/bullmq';
import { PdfProcessor } from './pdf.processor.js';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';

@Module({
  imports: [
    BullModule.forRoot({
      connection: {
        host: 'localhost',
        port: 6379,
      },
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'fixed', delay: 2000 },
      },
    }),
    BullModule.registerQueue({ name: 'pdf_queue' }),
    BullBoardModule.forRoot({
      route: '/admin/queues',
      adapter: ExpressAdapter,
    }),
    BullBoardModule.forFeature({
      name: 'pdf_queue',
      adapter: BullMQAdapter,
    }),
  ],
  controllers: [PdfController],
  providers: [PdfService, PdfProcessor],
})
export class PdfServiceModule {}
