// Presentation metadata for status/priority/HTTP codes. Tone maps to the Badge
// component palette; every status is also paired with a label + icon so it is
// never communicated by colour alone.

import type { TaskPriority, TaskStatus, Tone } from './types';

export interface StatusMeta {
  label: string;
  tone: Tone;
}

export const STATUS_META: Record<TaskStatus, StatusMeta> = {
  todo: { label: 'To do', tone: 'neutral' },
  in_progress: { label: 'In progress', tone: 'info' },
  done: { label: 'Done', tone: 'success' }
};

export const PRIORITY_META: Record<TaskPriority, StatusMeta> = {
  low: { label: 'Low', tone: 'neutral' },
  medium: { label: 'Medium', tone: 'warning' },
  high: { label: 'High', tone: 'danger' }
};

export const TASK_STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];
export const TASK_PRIORITIES: TaskPriority[] = ['low', 'medium', 'high'];

/** Icon paired with every status/priority so meaning is never colour-only. */
export const STATUS_ICON: Record<TaskStatus, string> = {
  todo: 'list',
  in_progress: 'clock',
  done: 'checkCircle'
};

export const PRIORITY_ICON: Record<TaskPriority, string> = {
  low: 'arrowDown',
  medium: 'minus',
  high: 'arrowUp'
};

export function httpTone(status: number | 'ERR'): Tone {
  if (status === 'ERR') return 'danger';
  if (status >= 200 && status < 300) return 'success';
  if (status >= 300 && status < 400) return 'info';
  if (status >= 400 && status < 500) return 'warning';
  return 'danger';
}

export function httpLabel(status: number | 'ERR'): string {
  return status === 'ERR' ? 'ERR' : String(status);
}

export type LatencyLevel = 'good' | 'warn' | 'bad';

export function latencyLevel(ms: number): LatencyLevel {
  if (ms < 300) return 'good';
  if (ms <= 800) return 'warn';
  return 'bad';
}

export function latencyLabel(ms: number): string {
  const level = latencyLevel(ms);
  return level === 'good' ? 'Fast' : level === 'warn' ? 'Acceptable' : 'Slow';
}

export function latencyTone(ms: number): Tone {
  const level = latencyLevel(ms);
  return level === 'good' ? 'success' : level === 'warn' ? 'warning' : 'danger';
}
