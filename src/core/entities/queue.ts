export type QueueStatus = "0" | "1" | "2";

export interface SimrsQueueRow {
  kd: number;
  type: string;
  noantrian: string;
  no_rkm_medis: string | null;
  postdate: string; // YYYY-MM-DD
  start_time: string; // HH:mm:ss
  end_time: string; // HH:mm:ss
  status: QueueStatus;
  loket: string;
}

export interface ActiveQueueItem {
  kd: number;
  type: string;
  noantrian: string;
  loket: string;
  postdate: string;
  start_time: string;
  end_time: string;
  status: QueueStatus;
  calledAt: string; // ISO string or time string
  callCount: number; // Dari event log
}

export interface WaitingQueueItem {
  kd: number;
  type: string;
  noantrian: string;
  postdate: string;
  start_time: string;
  status: "0";
}

export interface QueueSummary {
  waitingCount: number;
  activeQueue: ActiveQueueItem | null;
  todayCompletedCount: number;
  counterCode: string;
  date: string;
}

