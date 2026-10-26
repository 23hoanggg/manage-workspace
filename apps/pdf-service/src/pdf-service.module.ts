import { Module } from '@nestjs/common';
import { PdfServiceController } from './pdf-service.controller.js';
import { PdfServiceService } from './pdf-service.service.js';

@Module({
  imports: [],
  controllers: [PdfServiceController],
  providers: [PdfServiceService],
})
export class PdfServiceModule {}
