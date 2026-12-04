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
import type { RunpodOutput, RunpodPollJobData } from './runpod.types.js';

type PollJob = Job<RunpodPollJobData>;

const POLL_INTERVAL_MS = 5000;
const MAX_POLL_ATTEMPTS = 120; // 10 phut

// runpod_poll_queue
@Processor(QUEUE.RUNPOD_POLL)
export class RunpodPollProcessor extends WorkerHost {
  constructor(
    @InjectQueue(QUEUE.RUNPOD_POLL) private readonly runpodPollQueue: Queue,
    private readonly runpod: RunpodService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  // check job
  async process(job: PollJob): Promise<void> {
    const { file_id, runpodJobId } = job.data;
    let currentAttempt = 1;
    if (job.data.attempt >= 1) currentAttempt = job.data.attempt;

    const result = await this.runpod.status(runpodJobId);
    console.log(
      `[runpod_poll] file ${file_id}: ${result.status} (attempt ${currentAttempt}/${MAX_POLL_ATTEMPTS})`,
    );

    if (result.status === 'IN_QUEUE' || result.status === 'IN_PROGRESS') {
      if (currentAttempt >= MAX_POLL_ATTEMPTS) {
        await this.markFailed(file_id, 'RunPod job timed out');
        return;
      }

      const nextPollData: RunpodPollJobData = {
        file_id,
        runpodJobId,
        attempt: currentAttempt + 1,
      };
      await this.runpodPollQueue.add('poll-status', nextPollData, {
        delay: POLL_INTERVAL_MS,
        removeOnComplete: true,
      });
      return;
    }

    // FAILED / CANCELLED / TIMED_OUT, hoac khong co output
    if (result.status !== 'COMPLETED' || !('output' in result)) {
      await this.markFailed(file_id, `RunPod job ${result.status}`);
      return;
    }

    const output = result.output as RunpodOutput;

    const existing = await this.prisma.pdfConversion.findUnique({
      where: { id: file_id },
      select: { id: true },
    });
    if (!existing) {
      return;
    }

    const details = Object.entries(output.detail).map(
      ([outputKey, detail]) => ({
        outputKey,
        overall: detail.overall,
        text: detail.read_value.text,
        boxes: detail.read_value.box,
      }),
    );

    await this.prisma.pdfConversion.update({
      where: { id: file_id },
      data: {
        runpodJobStatus: 'COMPLETED',
        fileOverall: output.file_overall,
        outputResult: output,
        details: {
          deleteMany: { isAdded: false },
          create: details,
        },
      },
    });
  }

  private async markFailed(fileId: string, outputError: string): Promise<void> {
    await this.prisma.pdfConversion.updateMany({
      where: { id: fileId },
      data: {
        runpodJobStatus: 'FAILED',
        outputError,
      },
    });
  }

  @OnWorkerEvent('failed')
  async onFailed(job: PollJob, error: Error): Promise<void> {
    console.error(
      `[runpod_poll] file ${job.data.file_id}: check status failed: ${error.message}`,
    );

    if (!job.finishedOn) {
      return;
    }

    await this.markFailed(job.data.file_id, error.message);
  }
}
