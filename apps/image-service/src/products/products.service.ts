import { Injectable } from '@nestjs/common';
import type { ListProductsResponse } from '../../../../proto/generated/image.js';
import { PrismaService } from '../database/prisma.service.js';

function splitProductId(productId: string) {
  const [no, name] = productId.split('：');
  if (!name) return { no: undefined, name: productId };
  return { no: Number(no), name };
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(): Promise<ListProductsResponse> {
    const items = await this.prisma.shelfItem.findMany({
      select: { id: true, name: true, productId: true },
      orderBy: { createdAt: 'asc' },
    });

    const products = items.map((item) => {
      const parsed = item.productId
        ? splitProductId(item.productId)
        : { no: undefined, name: item.name };

      return { key: item.id, ...parsed };
    });
    return { products };
  }
}
