import { Controller, Get, Param } from '@nestjs/common';
import { ShelvesService } from './shelves.service.js';

@Controller('jobs/:jobId/shelves')
export class ShelvesController {
  constructor(private readonly shelvesService: ShelvesService) {}

  @Get()
  findByJobId(@Param('jobId') jobId: string) {
    return this.shelvesService.findByJobId(jobId);
  }
}
