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

  // analyze file runpod
  async analyze(files: { id: string; fileKey: string }[]) {
    await this.runpodQueue.addBulk(
      files.map((file) => {
        const data: RunpodJobData = {
          file_id: file.id,
          file_path: removeBasePath(file.fileKey),
        };
        return { name: 'analyze-pdf', data };
      }),
    );
  }

  // send input
  async run(file_path: string): Promise<string> {
    const requestData: EndpointInputPayload = {
      input: {
        file_path,
        document_type: '設備表',
        contract_type: '契約',
      },
    };
    console.log('[input]: ', requestData);
    const { id } = await endpoint.run(requestData);
    if (!id) throw new Error('RunPod /run failed');
    return id;
  }

  // check status
  status(runpodJobId: string) {
    return endpoint.status(runpodJobId);
  }

  health() {
    return endpoint.health();
  }
}
