import { Controller } from '@nestjs/common';
import type { Metadata } from '@grpc/grpc-js';
import {
  type CreateJobRequest,
  type JobIdRequest,
  type JobServiceController,
  JobServiceControllerMethods,
  type UpdateItemRequest,
} from '../../../../proto/generated/image.js';
import { JobsService } from './jobs.service.js';

// [Bước 4] Nhận cuộc gọi gRPC từ gateway (thay cho @Get/@Post trước đây)
// Mỗi hàm = 1 rpc trong service JobService (proto/image.proto)
// Không kiểm tra đăng nhập/role: gateway đã làm ở bước 1, 2
@Controller()
@JobServiceControllerMethods()
export class JobsController implements JobServiceController {
  constructor(private readonly jobsService: JobsService) {}

  listJobs() {
    return this.jobsService.findAll();
  }

  createJob(request: CreateJobRequest, metadata: Metadata) {
    const userId = metadata.get('user-id')[0] as string; // ai tạo job (gateway gửi kèm)
    return this.jobsService.create(request, userId);
  }

  getJob(request: JobIdRequest) {
    return this.jobsService.findOne(request.id);
  }

  getEditorData(request: JobIdRequest) {
    return this.jobsService.getEditorData(request.id);
  }

  updateItem(request: UpdateItemRequest) {
    return this.jobsService.updateItem(request);
  }

  deleteJob(request: JobIdRequest) {
    return this.jobsService.remove(request.id);
  }
}
