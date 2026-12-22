import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  OnModuleInit,
  Param,
  Patch,
  Post,
  Res,
  StreamableFile,
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import type { Response } from 'express';
import { firstValueFrom } from 'rxjs';

import type { JobServiceClient } from '../../../../proto/generated/image.js';
import { Roles } from '../auth/roles.decorator.js';
import { UserMetadata } from '../auth/user.decorator.js';
import { CreateJobDto } from './dto/create-job.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';
import { UpdateJobDto } from './dto/update-job.dto.js';

@Controller('jobs')
export class JobsController implements OnModuleInit {
  private jobService!: JobServiceClient;

  constructor(@Inject('IMAGE_PACKAGE') private readonly client: ClientGrpc) {}

  onModuleInit() {
    this.jobService = this.client.getService<JobServiceClient>('JobService');
  }

  @Get()
  async findAll(@UserMetadata() metadata: Metadata) {
    const { jobs } = await firstValueFrom(
      this.jobService.listJobs({}, metadata),
    );
    return jobs;
  }

  @Post()
  create(@Body() dto: CreateJobDto, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.jobService.createJob(dto, metadata));
  }

  @Get(':id')
  findOne(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.jobService.getJob({ id }, metadata));
  }

  @Get(':id/editor')
  getEditorData(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.jobService.getEditorData({ id }, metadata));
  }

  // Phuc vu anh ke qua Gateway (tu dong duoc AuthGuard toan cuc bao ve -> chan anonymous 401)
  @Get(':id/editor/image')
  async getEditorImage(
    @Param('id') id: string,
    @UserMetadata() metadata: Metadata,
    @Res({ passthrough: true }) res: Response,
  ) {
    const file = await firstValueFrom(
      this.jobService.getEditorImage({ id }, metadata),
    );

    res.set({
      'Content-Type': file.contentType,
      // Dung private de chi trinh duyet cua user da dang nhap duoc cache, cam proxy/CDN cache cong khai
      'Cache-Control': 'private, max-age=3600',
    });

    return new StreamableFile(file.data);
  }

  // Sửa sản phẩm / kệ (polygon, tên, số kệ): chỉ admin
  @Patch(':id/items/:itemId')
  @Roles(['admin'])
  updateItem(
    @Param('id') jobId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateItemDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.jobService.updateItem(
        {
          jobId,
          itemId,
          name: dto.name,
          shelfDigit: dto.shelfDigit,
          polygon: dto.polygon ?? [], // proto: không gửi polygon thì để []
        },
        metadata,
      ),
    );
  }

  // Sửa tên / mô tả job: chỉ admin
  @Patch(':id')
  @Roles(['admin'])
  update(
    @Param('id') id: string,
    @Body() dto: UpdateJobDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.jobService.updateJob(
        { id, name: dto.name, description: dto.description },
        metadata,
      ),
    );
  }

  // Xoá job: chỉ admin
  @Delete(':id')
  @Roles(['admin'])
  remove(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.jobService.deleteJob({ id }, metadata));
  }
}
