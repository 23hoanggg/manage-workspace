import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

@Injectable()
export class ShelvesService {
  constructor(private readonly prisma: PrismaService) {}

  async findByJobId(jobId: string) {
    const job = await this.prisma.job.findUnique({
      where: { id: jobId },
      select: { id: true },
    });

    if (!job) {
      throw new NotFoundException(`Job với id "${jobId}" không tồn tại`);
    }

    return this.prisma.shelf.findMany({
      where: { jobId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
