import { Injectable, BadRequestException } from '@nestjs/common';
import { nanoid } from 'nanoid';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { pdf } from 'pdf-to-img';

const OUTPUT_ROOT = resolve('storage/pdf-images');

export interface PageImage {
  page: number;
  url: string;
  size: number;
}

@Injectable()
export class PdfService {
  async convertPdfToImages(buffer: Buffer, scale = 1.5) {
    if (!buffer || buffer.length === 0) {
      throw new BadRequestException('file PDF khong hop le | trong !');
    }

    const jobId = nanoid(5);
    const outputDir = join(OUTPUT_ROOT, jobId);
    const pages: PageImage[] = [];
    let document: Awaited<ReturnType<typeof pdf>> | undefined;

    try {
      await mkdir(outputDir, { recursive: true });
      document = await pdf(buffer, { scale, format: 'jpeg' });

      let pageNumber = 1;
      for await (const image of document) {
        const fileName = `page-${pageNumber}.jpg`;
        await writeFile(join(outputDir, fileName), image);

        pages.push({
          page: pageNumber,
          url: `/storage/pdf-images/${jobId}/${fileName}`,
          size: image.length,
        });
        pageNumber++;
      }
    } catch (error) {
      await rm(outputDir, { recursive: true, force: true });
      throw new BadRequestException(
        `loi extract PDF: ${(error as Error).message}`,
      );
    } finally {
      await document?.destroy();
    }

    return {
      jobId,
      totalPages: pages.length,
      pages,
    };
  }
}
