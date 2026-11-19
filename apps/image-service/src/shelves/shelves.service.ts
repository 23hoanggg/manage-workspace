import { Injectable } from '@nestjs/common';
import type {
  DeleteShelfResponse,
  ListShelvesResponse,
  Shelf,
  UpdateShelfRequest,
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

  async update(request: UpdateShelfRequest): Promise<Shelf> {
    await this.findShelf(request.jobId, request.shelfId);
    const shelf = await this.prisma.shelf.update({
      where: { id: request.shelfId },
      data: { name: request.name },
    });
    return toShelf(shelf);
  }

  // Xoá kệ
  async remove(jobId: string, shelfId: string): Promise<DeleteShelfResponse> {
    await this.findShelf(jobId, shelfId);
    await this.prisma.shelf.delete({ where: { id: shelfId } });
    return { id: shelfId, message: 'Shelf deleted successfully!' };
  }

  private async findShelf(jobId: string, shelfId: string) {
    const shelf = await this.prisma.shelf.findFirst({
      where: { id: shelfId, jobId },
      select: { id: true },
    });
    if (!shelf) throw notFound('Shelf not found');
  }
}
