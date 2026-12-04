import { Injectable } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import runpodSdk, { type EndpointInputPayload } from 'runpod-sdk';
import { QUEUE } from '../queues.js';
import { removeBasePath } from '../storage/s3.service.js';
import type { RunpodJobData } from './runpod.types.js';

const runpod = runpodSdk(process.env.RUNPOD_API_KEY!, {
  baseUrl: process.env.RUNPOD_API_BASE_URL!,
});
const endpoint = runpod.endpoint(process.env.RUNPOD_ENDPOINT_IDS!)!;

@Injectable()
export class RunpodService {
  constructor(@InjectQueue(QUEUE.RUNPOD) private readonly runpodQueue: Queue) {}

  // add job to queue
  async analyze(files: { id: string; fileKey: string }[]): Promise<void> {
    await this.runpodQueue.addBulk(
      files.map((file) => {
        const data: RunpodJobData = {
          file_id: file.id,
          file_path: removeBasePath(file.fileKey),
        };
        return {
          name: 'analyze-pdf',
          data,
          opts: { jobId: file.id },
        };
      }),
    );
  }

  // delete pending job
  async cancel(conversionId: string): Promise<void> {
    await this.runpodQueue.remove(conversionId);
  }

  // send runpod job
  async run(filePath: string): Promise<string> {
    const requestData: EndpointInputPayload = {
      input: {
        file_path: filePath,
        document_type: '設備表',
        contract_type: '契約',
      },
    };

    console.log('[runpod] input:', requestData);
    const response = await endpoint.run(requestData);
    if (!response.id) {
      throw new Error('RunPod /run did not return a job id');
    }

    return response.id;
  }

  // trang thai job tren runpod
  status(runpodJobId: string) {
    return endpoint.status(runpodJobId);
  }

  // kiem tra endpoint runpod
  health() {
    return endpoint.health();
  }
}
