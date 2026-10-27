import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { CreateJobDto } from './dto/create-job.dto.js';
import { UpdateItemDto } from './dto/update-job.dto.js';

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.job.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { shelves: true },
        },
      },
    });
  }

  async findOne(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: {
        shelves: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });
    if (!job) throw new NotFoundException('Job not found !');
    return job;
  }

  create(dto: CreateJobDto) {
    return this.prisma.job.create({
      data: {
        name: dto.name,
        description: dto.description,
      },
    });
  }

  async getEditorData(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      select: {
        shelves: {
          orderBy: { createdAt: 'asc' },
          take: 1,
          select: {
            images: {
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: {
                storageKey: true,
                width: true,
                height: true,
                items: {
                  orderBy: { createdAt: 'asc' },
                  select: {
                    id: true,
                    name: true,
                    shelfDigit: true,
                    bbox: true,
                    polygon: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!job) throw new NotFoundException('Job not found');

    const image = job.shelves[0]?.images[0];
    if (!image) throw new NotFoundException('This job has no image yet');

    return {
      image: {
        storageKey: image.storageKey,
        width: image.width,
        height: image.height,
      },
      items: image.items.map((item) => ({
        img_crop_id: item.id,
        name: item.name,
        shelf_digit: item.shelfDigit ?? '',
        bboxes: item.bbox,
        polygon: item.polygon ?? undefined,
      })),
    };
  }

  async updateItem(jobId: string, itemId: string, dto: UpdateItemDto) {
    const existing = await this.prisma.shelfItem.findFirst({
      where: { id: itemId, shelfImage: { shelf: { jobId } } },
      select: { id: true },
    });
    if (!existing) throw new NotFoundException('Item not found');

    const item = await this.prisma.shelfItem.update({
      where: { id: itemId },
      data: {
        ...(dto.name !== undefined && { name: dto.name }),
        ...(dto.shelf_digit !== undefined && { shelfDigit: dto.shelf_digit }),
        ...(dto.polygon !== undefined && {
          polygon: dto.polygon.map((p) => ({ x: p.x, y: p.y })),
        }),
      },
    });

    return {
      img_crop_id: item.id,
      name: item.name,
      shelf_digit: item.shelfDigit ?? '',
      bboxes: item.bbox,
      polygon: item.polygon ?? undefined,
    };
  }

  async remove(id: string) {
    const job = await this.prisma.job.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!job) throw new NotFoundException('Job not found');
    await this.prisma.job.delete({
      where: { id },
    });
    return {
      message: 'Job deleted successfully!',
      id,
    };
  }
}
