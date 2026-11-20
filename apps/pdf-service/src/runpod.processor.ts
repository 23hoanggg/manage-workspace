import {
  InjectQueue,
  OnWorkerEvent,
  Processor,
  WorkerHost,
} from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { RunpodService } from './runpod.service.js';

type RunpodJob = Job<{
  file_id: string;
  file_path: string;
}>;

@Processor('runpod_queue')
export class RunpodProcessor extends WorkerHost {
  constructor(
    @InjectQueue('runpod_poll_queue') private readonly pollQueue: Queue,
    private readonly runpod: RunpodService,
  ) {
    super();
  }

  async process(job: RunpodJob) {
    const { file_id, file_path } = job.data;

    const runpodJobId = await this.runpod.run(file_path);
    console.log(
      `[runpod_queue] file ${file_id}: =>  runpod job ${runpodJobId}`,
    );

    await this.pollQueue.add(
      'poll-status',
      { file_id, runpodJobId },
      { delay: 5000, removeOnComplete: true },
    );
  }

  @OnWorkerEvent('failed')
  onFailed(job: RunpodJob, error: Error) {
    console.error(
      `[runpod_queue] file ${job.data.file_id}: send failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`,
    );
  }
}
