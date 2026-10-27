import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { PdfService } from './pdf.service.js';

@Processor('pdf_queue', { concurrency: 3 })
export class PdfProcessor extends WorkerHost {
  constructor(private readonly pdfService: PdfService) {
    super();
  }

  async process(job: Job<{ filePath: string }>) {
    console.log(`nhan job:${job.id}:`, job.data);

    const buffer = await readFile(job.data.filePath);
    const result = await this.pdfService.convertPdfToImages(buffer);

    console.log(`xong job:${job.id}`);
    return result;
  }
}
