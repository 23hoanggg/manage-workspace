import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Queue } from 'bullmq';
import type {
  Conversion,
  ConversionStatus,
  CreateConversionsResponse,
  GetPageImageUrlRequest,
  ListConversionsRequest,
  ListConversionsResponse,
  PageImageUrl,
  UploadedFile,
} from '../../../proto/generated/pdf.js';
import { PrismaService } from './database/prisma.service.js';
import type { PdfConversion, PdfPage } from './generated/prisma/client.js';
import { pdfFolder, removeBasePath, S3Service } from './s3.service.js';

// DB → message Conversion trong proto
function toConversion(row: PdfConversion, pages: PdfPage[] = []): Conversion {
  return {
    id: row.id,
    originalName: row.originalName,
    status: row.status as ConversionStatus,
    totalPages: row.totalPages ?? undefined,
    error: row.error ?? undefined,
    createdById: row.createdById ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pages: pages.map((page) => ({
      pageNumber: page.pageNumber,
      size: page.size,
    })),
  };
}

function notFound(message: string) {
  return new RpcException({ code: status.NOT_FOUND, message });
}

@Injectable()
export class PdfService {
  constructor(
    @InjectQueue('pdf_queue') private readonly pdfQueue: Queue,
    @InjectQueue('runpod_queue') private readonly runpodQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
  ) {}

  // create job convert
  async create(
    files: UploadedFile[],
    createdById: string,
  ): Promise<CreateConversionsResponse> {
    const conversions = files.map((file) => {
      const id = randomUUID();
      return {
        id,
        originalName: file.originalName,
        fileKey: `${pdfFolder(id)}original.pdf`,
        createdById,
      };
    });

    // upload all to s3
    await Promise.all(
      conversions.map((conversion, i) =>
        this.s3.putObject(
          conversion.fileKey,
          files[i].content,
          'application/pdf',
        ),
      ),
    );

    // save db
    await this.prisma.pdfConversion.createMany({ data: conversions });

    // add pdf job to queue
    await this.pdfQueue.addBulk(
      conversions.map((conversion) => ({
        name: 'process-pdf',
        data: { conversionId: conversion.id },
        opts: { jobId: conversion.id },
      })),
    );

    // add runpod job to queue
    await this.runpodQueue.addBulk(
      conversions.map((conversion) => ({
        name: 'analyze-pdf',
        data: {
          file_id: conversion.id,
          file_path: removeBasePath(conversion.fileKey),
        },
      })),
    );

    return { ids: conversions.map((conversion) => conversion.id) };
  }

  // get jobs + pagination + filter
  async findAll(
    request: ListConversionsRequest,
    userId: string,
  ): Promise<ListConversionsResponse> {
    const page = request.page || 1;
    const pageSize = request.pageSize || 20;

    const where = {
      createdById: userId,
      status: request.status as PdfConversion['status'] | undefined,
      originalName: request.search
        ? { contains: request.search, mode: 'insensitive' as const }
        : undefined,
    };

    const [rows, total] = await Promise.all([
      this.prisma.pdfConversion.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.pdfConversion.count({ where }),
    ]);

    return {
      conversions: rows.map((row) => toConversion(row)),
      total,
      page,
      pageSize,
    };
  }

  // get job
  async findOne(id: string, userId: string): Promise<Conversion> {
    const row = await this.prisma.pdfConversion.findFirst({
      where: { id, createdById: userId },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
    if (!row) throw notFound('Conversion not found');

    return toConversion(row, row.pages);
  }

  // get link presigned img
  async getPageImageUrl(
    request: GetPageImageUrlRequest,
    userId: string,
  ): Promise<PageImageUrl> {
    const page = await this.prisma.pdfPage.findFirst({
      where: {
        conversionId: request.conversionId,
        pageNumber: request.pageNumber,
        conversion: { createdById: userId },
      },
    });
    if (!page) throw notFound('Page not found');

    const downloadName = request.download
      ? `page-${page.pageNumber}.jpg`
      : undefined;
    return { url: await this.s3.getPresignedUrl(page.key, { downloadName }) };
  }

  // delete s3 + job
  async remove(id: string, userId: string): Promise<void> {
    const row = await this.prisma.pdfConversion.findFirst({
      where: { id, createdById: userId },
    });
    if (!row) throw notFound('Conversion not found');

    // worker is processing this file → block delete
    if (row.status === 'PROCESSING') {
      throw new RpcException({
        code: status.FAILED_PRECONDITION,
        message: 'File is being processed, try again later',
      });
    }

    // delete s3 (pdf + img) → queue job → db
    await this.s3.deleteFolder(pdfFolder(id));
    await this.pdfQueue.remove(id);
    await this.prisma.pdfConversion.delete({ where: { id } });
  }
}
