'use client';

import { useEffect, useId, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { TextField, TextAreaField, SelectField, fieldStyles } from '@/components/ui/Field';
import { TASK_PRIORITIES, TASK_STATUSES, PRIORITY_META, STATUS_META } from '@/lib/status';
import type { Task, TaskPriority, TaskStatus } from '@/lib/types';

export interface TaskFormValues {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: string;
}

const EMPTY: TaskFormValues = {
  title: '',
  description: '',
  status: 'todo',
  priority: 'medium',
  dueDate: ''
};

function toValues(task: Task): TaskFormValues {
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    priority: task.priority,
    dueDate: task.dueDate ? task.dueDate.slice(0, 10) : ''
  };
}

export function TaskForm({
  task,
  busy,
  onSubmit,
  onCancel
}: {
  task: Task | null;
  busy: boolean;
  onSubmit: (values: TaskFormValues) => void;
  onCancel: () => void;
}) {
  const prefix = useId();
  const [values, setValues] = useState<TaskFormValues>(EMPTY);
  const [titleError, setTitleError] = useState<string | undefined>();

  useEffect(() => {
    setValues(task ? toValues(task) : EMPTY);
    setTitleError(undefined);
  }, [task]);

  const update = <K extends keyof TaskFormValues>(key: K, value: TaskFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!values.title.trim()) {
      setTitleError('Title is required.');
      return;
    }
    setTitleError(undefined);
    onSubmit({ ...values, title: values.title.trim(), description: values.description.trim() });
  };

  return (
    <form id={`${prefix}-form`} onSubmit={handleSubmit} noValidate>
      <TextField
        id={`${prefix}-title`}
        label="Title"
        required
        maxLength={200}
        placeholder="Ship the pipeline"
        value={values.title}
        error={titleError}
        onChange={(e) => update('title', e.target.value)}
      />

      <TextAreaField
        id={`${prefix}-desc`}
        label="Description"
        maxLength={2000}
        placeholder="Optional details…"
        value={values.description}
        onChange={(e) => update('description', e.target.value)}
      />

      <div className={fieldStyles.grid2}>
        <SelectField
          id={`${prefix}-status`}
          label="Status"
          value={values.status}
          onChange={(e) => update('status', e.target.value as TaskStatus)}
        >
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </SelectField>

        <SelectField
          id={`${prefix}-priority`}
          label="Priority"
          value={values.priority}
          onChange={(e) => update('priority', e.target.value as TaskPriority)}
        >
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_META[p].label}
            </option>
          ))}
        </SelectField>
      </div>

      <TextField
        id={`${prefix}-due`}
        label="Due date"
        type="date"
        value={values.dueDate}
        onChange={(e) => update('dueDate', e.target.value)}
      />

      <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
        <Button type="submit" variant="primary" loading={busy} block>
          {task ? 'Save changes' : 'Create task'}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
