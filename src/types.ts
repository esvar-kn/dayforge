export type TaskStatus = 'Not-Started' | 'In-Progress' | 'On-Hold' | 'Completed';
export type TaskType = 'repetitive' | 'custom';

export interface Task {
  id: string;
  title: string;
  type: TaskType;
  targetDate: string; // ISO Date String YYYY-MM-DD or 'daily'
  assignedTime: string | null; // e.g., "14:00", "30m"
  status: TaskStatus;
  createdAt: number;
  heading?: string;
  notes?: string;
}
