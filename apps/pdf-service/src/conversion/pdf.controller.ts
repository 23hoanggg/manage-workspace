import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateConversionsRequest,
  type DeleteConversionRequest,
  type GetConversionRequest,
  type GetPageImageUrlRequest,
  type ListConversionsRequest,
  type PdfServiceController,
  type UpdateDetailRequest,
  PdfServiceControllerMethods,
} from '../../../../proto/generated/pdf.js';
import { PdfService } from './pdf.service.js';

function getUserId(metadata: Metadata) {
  return metadata.get('user-id')[0] as string;
}

@Controller()
@PdfServiceControllerMethods()
export class PdfController implements PdfServiceController {
  constructor(private readonly pdfService: PdfService) {}

  // create job
  createConversions(request: CreateConversionsRequest, metadata: Metadata) {
    return this.pdfService.create(request.files, getUserId(metadata));
  }

  // get jobs
  listConversions(request: ListConversionsRequest, metadata: Metadata) {
    return this.pdfService.findAll(request, getUserId(metadata));
  }

  // get job
  getConversion(request: GetConversionRequest, metadata: Metadata) {
    return this.pdfService.findOne(request.id, getUserId(metadata));
  }

  // get link img
  getPageImageUrl(request: GetPageImageUrlRequest, metadata: Metadata) {
    return this.pdfService.getPageImageUrl(request, getUserId(metadata));
  }

  // delete job
  async deleteConversion(request: DeleteConversionRequest, metadata: Metadata) {
    await this.pdfService.remove(request.id, getUserId(metadata));
    return {};
  }

  //update detail
  async updateDetail(request: UpdateDetailRequest, metadata: Metadata) {
    await this.pdfService.updateDetail(request, getUserId(metadata));
    return {};
  }
}
