import { randomUUID } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { RpcException } from '@nestjs/microservices';
import { status as status_ } from '@grpc/grpc-js';
import { Queue } from 'bullmq';
import type {
  Conversion,
  CreateConversionsResponse,
  ListConversionsRequest,
  ListConversionsResponse,
  PageImage,
  UploadedFile,
} from '../../../proto/generated/pdf.js';
import { PrismaService } from './database/prisma.service.js';
import type { ConversionStatus, Prisma } from './generated/prisma/client.js';

const STATUSES = ['PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'];
import { OUTPUT_ROOT, pageFileName } from './pdf-converter.service.js';

const UPLOAD_DIR = 'storage/uploads';

type ConversionRow = {
  id: string;
  originalName: string;
  status: string;
  totalPages: number | null;
  error: string | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
};

function toConversion(
  row: ConversionRow,
  pages: Conversion['pages'] = [],
): Conversion {
  return {
    id: row.id,
    originalName: row.originalName,
    status: row.status,
    totalPages: row.totalPages ?? undefined,
    error: row.error ?? undefined,
    createdById: row.createdById ?? undefined,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    pages,
  };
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
    const page = request.page > 0 ? request.page : 1;
    const pageSize =
      request.pageSize > 0 ? Math.min(request.pageSize, 100) : 20;

    const where: Prisma.PdfConversionWhereInput = {};
    if (request.status) {
      if (!STATUSES.includes(request.status)) {
        throw new RpcException({
          code: status_.INVALID_ARGUMENT,
          message: `Invalid status: ${request.status}`,
        });
      }
      where.status = request.status as ConversionStatus;
    }
    if (request.search) {
      where.originalName = { contains: request.search, mode: 'insensitive' };
    }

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
    if (!row) {
      throw new RpcException({
        code: status_.NOT_FOUND,
        message: 'Conversion not found',
      });
    }
    return toConversion(
      row,
      row.pages.map((page) => ({
        pageNumber: page.pageNumber,
        url: page.url,
        size: page.size,
      })),
    );
  }

  async findPageImage(
    conversionId: string,
    pageNumber: number,
  ): Promise<PageImage> {
    const page = await this.prisma.pdfPage.findUnique({
      where: { conversionId_pageNumber: { conversionId, pageNumber } },
    });
    if (!page) {
      throw new RpcException({
        code: status_.NOT_FOUND,
        message: 'Page not found',
      });
    }

    const content = await readFile(
      join(OUTPUT_ROOT, conversionId, pageFileName(pageNumber)),
    ).catch(() => {
      throw new RpcException({
        code: status_.NOT_FOUND,
        message: 'Page image missing on disk',
      });
    });

    return { content, contentType: 'image/jpeg' };
  }

  async remove(id: string): Promise<void> {
    const row = await this.prisma.pdfConversion.findUnique({ where: { id } });
    if (!row) {
      throw new RpcException({
        code: status_.NOT_FOUND,
        message: 'Conversion not found',
      });
    }
    if (row.status === 'PROCESSING') {
      throw new RpcException({
        code: status_.FAILED_PRECONDITION,
        message: 'File is being processed, try again later',
      });
    }

    await this.pdfQueue.remove(id).catch(() => undefined);
    await this.prisma.pdfConversion.delete({ where: { id } });
    await Promise.all([
      rm(row.filePath, { force: true }),
      rm(join(OUTPUT_ROOT, id), { recursive: true, force: true }),
    ]);
  }
}
