import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateConversionsRequest,
  type GetConversionRequest,
  type PdfServiceController,
  PdfServiceControllerMethods,
} from '../../../proto/generated/pdf.js';
import { PdfService } from './pdf.service.js';

@Controller()
@PdfServiceControllerMethods()
export class PdfController implements PdfServiceController {
  constructor(private readonly pdfService: PdfService) {}

  createConversions(request: CreateConversionsRequest, metadata: Metadata) {
    const userId = metadata.get('user-id')[0] as string;
    return this.pdfService.create(request.files, userId);
  }

  listConversions() {
    return this.pdfService.findAll();
  }

  getConversion(request: GetConversionRequest) {
    return this.pdfService.findOne(request.id);
  }
}
