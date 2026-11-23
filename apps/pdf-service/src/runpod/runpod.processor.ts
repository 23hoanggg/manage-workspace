import {
  InjectQueue,
  OnWorkerEvent,
  Processor,
  WorkerHost,
} from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { QUEUE } from '../queues.js';
import { RunpodService } from './runpod.service.js';
import type { RunpodJobData, RunpodPollJobData } from './runpod.types.js';

type RunpodJob = Job<RunpodJobData>;

@Processor(QUEUE.RUNPOD)
export class RunpodProcessor extends WorkerHost {
  constructor(
    @InjectQueue(QUEUE.RUNPOD_POLL) private readonly pollQueue: Queue,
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

    const pollData: RunpodPollJobData = { file_id, runpodJobId };
    await this.pollQueue.add('poll-status', pollData, {
      delay: 5000,
      removeOnComplete: true,
    });
  }

  @OnWorkerEvent('failed')
  onFailed(job: RunpodJob, error: Error) {
    console.error(
      `[runpod_queue] file ${job.data.file_id}: send failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`,
    );
  }
}
