import { Controller, Get } from '@nestjs/common';
import { PdfServiceService } from './pdf-service.service.js';

@Controller()
export class PdfServiceController {
  constructor(private readonly pdfServiceService: PdfServiceService) {}

  @Get()
  getHello(): string {
    return this.pdfServiceService.getHello();
  }
}
