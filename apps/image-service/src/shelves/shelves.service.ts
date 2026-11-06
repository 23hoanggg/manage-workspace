import { Injectable } from '@nestjs/common';
import type {
  ListShelvesResponse,
  Shelf,
} from '../../../../proto/generated/image.js';
import { PrismaService } from '../database/prisma.service.js';
import { notFound } from '../not-found.js';

// Dữ liệu DB → message Shelf trong proto
function toShelf(shelf: {
  id: string;
  name: string;
  status: string;
  jobId: string;
  createdAt: Date;
  updatedAt: Date;
}): Shelf {
  return {
    id: shelf.id,
    name: shelf.name,
    status: shelf.status,
    jobId: shelf.jobId,
    createdAt: shelf.createdAt.toISOString(),
    updatedAt: shelf.updatedAt.toISOString(),
  };
}

@Injectable()
export class ShelvesService {
  constructor(private readonly prisma: PrismaService) {}

  async findByJobId(jobId: string): Promise<ListShelvesResponse> {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true },
    });

    if (!job) {
      throw notFound(`Job với id "${jobId}" không tồn tại`);
    }

    const shelves = await this.prisma.shelf.findMany({
      where: { jobId },
      orderBy: { createdAt: 'desc' },
    });
    return { shelves: shelves.map(toShelf) };
  }
}
