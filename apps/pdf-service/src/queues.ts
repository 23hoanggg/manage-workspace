import type { RegisterQueueOptions } from '@nestjs/bullmq';

export const QUEUE = {
  PDF: 'pdf_queue',
  RUNPOD: 'runpod_queue',
  RUNPOD_POLL: 'runpod_poll_queue',
};

// queue pdf
const pdfQueue: RegisterQueueOptions = {
  name: QUEUE.PDF,
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 2000 } },
};

// queue runpod
const runpodQueue: RegisterQueueOptions = {
  name: QUEUE.RUNPOD,
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 50000 } },
};

// queue check runpod
const runpodPollQueue: RegisterQueueOptions = {
  name: QUEUE.RUNPOD_POLL,
  defaultJobOptions: {
    removeOnComplete: true,
    attempts: 3,
    backoff: { type: 'fixed', delay: 5000 },
  },
};

export const queues = [pdfQueue, runpodQueue, runpodPollQueue];
