import {
  InjectQueue,
  OnWorkerEvent,
  Processor,
  WorkerHost,
} from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { QUEUE } from '../queues.js';
import { RunpodService } from './runpod.service.js';
import type { RunpodPollJobData } from './runpod.types.js';

type PollJob = Job<RunpodPollJobData>;

const POLL_INTERVAL = 5000;
const MAX_ATTEMPTS = 100;

@Processor(QUEUE.RUNPOD_POLL)
export class RunpodPollProcessor extends WorkerHost {
  constructor(
    @InjectQueue(QUEUE.RUNPOD_POLL) private readonly runpodPollQueue: Queue,
    private readonly runpod: RunpodService,
  ) {
    super();
  }

  async process(job: PollJob) {
    const { file_id, runpodJobId } = job.data;
    const attempt = job.data.attempt ?? 1;

    const result = await this.runpod.status(runpodJobId);
    console.log(
      `[runpod_poll] file ${file_id}: check ${attempt} -> ${result.status}`,
    );

    if (result.status === 'COMPLETED') {
      console.log(`[runpod_poll] file ${file_id}: runpod done`);
      return;
    }

    if (result.status === 'FAILED') {
      console.error(`[runpod_poll] file ${file_id}: runpod job failed`);
      return;
    }

    if (attempt >= MAX_ATTEMPTS) {
      console.error(
        `[runpod_poll] file ${file_id}: stop checking after ${attempt} times`,
      );
      return;
    }

    const nextCheck: RunpodPollJobData = {
      file_id,
      runpodJobId,
      attempt: attempt + 1,
    };
    await this.runpodPollQueue.add('poll-status', nextCheck, {
      delay: POLL_INTERVAL,
      removeOnComplete: true,
    });
  }

  @OnWorkerEvent('failed')
  onFailed(job: PollJob, error: Error) {
    console.error(
      `[runpod_poll] file ${job.data.file_id}: check status failed: ${error.message}`,
    );
  }
}
