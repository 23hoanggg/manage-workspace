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

export type RunpodOutput = {
  file_overall: string; // OK / NG
  detail: Record<string, RunpodDetail>; // key
};

export type RunpodDetail = {
  overall: string; // OK / NG
  read_value: {
    text: string[];
    box: RunpodBox[];
  };
};

// box
export type RunpodBox = {
  coord: [number, number, number, number];
  page_id: number;
};
