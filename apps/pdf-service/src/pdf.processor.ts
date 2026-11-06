import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import { readFile } from 'node:fs/promises';
import { PdfConverterService } from './pdf-converter.service.js';
import { PrismaService } from './database/prisma.service.js';

type PdfJob = Job<{ conversionId: string }>;

@Processor('pdf_queue', { concurrency: 3 })
export class PdfProcessor extends WorkerHost {
  constructor(
    private readonly pdfConverter: PdfConverterService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: PdfJob) {
    const conversion = await this.prisma.pdfConversion.update({
      where: { id: job.data.conversionId },
      data: { status: 'PROCESSING', error: null },
    });

    const buffer = await readFile(conversion.filePath);

    let result: Awaited<ReturnType<PdfConverterService['convertPdfToImages']>>;
    try {
      result = await this.pdfConverter.convertPdfToImages(
        buffer,
        conversion.id,
      );
    } catch (error) {
      throw new UnrecoverableError((error as Error).message);
    }

    await this.prisma.pdfConversion.update({
      where: { id: conversion.id },
      data: {
        status: 'COMPLETED',
        totalPages: result.totalPages,
        pages: {
          deleteMany: {},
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

    // Còn lượt thử lại thì chờ BullMQ chạy lại, hết lượt mới ghi FAILED
    const noMoreRetry =
      error instanceof UnrecoverableError ||
      job.attemptsMade >= (job.opts.attempts ?? 1);
    if (!noMoreRetry) return;

    await this.prisma.pdfConversion.update({
      where: { id: job.data.conversionId },
      data: { status: 'FAILED', error: error.message },
    });
  }
}
