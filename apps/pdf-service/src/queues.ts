import type { RegisterQueueOptions } from '@nestjs/bullmq';

// queue names, use these instead of typing strings
export const QUEUE = {
  PDF: 'pdf_queue', // convert pdf -> page images
  RUNPOD: 'runpod_queue', // send pdf to RunPod
  RUNPOD_POLL: 'runpod_poll_queue', // check RunPod status
} as const;

// pdf queue
const pdfQueue: RegisterQueueOptions = {
  name: QUEUE.PDF,
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 2000 } },
};

// runpod queue
const runpodQueue: RegisterQueueOptions = {
  name: QUEUE.RUNPOD,
  defaultJobOptions: { attempts: 3, backoff: { type: 'fixed', delay: 50000 } },
};

// runpod poll queue
const runpodPollQueue: RegisterQueueOptions = {
  name: QUEUE.RUNPOD_POLL,
  defaultJobOptions: {
    removeOnComplete: true,
    attempts: 3,
    backoff: { type: 'fixed', delay: 5000 },
  },
};

export const queues = [pdfQueue, runpodQueue, runpodPollQueue];
