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

const POLL_INTERVAL = 5000;

@Processor(QUEUE.RUNPOD_POLL)
export class RunpodPollProcessor extends WorkerHost {
  constructor(
    @InjectQueue(QUEUE.RUNPOD_POLL) private readonly runpodPollQueue: Queue,
    private readonly runpod: RunpodService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: PollJob) {
    const { file_id, runpodJobId } = job.data;

    const result = await this.runpod.status(runpodJobId);
    console.log(`[runpod_poll] file ${file_id}: ${result.status}`);

    // check status
    if (result.status === 'IN_QUEUE' || result.status === 'IN_PROGRESS') {
      await this.runpodPollQueue.add('poll-status', job.data, {
        delay: POLL_INTERVAL,
      });
      return;
    }

    // check status
    if (result.status !== 'COMPLETED' || !('output' in result)) {
      await this.prisma.pdfConversion.updateMany({
        where: { id: file_id },
        data: {
          runpodJobStatus: 'FAILED',
          outputError: `RunPod job ${result.status}`,
        },
      });
      return;
    }

    // save db
    const output = result.output as RunpodOutput;
    await this.prisma.pdfConversion.update({
      where: { id: file_id },
      data: {
        runpodJobStatus: 'COMPLETED',
        fileOverall: output.file_overall,
        outputResult: output,
        details: {
          deleteMany: {},
          create: Object.entries(output.detail).map(([key, detail]) => ({
            outputKey: key,
            overall: detail.overall,
            text: detail.read_value.text,
            boxes: detail.read_value.box,
          })),
        },
      },
    });
  }

  @OnWorkerEvent('failed')
  async onFailed(job: PollJob, error: Error) {
    console.log(
      `[runpod_poll] file ${job.data.file_id}: check status failed: ${error.message}`,
    );
    if (!job.finishedOn) return;

    await this.prisma.pdfConversion.updateMany({
      where: { id: job.data.file_id },
      data: { runpodJobStatus: 'FAILED', outputError: error.message },
    });
  }
}
