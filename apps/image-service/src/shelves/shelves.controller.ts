import { Controller } from '@nestjs/common';
import {
  type ListShelvesRequest,
  type ShelfIdRequest,
  type ShelfServiceController,
  ShelfServiceControllerMethods,
  type UpdateShelfRequest,
} from '../../../../proto/generated/image.js';
import { ShelvesService } from './shelves.service.js';

@Controller()
@ShelfServiceControllerMethods()
export class ShelvesController implements ShelfServiceController {
  constructor(private readonly shelvesService: ShelvesService) {}

  listShelves(request: ListShelvesRequest) {
    return this.shelvesService.findByJobId(request.jobId);
  }

  updateShelf(request: UpdateShelfRequest) {
    return this.shelvesService.update(request);
  }

  deleteShelf(request: ShelfIdRequest) {
    return this.shelvesService.remove(request.jobId, request.shelfId);
  }
}
