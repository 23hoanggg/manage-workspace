import { Injectable } from '@nestjs/common';
import { pdf } from 'pdf-to-img';

export interface PageImage {
  pageNumber: number;
  image: Buffer; // ảnh jpg của trang
}

// Công cụ: PDF (buffer) → ảnh jpg từng trang (trong bộ nhớ).
// Không biết gì về queue / DB / S3: lưu ảnh ở đâu là việc của bên gọi.
@Injectable()
export class PdfConverterService {
  async convertPdfToImages(buffer: Buffer, scale = 2): Promise<PageImage[]> {
    if (!buffer || buffer.length === 0) {
      throw new Error('file PDF khong hop le | trong !');
    }

    const pages: PageImage[] = [];
    let document: Awaited<ReturnType<typeof pdf>> | undefined;

    try {
      document = await pdf(buffer, { scale, format: 'jpeg' });

      let pageNumber = 1;
      for await (const image of document) {
        pages.push({ pageNumber, image });
        pageNumber++;
      }
    } catch (error) {
      throw new Error(`loi extract PDF: ${(error as Error).message}`);
    } finally {
      await document?.destroy();
    }

    return pages;
  }
}
