import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Queue } from 'bullmq';
import type {
  Conversion,
  ConversionStatus,
  CreateConversionsResponse,
  ListConversionsRequest,
  ListConversionsResponse,
  PageImage,
  UploadedFile,
} from '../../../proto/generated/pdf.js';
import { PrismaService } from './database/prisma.service.js';
import type { PdfConversion, Prisma } from './generated/prisma/client.js';
import { OUTPUT_ROOT, pageFileName } from './pdf-converter.service.js';

const UPLOAD_DIR = 'storage/uploads';

type DbStatus = PdfConversion['status'];

function toConversion(
  row: PdfConversion,
  pages: Conversion['pages'] = [],
): Conversion {
  return {
    id: row.id,
    originalName: row.originalName,
    status: row.status as ConversionStatus,
    totalPages: row.totalPages ?? undefined,
    error: row.error ?? undefined,
    createdById: row.createdById ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pages,
  };
}

function notFound(message: string) {
  return new RpcException({ code: status.NOT_FOUND, message });
}

@Injectable()
export class PdfService {
  constructor(
    @InjectQueue('pdf_queue') private readonly pdfQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  async create(
    files: UploadedFile[],
    createdById?: string,
  ): Promise<CreateConversionsResponse> {
    await mkdir(UPLOAD_DIR, { recursive: true });

    const conversions = await Promise.all(
      files.map(async (file) => {
        const filePath = join(UPLOAD_DIR, randomUUID());
        await writeFile(filePath, file.content);

        return this.prisma.pdfConversion.create({
          data: { originalName: file.originalName, filePath, createdById },
        });
      }),
    );

    await this.pdfQueue.addBulk(
      conversions.map((conversion) => ({
        name: 'process-pdf',
        data: { conversionId: conversion.id },
        opts: { jobId: conversion.id },
      })),
    );

    return { ids: conversions.map((conversion) => conversion.id) };
  }

  async findAll(
    request: ListConversionsRequest,
  ): Promise<ListConversionsResponse> {
    const page = request.page || 1;
    const pageSize = request.pageSize || 20;

    const where: Prisma.PdfConversionWhereInput = {
      status: request.status as DbStatus | undefined,
      originalName: request.search
        ? { contains: request.search, mode: 'insensitive' }
        : undefined,
    };

    const rows = await this.prisma.pdfConversion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * pageSize,
      take: pageSize,
    });
    const total = await this.prisma.pdfConversion.count({ where });

    return {
      conversions: rows.map((row) => toConversion(row)),
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: string): Promise<Conversion> {
    const row = await this.prisma.pdfConversion.findUnique({
      where: { id },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
    if (!row) throw notFound('Conversion not found');

    const pages = row.pages.map((page) => ({
      pageNumber: page.pageNumber,
      url: page.url,
      size: page.size,
    }));
    return toConversion(row, pages);
  }

  async findPageImage(
    conversionId: string,
    pageNumber: number,
  ): Promise<PageImage> {
    const page = await this.prisma.pdfPage.findUnique({
      where: { conversionId_pageNumber: { conversionId, pageNumber } },
    });
    if (!page) throw notFound('Page not found');

    const content = await readFile(
      join(OUTPUT_ROOT, conversionId, pageFileName(pageNumber)),
    );
    return { content, contentType: 'image/jpeg' };
  }

  async remove(id: string): Promise<void> {
    const row = await this.prisma.pdfConversion.findUnique({ where: { id } });
    if (!row) throw notFound('Conversion not found');

    if (row.status === 'PROCESSING') {
      throw new RpcException({
        code: status.FAILED_PRECONDITION,
        message: 'File is being processed, try again later',
      });
    }

    await this.pdfQueue.remove(id);
    await this.prisma.pdfConversion.delete({ where: { id } });
    await rm(row.filePath, { force: true });
    await rm(join(OUTPUT_ROOT, id), { recursive: true, force: true });
  }
}
