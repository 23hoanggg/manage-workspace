import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { PdfService } from './pdf.service.js';

@Processor('pdf_queue', { concurrency: 3 })
export class PdfProcessor extends WorkerHost {
  constructor(private readonly pdfService: PdfService) {
    super();
  }

  async process(job: Job<{ filePath: string }>) {
    const buffer = await readFile(job.data.filePath);

    try {
      return await this.pdfService.convertPdfToImages(buffer);
    } catch (error) {
      throw new UnrecoverableError((error as Error).message);
    }
  }

  @OnWorkerEvent('active')
  onAdd(job: Job) {
    console.log('job active', job.id);
  }

  @OnWorkerEvent('completed')
  onComplete(job: Job) {
    console.log('job completed', job.id);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job, error: Error) {
    console.log(
      `job failed ${job.id} (times: ${job.attemptsMade}): ${error.message}`,
    );
  }
}
