import { Controller } from '@nestjs/common';
import {
  type ListShelvesRequest,
  type ShelfServiceController,
  ShelfServiceControllerMethods,
} from '../../../../proto/generated/image.js';
import { ShelvesService } from './shelves.service.js';

@Controller()
@ShelfServiceControllerMethods()
export class ShelvesController implements ShelfServiceController {
  constructor(private readonly shelvesService: ShelvesService) {}

  listShelves(request: ListShelvesRequest) {
    return this.shelvesService.findByJobId(request.jobId);
  }
}
