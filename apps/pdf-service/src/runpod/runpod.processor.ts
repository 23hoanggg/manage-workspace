import {
  InjectQueue,
  OnWorkerEvent,
  Processor,
  WorkerHost,
} from '@nestjs/bullmq';
import { Job, Queue } from 'bullmq';
import { PrismaService } from '../database/prisma.service.js';
import { QUEUE } from '../queues.js';
import { RunpodService } from './runpod.service.js';
import type { RunpodJobData, RunpodPollJobData } from './runpod.types.js';

type RunpodJob = Job<RunpodJobData>;

const INITIAL_POLL_DELAY_MS = 5000;

// runpod_queue
@Processor(QUEUE.RUNPOD)
export class RunpodProcessor extends WorkerHost {
  constructor(
    @InjectQueue(QUEUE.RUNPOD_POLL) private readonly pollQueue: Queue,
    private readonly runpod: RunpodService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  // handle job
  async process(job: RunpodJob): Promise<void> {
    const { file_id, file_path } = job.data;

    const runpodJobId = await this.runpod.run(file_path);
    console.log(
      `[runpod_queue] file ${file_id}: submitted runpod job ${runpodJobId}`,
    );

    await this.prisma.pdfConversion.updateMany({
      where: { id: file_id },
      data: {
        runpodJobId,
        runpodJobStatus: 'PROCESSING',
      },
    });

    const pollData: RunpodPollJobData = {
      file_id,
      runpodJobId,
      attempt: 1,
    };

    await this.pollQueue.add('poll-status', pollData, {
      delay: INITIAL_POLL_DELAY_MS,
      removeOnComplete: true,
    });
  }

  @OnWorkerEvent('failed')
  async onFailed(job: RunpodJob, error: Error): Promise<void> {
    console.error(
      `[runpod_queue] file ${job.data.file_id}: send failed (attempt ${job.attemptsMade}/${job.opts.attempts}): ${error.message}`,
    );

    if (!job.finishedOn) {
      return;
    }

    await this.prisma.pdfConversion.updateMany({
      where: { id: job.data.file_id },
      data: { runpodJobStatus: 'FAILED', outputError: error.message },
    });
  }
}
