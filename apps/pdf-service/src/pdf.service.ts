import { randomUUID } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Queue } from 'bullmq';
import type {
  Conversion,
  CreateConversionsResponse,
  ListConversionsResponse,
  UploadedFile,
} from '../../../proto/generated/pdf.js';
import { PrismaService } from './database/prisma.service.js';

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

  async findAll(): Promise<ListConversionsResponse> {
    const rows = await this.prisma.pdfConversion.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return { conversions: rows.map((row) => toConversion(row)) };
  }

  async findOne(id: string): Promise<Conversion> {
    const row = await this.prisma.pdfConversion.findUnique({
      where: { id },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
    if (!row) {
      throw new RpcException({
        code: status.NOT_FOUND,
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
}
