import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateJobRequest,
  type JobIdRequest,
  type JobServiceController,
  JobServiceControllerMethods,
  type UpdateItemRequest,
  type UpdateJobRequest,
} from '../../../../proto/generated/image.js';
import { JobsService } from './jobs.service.js';

@Controller()
@JobServiceControllerMethods()
export class JobsController implements JobServiceController {
  constructor(private readonly jobsService: JobsService) {}

  listJobs() {
    return this.jobsService.findAll();
  }

  createJob(request: CreateJobRequest, metadata: Metadata) {
    const userId = metadata.get('user-id')[0] as string;
    return this.jobsService.create(request, userId);
  }

  getJob(request: JobIdRequest) {
    return this.jobsService.findOne(request.id);
  }

  getEditorData(request: JobIdRequest) {
    return this.jobsService.getEditorData(request.id);
  }

  getEditorImage(request: JobIdRequest) {
    return this.jobsService.getEditorImage(request.id);
  }

  updateItem(request: UpdateItemRequest) {
    return this.jobsService.updateItem(request);
  }

  updateJob(request: UpdateJobRequest) {
    return this.jobsService.update(request);
  }

  deleteJob(request: JobIdRequest) {
    return this.jobsService.remove(request.id);
  }
}
