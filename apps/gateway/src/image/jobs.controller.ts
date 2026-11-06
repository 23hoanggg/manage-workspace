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
} from '@nestjs/common';
import type { ClientGrpc } from '@nestjs/microservices';
import type { Metadata } from '@grpc/grpc-js';
import { firstValueFrom } from 'rxjs';

import type { JobServiceClient } from '../../../../proto/generated/image.js';
import { UserMetadata } from '../auth/user.decorator.js';
import { CreateJobDto } from './dto/create-job.dto.js';
import { UpdateItemDto } from './dto/update-item.dto.js';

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

  @Patch(':id/items/:itemId')
  updateItem(
    @Param('id') jobId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateItemDto,
    @UserMetadata() metadata: Metadata,
  ) {
    return firstValueFrom(
      this.jobService.updateItem(
        { jobId, itemId, ...dto, polygon: dto.polygon ?? [] },
        metadata,
      ),
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string, @UserMetadata() metadata: Metadata) {
    return firstValueFrom(this.jobService.deleteJob({ id }, metadata));
  }
}
