import { Controller } from '@nestjs/common';
import {
  type ProductServiceController,
  ProductServiceControllerMethods,
} from '../../../../proto/generated/image.js';
import { ProductsService } from './products.service.js';

@Controller()
@ProductServiceControllerMethods()
export class ProductsController implements ProductServiceController {
  constructor(private readonly productService: ProductsService) {}

  listProducts() {
    return this.productService.findAll();
  }
}
