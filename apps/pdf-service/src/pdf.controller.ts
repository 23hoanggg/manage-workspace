import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateConversionsRequest,
  type DeleteConversionRequest,
  type GetConversionRequest,
  type GetPageImageRequest,
  type ListConversionsRequest,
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

  listConversions(request: ListConversionsRequest) {
    return this.pdfService.findAll(request);
  }

  getConversion(request: GetConversionRequest) {
    return this.pdfService.findOne(request.id);
  }

  getPageImageUrl(request: GetPageImageRequest) {
    return this.pdfService.getPageImageUrl(
      request.conversionId,
      request.pageNumber,
    );
  }

  async deleteConversion(request: DeleteConversionRequest) {
    await this.pdfService.remove(request.id);
    return {};
  }
}
