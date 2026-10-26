import { Controller, Get } from '@nestjs/common';
import { ProductsService } from './products.service.js';
import { Roles } from '@thallesp/nestjs-better-auth';

@Controller('products')
export class ProductsController {
  constructor(private productService: ProductsService) {}

  @Get()
  findAll() {
    return this.productService.findAll();
  }
}
