import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';

function splitProductId(productId: string) {
  const [no, name] = productId.split('：');
  if (!name) return { no: null, name: productId };
  return { no: Number(no), name };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll() {
    const items = await this.prisma.shelfItem.findMany({
      select: { id: true, name: true, productId: true },
      orderBy: { createdAt: 'asc' },
    });

    return items.map((item) => {
      const parsed = item.productId
        ? splitProductId(item.productId)
        : { no: null, name: item.name };

      return { key: item.id, ...parsed };
    });
  }
}
