import { Injectable } from '@nestjs/common';
import { pdf } from 'pdf-to-img';

export interface PageImage {
  pageNumber: number;
  image: Buffer;
}

@Injectable()
export class PdfConverterService {
  async convertPdfToImages(buffer: Buffer): Promise<PageImage[]> {
    const document = await pdf(buffer, { scale: 2, format: 'jpeg' });
    try {
      const pages: PageImage[] = [];
      let pageNumber = 1;
      for await (const image of document) {
        pages.push({ pageNumber, image });
        pageNumber++;
      }
      return pages;
    } finally {
      await document.destroy();
    }
  }
}
