import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from './database/prisma.service.js';
import { Roles } from './auth/roles.decorator.js';
import { CurrentUser } from './auth/user.decorator.js';
import type { User } from '../../proto/generated/auth.js';

@Controller('pdf')
export class PdfController {
  constructor(
    @InjectQueue('pdf_queue') private readonly pdfQueue: Queue,
    private readonly prisma: PrismaService,
  ) {}

  @Post('to-images')
  @Roles(['admin'])
  @UseInterceptors(
    FilesInterceptor('files', 10, {
      dest: 'storage/uploads',
      fileFilter: (_req, file, cb) => {
        if (file.mimetype !== 'application/pdf') {
          return cb(
            new BadRequestException(`${file.originalname} is not PDF`),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async convertToImages(
    @UploadedFiles() files: Express.Multer.File[],
    @CurrentUser() user: User,
  ) {
    if (!files?.length) throw new BadRequestException('khong co file');

    const conversions = await Promise.all(
      files.map((file) =>
        this.prisma.pdfConversion.create({
          data: {
            originalName: file.originalname,
            filePath: file.path,
            createdById: user.id,
          },
        }),
      ),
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

  @Get()
  findAll() {
    return this.prisma.pdfConversion.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const conversion = await this.prisma.pdfConversion.findUnique({
      where: { id },
      include: { pages: { orderBy: { pageNumber: 'asc' } } },
    });
    if (!conversion) throw new NotFoundException();
    return conversion;
  }
}
