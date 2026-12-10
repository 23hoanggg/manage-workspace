import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateConversionsRequest,
  type DeleteConversionRequest,
  type GetConversionRequest,
  type GetPageImageUrlRequest,
  type ListConversionsRequest,
  type PdfServiceController,
  type SaveAddedBoxesRequest,
  type UpdateDetailRequest,
  PdfServiceControllerMethods,
} from '../../../../proto/generated/pdf.js';
import { PdfService } from './pdf.service.js';

// lay user-id tu metadata (gateway)
function getUserId(metadata: Metadata): string {
  return metadata.get('user-id')[0] as string;
}

@Controller()
@PdfServiceControllerMethods()
export class PdfController implements PdfServiceController {
  constructor(private readonly pdfService: PdfService) {}

  // upload pdf
  createConversions(request: CreateConversionsRequest, metadata: Metadata) {
    return this.pdfService.create(request.files, getUserId(metadata));
  }

  // danh sach file
  listConversions(request: ListConversionsRequest, metadata: Metadata) {
    return this.pdfService.findAll(request, getUserId(metadata));
  }

  // chi tiet 1 file
  getConversion(request: GetConversionRequest, metadata: Metadata) {
    return this.pdfService.findOne(request.id, getUserId(metadata));
  }

  // link anh 1 trang
  getPageImageUrl(request: GetPageImageUrlRequest, metadata: Metadata) {
    return this.pdfService.getPageImageUrl(request, getUserId(metadata));
  }

  // xoa file
  async deleteConversion(request: DeleteConversionRequest, metadata: Metadata) {
    await this.pdfService.remove(request.id, getUserId(metadata));
    return {};
  }

  // sua box runpod
  async updateDetail(request: UpdateDetailRequest, metadata: Metadata) {
    await this.pdfService.updateDetail(request, getUserId(metadata));
    return {};
  }

  // luu box them tay
  async saveAddedBoxes(request: SaveAddedBoxesRequest, metadata: Metadata) {
    await this.pdfService.saveAddedBoxes(request, getUserId(metadata));
    return {};
  }

  // tai pdf
  exportAnnotatedPdf(request: GetConversionRequest, metadata: Metadata) {
    return this.pdfService.exportAnnotatedPdf(request.id, getUserId(metadata));
  }
}
