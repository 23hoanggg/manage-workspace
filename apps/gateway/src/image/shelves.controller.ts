import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Patch,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';
import type { ShelfServiceClient } from '../../../../proto/generated/image.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserMetadata } from '../auth/user.decorator.js';
import { UpdateShelfDto } from './dto/update-shelf.dto.js';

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

  // Đổi tên kệ: chỉ admin
  @Patch(':shelfId')
  @Roles(['admin'])
  update(
    @Param('jobId') jobId: string,
    @Param('shelfId') shelfId: string,
    @Body() dto: UpdateShelfDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.shelfService.updateShelf(
        { jobId, shelfId, name: dto.name },
        metadata,
      ),
    );
  }

  // Xoá kệ: chỉ admin
  @Delete(':shelfId')
  @Roles(['admin'])
  remove(
    @Param('jobId') jobId: string,
    @Param('shelfId') shelfId: string,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.shelfService.deleteShelf({ jobId, shelfId }, metadata),
    );
  }
}
