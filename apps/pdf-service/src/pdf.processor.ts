import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job, UnrecoverableError } from 'bullmq';
import {
  type PageImage,
  PdfConverterService,
} from './pdf-converter.service.js';
import { PrismaService } from './database/prisma.service.js';
import { S3Service } from './s3.service.js';
import { pageKey } from './storage-keys.js';

type PdfJob = Job<{ conversionId: string }>;

@Processor('pdf_queue', { concurrency: 3 })
export class PdfProcessor extends WorkerHost {
  constructor(
    private readonly pdfConverter: PdfConverterService,
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
  ) {
    super();
  }

  async process(job: PdfJob) {
    const conversion = await this.prisma.pdfConversion.update({
      where: { id: job.data.conversionId },
      data: { status: 'PROCESSING', error: null },
    });

    // 1. Tải file PDF gốc từ S3
    const buffer = await this.s3.download(conversion.fileKey);

    // 2. Convert sang ảnh (file hỏng thì thử lại cũng vô ích → dừng luôn)
    let pages: PageImage[];
    try {
      pages = await this.pdfConverter.convertPdfToImages(buffer);
    } catch (error) {
      throw new UnrecoverableError((error as Error).message);
    }

    // 3. Upload từng ảnh lên S3. Chạy lại job thì ghi đè đúng key cũ, không sinh rác
    for (const page of pages) {
      await this.s3.upload(
        pageKey(conversion.id, page.pageNumber),
        page.image,
        'image/jpeg',
      );
    }

    // 4. Ghi kết quả vào DB (chỉ lưu key, không lưu URL)
    await this.prisma.pdfConversion.update({
      where: { id: conversion.id },
      data: {
        status: 'COMPLETED',
        totalPages: pages.length,
        pages: {
          deleteMany: {}, // xoá trang của lần chạy trước (nếu có)
          create: pages.map((page) => ({
            pageNumber: page.pageNumber,
            key: pageKey(conversion.id, page.pageNumber),
            size: page.image.length,
          })),
        },
      },
    });

    return { totalPages: pages.length };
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
