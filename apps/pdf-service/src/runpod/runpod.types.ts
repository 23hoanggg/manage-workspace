// input runpod
export type RunpodJobData = {
  file_id: string;
  file_path: string;
};

//  runpod_poll_queue
export type RunpodPollJobData = {
  file_id: string;
  runpodJobId: string;
  attempt?: number;
};
