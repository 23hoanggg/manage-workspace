import { createRequire } from 'node:module';
import path from 'node:path';
import { Injectable } from '@nestjs/common';
import { pdf } from 'pdf-to-img';
import sharp from 'sharp';

// xu ly warning: wasm -> anh trang
const requireFromRoot = createRequire(path.join(process.cwd(), 'package.json'));
const requireFromPdfToImg = createRequire(
  requireFromRoot.resolve('pdf-to-img'),
);
const pdfjsDir = path.dirname(
  requireFromPdfToImg.resolve('pdfjs-dist/package.json'),
);
const wasmUrl = path.join(pdfjsDir, 'wasm') + path.sep;

const THUMB_WIDTH = 240;
const WEBP_QUALITY = 80;
const THUMB_QUALITY = 70;

// anh cua 1 trang
export interface PageImage {
  pageNumber: number;
  image: Buffer;
}

@Injectable()
export class PdfConverterService {
  async convertPdfToImages(buffer: Buffer): Promise<PageImage[]> {
    const document = await pdf(buffer, {
      scale: 1,
      format: 'png',
      docInitParams: { wasmUrl },
    });
    try {
      const pages: PageImage[] = [];
      let pageNumber = 1;
      for await (const png of document) {
        const image = await sharp(png)
          .webp({ quality: WEBP_QUALITY })
          .toBuffer();
        pages.push({ pageNumber, image });
        pageNumber++;
      }
      return pages;
    } finally {
      await document.destroy();
    }
  }

  // preview img
  createThumbnail(image: Buffer): Promise<Buffer> {
    return sharp(image)
      .resize({ width: THUMB_WIDTH })
      .webp({ quality: THUMB_QUALITY })
      .toBuffer();
  }
}
