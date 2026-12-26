import { Badge } from './Badge';
import { Icon } from './Icon';
import { STATUS_META, PRIORITY_META, STATUS_ICON, PRIORITY_ICON, httpTone, httpLabel } from '@/lib/status';
import type { TaskPriority, TaskStatus } from '@/lib/types';

export function StatusTag({ status }: { status: TaskStatus }) {
  const meta = STATUS_META[status];
  return (
    <Badge tone={meta.tone} icon={STATUS_ICON[status]}>
      {meta.label}
    </Badge>
  );
}

export function PriorityTag({ priority }: { priority: TaskPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <Badge tone={meta.tone} icon={PRIORITY_ICON[priority]}>
      {meta.label}
    </Badge>
  );
}

export function StatusDot({ status }: { status: 'online' | 'offline' | 'pending' }) {
  const map = {
    online: { tone: 'success' as const, icon: 'checkCircle', label: 'Online' },
    offline: { tone: 'danger' as const, icon: 'xCircle', label: 'Offline' },
    pending: { tone: 'neutral' as const, icon: 'clock', label: 'Checking' }
  };
  const meta = map[status];
  return (
    <Badge tone={meta.tone} icon={meta.icon}>
      {meta.label}
    </Badge>
  );
}

export function HttpTag({ status }: { status: number | 'ERR' }) {
  return (
    <Badge tone={httpTone(status)} mono icon={status === 'ERR' ? 'alertTriangle' : undefined}>
      {httpLabel(status)}
    </Badge>
  );
}

export function MethodTag({ method }: { method: string }) {
  return (
    <Badge tone="accent" mono icon="terminal">
      {method}
    </Badge>
  );
}

export function Tone({ icon, children }: { icon: string; children: React.ReactNode }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
      <Icon name={icon} size={14} />
      {children}
    </span>
  );
}
