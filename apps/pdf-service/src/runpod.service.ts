import { Injectable } from '@nestjs/common';
import runpodSdk, { type EndpointInputPayload } from 'runpod-sdk';

const runpod = runpodSdk(process.env.RUNPOD_API_KEY!, {
  baseUrl: process.env.RUNPOD_API_BASE_URL!,
});

const endpoint = runpod.endpoint(process.env.RUNPOD_ENDPOINT_IDS!)!;

@Injectable()
export class RunpodService {
  // send input
  async run(fileId: string, fileUri: string): Promise<string> {
    const requestData: EndpointInputPayload = {
      input: {
        file_id: fileId,
        file_uri: fileUri,
      },
    };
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
