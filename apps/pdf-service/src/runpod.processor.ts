import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { RunpodService } from './runpod.service.js';
import { S3Service } from './s3.service.js';

type RunpodJob = Job<{
  fileId: string;
  key: string;
  runpodJobId?: string;
}>;

@Processor('runpod_queue')
export class RunpodProcessor extends WorkerHost {
  constructor(
    private readonly runpod: RunpodService,
    private readonly s3: S3Service,
  ) {
    super();
  }

  async process(job: RunpodJob) {
    const { fileId, key } = job.data;
    let { runpodJobId } = job.data;

    // send input
    if (!runpodJobId) {
      const fileUri = await this.s3.getPresignedUrl(key, {
        expiresIn: 60 * 60,
      });
      runpodJobId = await this.runpod.run(fileId, fileUri);
      await job.updateData({ ...job.data, runpodJobId });
    }

    // check status
    const result = await this.runpod.status(runpodJobId);
    console.log(`runpod file ${fileId}: ${result.status}`);
  }

  @OnWorkerEvent('active')
  onActive(job: RunpodJob) {
    console.log(`runpod file ${job.id} active`);
  }

  @OnWorkerEvent('completed')
  onCompleted(job: RunpodJob) {
    console.log(`runpod file ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: RunpodJob, error: Error) {
    console.log(`runpod file ${job.data.fileId} failed: ${error.message}`);
  }
}
