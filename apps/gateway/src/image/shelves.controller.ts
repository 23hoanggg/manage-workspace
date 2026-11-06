import { Controller, Get, Inject, OnModuleInit, Param } from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';
import type { ShelfServiceClient } from '../../../../proto/generated/image.js';
import { UserMetadata } from '../auth/user.decorator.js';

@Controller('jobs/:jobId/shelves')
export class ShelvesController implements OnModuleInit {
  private shelfService!: ShelfServiceClient;

  constructor(@Inject('IMAGE_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.shelfService =
      this.client.getService<ShelfServiceClient>('ShelfService');
  }

  @Get()
  async findByJobId(
    @Param('jobId') jobId: string,
    @UserMetadata() metadata: Metadata,
  ) {
    const { shelves } = await firstValueFrom(
      this.shelfService.listShelves({ jobId }, metadata),
    );
    return shelves;
  }
}
