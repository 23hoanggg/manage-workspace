import { Injectable } from '@nestjs/common';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pdf } from 'pdf-to-img';

export const OUTPUT_ROOT = resolve('storage/pdf-images');

export function pageFileName(pageNumber: number) {
  return `page-${pageNumber}.jpg`;
}

export interface PageImage {
  page: number;
  url: string;
  size: number;
}

@Injectable()
export class PdfConverterService {
  async convertPdfToImages(buffer: Buffer, folderName: string, scale = 2) {
    if (!buffer || buffer.length === 0) {
      throw new Error('file PDF khong hop le | trong !');
    }

    const outputDir = join(OUTPUT_ROOT, folderName);
    const pages: PageImage[] = [];
    let document: Awaited<ReturnType<typeof pdf>> | undefined;

    try {
      await rm(outputDir, { recursive: true, force: true });
      await mkdir(outputDir, { recursive: true });

      document = await pdf(buffer, { scale, format: 'jpeg' });

      let pageNumber = 1;
      for await (const image of document) {
        const fileName = pageFileName(pageNumber);
        await writeFile(join(outputDir, fileName), image);

        pages.push({
          page: pageNumber,
          url: `/storage/pdf-images/${folderName}/${fileName}`,
          size: image.length,
        });
        pageNumber++;
      }
    } catch (error) {
      await rm(outputDir, { recursive: true, force: true });
      throw new Error(`loi extract PDF: ${(error as Error).message}`);
    } finally {
      await document?.destroy();
    }

    return { totalPages: pages.length, pages };
  }
}
