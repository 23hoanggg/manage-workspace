import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { RpcException } from '@nestjs/microservices';
import { status } from '@grpc/grpc-js';
import { Queue } from 'bullmq';
import type {
  Conversion,
  CreateConversionsResponse,
  GetPageImageUrlRequest,
  ListConversionsRequest,
  ListConversionsResponse,
  PageImageUrl,
  SaveAddedBoxesRequest,
  UpdateDetailRequest,
  UploadedFile,
} from '../../../../proto/generated/pdf.js';
import { PrismaService } from '../database/prisma.service.js';
import type { PdfConversion, Prisma } from '../generated/prisma/client.js';
import { QUEUE } from '../queues.js';
import { RunpodService } from '../runpod/runpod.service.js';
import { pdfFolder, S3Service, thumbKey } from '../storage/s3.service.js';
import { toConversion, toDetail, toStoredBoxes } from './pdf.mapper.js';
import {
  type AnnotateBox,
  PdfAnnotatorService,
} from './pdf-annotator.service.js';

const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;

function notFound(message: string): RpcException {
  return new RpcException({ code: status.NOT_FOUND, message });
}

function failedPrecondition(message: string): RpcException {
  return new RpcException({ code: status.FAILED_PRECONDITION, message });
}

@Injectable()
export class PdfService {
  constructor(
    @InjectQueue(QUEUE.PDF) private readonly pdfQueue: Queue,
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly runpod: RunpodService,
    private readonly annotator: PdfAnnotatorService,
  ) {}

  // get user file
  private async getOwnConversion(id: string, userId: string) {
    const row = await this.prisma.pdfConversion.findFirst({
      where: { id, createdById: userId },
    });
    if (!row) throw notFound('Conversion not found');
    return row;
  }

  // upload s3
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

    await Promise.all(
      conversions.map((conversion, index) =>
        this.s3.putObject(
          conversion.fileKey,
          files[index].content,
          'application/pdf',
        ),
      ),
    );

    await this.prisma.pdfConversion.createMany({ data: conversions });

    await this.pdfQueue.addBulk(
      conversions.map((conversion) => ({
        name: 'process-pdf',
        data: { conversionId: conversion.id },
        opts: { jobId: conversion.id },
      })),
    );

    await this.runpod.analyze(conversions);

    return { ids: conversions.map((conversion) => conversion.id) };
  }

  // find all
  async findAll(
    request: ListConversionsRequest,
    userId: string,
  ): Promise<ListConversionsResponse> {
    let page = DEFAULT_PAGE;
    if (request.page >= 1) {
      page = request.page;
    }

    let pageSize = DEFAULT_PAGE_SIZE;
    if (request.pageSize >= 1) {
      pageSize = request.pageSize;
    }

    const where: Prisma.PdfConversionWhereInput = {
      createdById: userId,
    };

    if (request.status !== undefined) {
      where.status = request.status as PdfConversion['status'];
    }

    if (request.search && request.search.trim() !== '') {
      where.originalName = {
        contains: request.search.trim(),
        mode: 'insensitive',
      };
    }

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

  // find one
  async findOne(id: string, userId: string): Promise<Conversion> {
    const row = await this.prisma.pdfConversion.findFirst({
      where: { id, createdById: userId },
      include: {
        pages: { orderBy: { pageNumber: 'asc' } },
        details: true,
      },
    });

    if (!row) {
      throw notFound('Conversion not found');
    }

    const sortedDetails = [...row.details].sort((first, second) =>
      first.outputKey.localeCompare(second.outputKey, 'en', { numeric: true }),
    );

    return toConversion(row, row.pages, sortedDetails);
  }

  // get img url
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

    if (!page) {
      throw notFound('Page not found');
    }

    let downloadName: string | undefined;
    if (request.download) {
      downloadName = `page-${page.pageNumber}${path.extname(page.key)}`;
    }

    // thumbnail
    let key = page.key;
    if (request.thumb) key = thumbKey(page.key);

    const url = await this.s3.getPresignedUrl(key, { downloadName });
    return { url };
  }

  // remove file
  async remove(id: string, userId: string): Promise<void> {
    const row = await this.getOwnConversion(id, userId);

    if (row.status === 'PROCESSING' || row.runpodJobStatus === 'PROCESSING') {
      throw failedPrecondition('File is being processed, try again later');
    }

    await this.s3.deleteFolder(pdfFolder(id));
    await this.pdfQueue.remove(id);
    await this.runpod.cancel(id);
    await this.prisma.pdfConversion.delete({ where: { id } });
  }

  // update box
  async updateDetail(
    request: UpdateDetailRequest,
    userId: string,
  ): Promise<void> {
    const row = await this.getOwnConversion(request.conversionId, userId);

    if (row.runpodJobStatus !== 'COMPLETED') {
      throw failedPrecondition('Analysis is not completed');
    }

    const result = await this.prisma.pdfDetail.updateMany({
      where: {
        conversionId: request.conversionId,
        outputKey: request.outputKey,
        isAdded: false,
      },
      data: { boxes: toStoredBoxes(request.boxes) },
    });

    if (result.count === 0) {
      throw notFound('Detail not found');
    }
  }

  // save box
  async saveAddedBoxes(
    request: SaveAddedBoxesRequest,
    userId: string,
  ): Promise<void> {
    const { conversionId } = request;
    const row = await this.getOwnConversion(conversionId, userId);

    if (row.status !== 'COMPLETED') {
      throw failedPrecondition('Pages are not converted yet');
    }

    const details: Prisma.PdfDetailCreateManyInput[] = [];
    for (const addedBox of request.addedBoxes) {
      if (!addedBox.box) continue;
      details.push({
        conversionId,
        outputKey: addedBox.outputKey,
        overall: 'NG',
        text: [],
        isAdded: true,
        boxes: toStoredBoxes([addedBox.box]),
      });
    }

    await this.prisma.$transaction([
      this.prisma.pdfDetail.deleteMany({
        where: { conversionId, isAdded: true },
      }),
      this.prisma.pdfDetail.createMany({ data: details }),
    ]);
  }

  // tai pdf
  async exportAnnotatedPdf(id: string, userId: string): Promise<PageImageUrl> {
    const row = await this.getOwnConversion(id, userId);

    if (row.status !== 'COMPLETED') {
      throw failedPrecondition('Pages are not converted yet');
    }

    const details = await this.prisma.pdfDetail.findMany({
      where: {
        conversionId: id,
        OR: [{ isAdded: true }, { overall: { not: 'OK' } }],
      },
    });

    const boxes: AnnotateBox[] = [];
    for (const detail of details) {
      for (const box of toDetail(detail).boxes) {
        boxes.push({
          coord: box.coord,
          pageId: box.pageId,
          label: detail.outputKey,
        });
      }
    }

    const original = await this.s3.getObject(row.fileKey);
    const annotated = await this.annotator.drawBoxes(original, boxes);

    const key = `${pdfFolder(id)}annotated.pdf`;
    await this.s3.putObject(key, annotated, 'application/pdf');

    const baseName = row.originalName.replace(/\.pdf$/i, '');
    const url = await this.s3.getPresignedUrl(key, {
      downloadName: `${baseName}-checked.pdf`,
    });
    return { url };
  }
}
