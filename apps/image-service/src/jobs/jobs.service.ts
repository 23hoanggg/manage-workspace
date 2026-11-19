import { Injectable } from '@nestjs/common';
import type {
  CreateJobRequest,
  DeleteJobResponse,
  EditorData,
  EditorItem,
  Job,
  ListJobsResponse,
  Point,
  UpdateItemRequest,
  UpdateJobRequest,
} from '../../../../proto/generated/image.js';
import { PrismaService } from '../database/prisma.service.js';
import { notFound } from '../not-found.js';

type JobRow = {
  id: string;
  name: string;
  description: string | null;
  status: string;
  createdAt: Date;
  updatedAt: Date;
};

// Dữ liệu DB → message Job trong proto (proto không có null, không có Date)
function toJob(job: JobRow, shelfCount = 0): Job {
  return {
    id: job.id,
    name: job.name,
    description: job.description ?? undefined,
    status: job.status,
    createdAt: job.createdAt.toISOString(),
    updatedAt: job.updatedAt.toISOString(),
    shelfCount,
  };
}

function toEditorItem(item: {
  id: string;
  name: string;
  shelfDigit: string | null;
  bbox: unknown;
  polygon: unknown;
}): EditorItem {
  return {
    id: item.id,
    name: item.name,
    shelfDigit: item.shelfDigit ?? '',
    bbox: (item.bbox as number[] | null) ?? [],
    polygon: (item.polygon as Point[] | null) ?? [],
  };
}

@Injectable()
export class JobsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ListJobsResponse> {
    const jobs = await this.prisma.job.findMany({
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { shelves: true } } },
    });
    return { jobs: jobs.map((job) => toJob(job, job._count.shelves)) };
  }

  async findOne(id: string): Promise<Job> {
    const job = await this.prisma.job.findUnique({
      where: { id },
      include: { _count: { select: { shelves: true } } },
    });
    if (!job) throw notFound('Job not found !');
    return toJob(job, job._count.shelves);
  }

  async create(request: CreateJobRequest, createdById?: string): Promise<Job> {
    const job = await this.prisma.job.create({
      data: {
        name: request.name,
        description: request.description,
        createdById,
      },
    });
    return toJob(job);
  }

  async getEditorData(id: string): Promise<EditorData> {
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

    if (!job) throw notFound('Job not found');

    const image = job.shelves[0]?.images[0];
    if (!image) throw notFound('This job has no image yet');

    return {
      image: {
        storageKey: image.storageKey,
        width: image.width,
        height: image.height,
      },
      items: image.items.map(toEditorItem),
    };
  }

  async updateItem(request: UpdateItemRequest): Promise<EditorItem> {
    const existing = await this.prisma.shelfItem.findFirst({
      where: {
        id: request.itemId,
        shelfImage: { shelf: { jobId: request.jobId } },
      },
      select: { id: true },
    });
    if (!existing) throw notFound('Item not found');

    const item = await this.prisma.shelfItem.update({
      where: { id: request.itemId },
      data: {
        ...(request.name !== undefined && { name: request.name }),
        ...(request.shelfDigit !== undefined && {
          shelfDigit: request.shelfDigit,
        }),
        // repeated rỗng = không gửi polygon
        ...(request.polygon.length > 0 && {
          polygon: request.polygon.map((p) => ({ x: p.x, y: p.y })),
        }),
      },
    });

    return toEditorItem(item);
  }

  // Sửa tên / mô tả job
  async update(request: UpdateJobRequest): Promise<Job> {
    const exists = await this.prisma.job.findUnique({
      where: { id: request.id },
      select: { id: true },
    });
    if (!exists) throw notFound('Job not found');

    const job = await this.prisma.job.update({
      where: { id: request.id },
      data: { name: request.name, description: request.description || null },
      include: { _count: { select: { shelves: true } } },
    });
    return toJob(job, job._count.shelves);
  }

  async remove(id: string): Promise<DeleteJobResponse> {
    const job = await this.prisma.job.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!job) throw notFound('Job not found');
    await this.prisma.job.delete({ where: { id } });
    return { id, message: 'Job deleted successfully!' };
  }
}
