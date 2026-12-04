// runpod_queue
export interface RunpodJobData {
  file_id: string;
  file_path: string;
}

// runpod_poll_queue
export interface RunpodPollJobData {
  file_id: string;
  runpodJobId: string;
  attempt: number;
}

// runpod output
export type RunpodOutput = {
  file_overall: string; // OK / NG
  detail: Record<string, RunpodDetail>;
};

export type RunpodDetail = {
  overall: string; // OK / NG
  read_value: {
    text: string[];
    box: RunpodBox[];
  };
};

export type RunpodBox = {
  coord: [number, number, number, number];
  page_id: number;
};
