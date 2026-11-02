import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { PdfService } from './pdf.service.js';
import { PrismaService } from './database/prisma.service.js';

type PdfJob = Job<{ conversionId: string }>;

@Processor('pdf_queue', { concurrency: 3 })
export class PdfProcessor extends WorkerHost {
  constructor(
    private readonly pdfService: PdfService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: PdfJob) {
    const conversion = await this.prisma.pdfConversion.update({
      where: { id: job.data.conversionId },
      data: { status: 'PROCESSING' },
    });

    const buffer = await readFile(conversion.filePath);

    let result: Awaited<ReturnType<PdfService['convertPdfToImages']>>;
    try {
      result = await this.pdfService.convertPdfToImages(buffer);
    } catch (error) {
      throw new UnrecoverableError((error as Error).message);
    }

    await this.prisma.pdfConversion.update({
      where: { id: conversion.id },
      data: {
        status: 'COMPLETED',
        totalPages: result.totalPages,
        pages: {
          create: result.pages.map((page) => ({
            pageNumber: page.page,
            url: page.url,
            size: page.size,
          })),
        },
      },
    });

    return result;
  }

  @OnWorkerEvent('active')
  onActive(job: Job) {
    console.log('job active', job.id);
  }

  @OnWorkerEvent('completed')
  onComplete(job: Job) {
    console.log('job completed', job.id);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: PdfJob, error: Error) {
    console.log(
      `job failed ${job.id} (times: ${job.attemptsMade}): ${error.message}`,
    );
  }
}
