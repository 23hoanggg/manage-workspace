import { Controller, Get, Inject, OnModuleInit } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';
import type { ProductServiceClient } from '../../../../proto/generated/image.js';
import { UserMetadata } from '../auth/user.decorator.js';

@Controller('products')
export class ProductsController implements OnModuleInit {
  private productService!: ProductServiceClient;

  constructor(@Inject('IMAGE_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.productService =
      this.client.getService<ProductServiceClient>('ProductService');
  }

  @Get()
  async findAll(@UserMetadata() metadata: Metadata) {
    const { products } = await firstValueFrom(
      this.productService.listProducts({}, metadata),
    );
    return products;
  }
}
