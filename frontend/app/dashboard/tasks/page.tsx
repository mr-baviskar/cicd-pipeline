'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardBody, CardHead } from '@/components/ui/Card';
import { Button, buttonClass } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { Alert, EmptyState, SkeletonLine } from '@/components/ui/Feedback';
import { TextField, SelectField } from '@/components/ui/Field';
import { Drawer, Sheet, ConfirmDialog } from '@/components/ui/Overlays';
import { PriorityTag } from '@/components/ui/StatusTag';
import { TaskForm, type TaskFormValues } from '@/components/tasks/TaskForm';
import { useAuth } from '@/lib/providers/auth';
import { useToast } from '@/lib/providers/toast';
import { useTasks } from '@/hooks/useTasks';
import { sortTasks, completionPercent, hasActiveFilters } from '@/lib/tasks';
import { TASK_PRIORITIES, TASK_STATUSES, PRIORITY_META, STATUS_META, STATUS_ICON } from '@/lib/status';
import { fmtDate } from '@/lib/format';
import type { SortKey, Task, TaskPayload, TaskPriority, TaskStatus } from '@/lib/types';
import styles from './tasks.module.css';

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'created_desc', label: 'Newest first' },
  { value: 'created_asc', label: 'Oldest first' },
  { value: 'due_asc', label: 'Due date (soonest)' },
  { value: 'priority_desc', label: 'Priority (high to low)' },
  { value: 'title_asc', label: 'Title (A–Z)' }
];

function toPayload(values: TaskFormValues, mode: 'create' | 'edit'): TaskPayload {
  const base = { title: values.title, status: values.status, priority: values.priority };
  if (mode === 'create') {
    return {
      ...base,
      ...(values.description ? { description: values.description } : {}),
      ...(values.dueDate ? { dueDate: values.dueDate } : {})
    };
  }
  return { ...base, description: values.description || null, dueDate: values.dueDate || null };
}

function StatusSelect({
  task,
  disabled,
  onChange
}: {
  task: Task;
  disabled?: boolean;
  onChange: (id: string, status: TaskStatus) => void;
}) {
  const tone = STATUS_META[task.status].tone;
  return (
    <span className={`${styles.statusWrap} ${styles[`tone_${tone}`]}`}>
      <Icon name={STATUS_ICON[task.status]} size={13} />
      <select
        className={styles.statusSelect}
        value={task.status}
        disabled={disabled}
        aria-label={`Status for ${task.title}`}
        onChange={(e) => onChange(task.id, e.target.value as TaskStatus)}
      >
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </select>
    </span>
  );
}

export default function TasksPage() {
  const { isAuthenticated, hydrated } = useAuth();
  const { toast } = useToast();
  const ready = hydrated && isAuthenticated;
  const tasks = useTasks(ready);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<Task | null>(null);
  const [deleting, setDeleting] = useState<Task | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const sorted = useMemo(() => sortTasks(tasks.items, tasks.query.sort), [tasks.items, tasks.query.sort]);
  const progress = completionPercent(tasks.stats);
  const total = tasks.pagination?.total ?? 0;
  const totalPages = Math.max(1, tasks.pagination?.totalPages ?? 1);
  const filtered = hasActiveFilters(tasks.query);

  const openCreate = () => {
    setEditing(null);
    setDrawerOpen(true);
  };
  const openEdit = (task: Task) => {
    setEditing(task);
    setDrawerOpen(true);
  };

  const handleSubmit = async (values: TaskFormValues) => {
    const ok = editing
      ? await tasks.updateTask(editing.id, toPayload(values, 'edit'))
      : await tasks.createTask(toPayload(values, 'create'));
    if (ok) {
      toast(editing ? 'Task updated' : 'Task created', 'success');
      setDrawerOpen(false);
      setEditing(null);
    }
  };

  const handleStatus = async (id: string, status: TaskStatus) => {
    await tasks.updateStatus(id, status);
    toast('Status updated', 'success');
  };

  const confirmDelete = async () => {
    if (!deleting) return;
    setDeleteBusy(true);
    const ok = await tasks.deleteTask(deleting.id);
    setDeleteBusy(false);
    if (ok) {
      toast('Task deleted', 'success');
      setDeleting(null);
    }
  };

  const filterControls = (idPrefix: string) => (
    <div className={styles.filterGrid}>
      <SelectField
        id={`${idPrefix}-status`}
        label="Status"
        value={tasks.query.status}
        onChange={(e) => tasks.setQuery({ status: e.target.value as TaskStatus | '' })}
      >
        <option value="">All statuses</option>
        {TASK_STATUSES.map((s) => (
          <option key={s} value={s}>
            {STATUS_META[s].label}
          </option>
        ))}
      </SelectField>

      <SelectField
        id={`${idPrefix}-priority`}
        label="Priority"
        value={tasks.query.priority}
        onChange={(e) => tasks.setQuery({ priority: e.target.value as TaskPriority | '' })}
      >
        <option value="">All priorities</option>
        {TASK_PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {PRIORITY_META[p].label}
          </option>
        ))}
      </SelectField>

      <SelectField
        id={`${idPrefix}-sort`}
        label="Sort by"
        value={tasks.query.sort}
        onChange={(e) => tasks.setQuery({ sort: e.target.value as SortKey })}
      >
        {SORTS.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </SelectField>
    </div>
  );

  // Signed out — tasks require a session.
  if (hydrated && !isAuthenticated) {
    return (
      <>
        <PageHeader title="Tasks" subtitle="Create, filter and track your tasks." />
        <Card>
          <CardBody>
            <EmptyState
              icon="lock"
              title="Sign in to manage tasks"
              text="Tasks are scoped to your account. Log in or register to create and track tasks."
              action={
                <Link href="/login/" className={buttonClass({ variant: 'primary' })}>
                  <Icon name="logIn" size={16} />
                  Log in
                </Link>
              }
            />
          </CardBody>
        </Card>
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Tasks"
        subtitle="Create, filter and track your tasks."
        actions={
          <>
            <Button variant="secondary" onClick={tasks.reload} disabled={!ready}>
              <Icon name="refresh" size={16} />
              Reload
            </Button>
            <Button variant="primary" onClick={openCreate} disabled={!ready}>
              <Icon name="plus" size={16} />
              New task
            </Button>
          </>
        }
      />

      {tasks.error && (
        <Alert kind="error" className={styles.alertGap}>
          <span className={styles.alertBody}>
            {tasks.error}
            <Button size="sm" variant="secondary" onClick={tasks.reload}>
              Retry
            </Button>
          </span>
        </Alert>
      )}

      <Card>
        <CardHead
          title="Task list"
          icon={<Icon name="list" size={16} />}
          subtitle={tasks.pagination ? `${total} task${total === 1 ? '' : 's'}` : undefined}
        />
        <CardBody>
          {/* Toolbar — desktop */}
          <div className={styles.toolbar}>
            <div className={styles.searchField}>
              <TextField
                id="desktop-search"
                label="Search"
                type="search"
                placeholder="Search tasks…"
                value={tasks.query.search}
                onChange={(e) => tasks.setQuery({ search: e.target.value })}
              />
            </div>
            <div className={styles.toolbarFilters}>{filterControls('desktop')}</div>
          </div>

          {/* Toolbar — mobile */}
          <div className={styles.mobileBar}>
            <div className={styles.searchField}>
              <TextField
                id="mobile-search"
                label="Search"
                type="search"
                placeholder="Search tasks…"
                value={tasks.query.search}
                onChange={(e) => tasks.setQuery({ search: e.target.value })}
              />
            </div>
            <Button variant="secondary" onClick={() => setFiltersOpen(true)} className={styles.filtersBtn}>
              <Icon name="filter2" size={16} />
              Filters
              {filtered && <span className={styles.filterDot} aria-hidden="true" />}
            </Button>
          </div>

          {tasks.loading ? (
            <div className={styles.loadingList} aria-busy="true" aria-label="Loading tasks">
              {Array.from({ length: 4 }).map((_, i) => (
                <SkeletonLine key={i} width="100%" />
              ))}
            </div>
          ) : sorted.length ? (
            <>
              {/* Desktop table */}
              <div className={styles.desktopOnly}>
                <div className={styles.tableWrap}>
                  <table className={styles.table}>
                    <caption className="sr-only">Your tasks</caption>
                    <thead>
                      <tr>
                        <th scope="col">Title</th>
                        <th scope="col">Status</th>
                        <th scope="col">Priority</th>
                        <th scope="col">Due</th>
                        <th scope="col" className="sr-only">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {sorted.map((task) => (
                        <tr key={task.id}>
                          <td className={styles.titleCell}>
                            <button type="button" className={styles.titleBtn} onClick={() => openEdit(task)}>
                              {task.title}
                            </button>
                            {task.description && <p className={styles.desc}>{task.description}</p>}
                          </td>
                          <td>
                            <StatusSelect task={task} disabled={tasks.mutating} onChange={handleStatus} />
                          </td>
                          <td>
                            <PriorityTag priority={task.priority} />
                          </td>
                          <td className={styles.monoCell}>{fmtDate(task.dueDate)}</td>
                          <td>
                            <div className={styles.rowActions}>
                              <button
                                type="button"
                                className={styles.rowBtn}
                                onClick={() => openEdit(task)}
                                aria-label={`Edit ${task.title}`}
                              >
                                <Icon name="pencil" size={16} />
                              </button>
                              <button
                                type="button"
                                className={`${styles.rowBtn} ${styles.rowBtnDanger}`}
                                onClick={() => setDeleting(task)}
                                aria-label={`Delete ${task.title}`}
                              >
                                <Icon name="trash" size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile cards */}
              <ul className={styles.mobileOnly}>
                {sorted.map((task) => (
                  <li key={task.id} className={styles.taskCard}>
                    <div className={styles.taskCardHead}>
                      <button type="button" className={styles.titleBtn} onClick={() => openEdit(task)}>
                        {task.title}
                      </button>
                      <PriorityTag priority={task.priority} />
                    </div>
                    {task.description && <p className={styles.desc}>{task.description}</p>}
                    <div className={styles.taskCardMeta}>
                      <StatusSelect task={task} disabled={tasks.mutating} onChange={handleStatus} />
                      <span className={styles.due}>
                        <Icon name="clock" size={13} />
                        Due {fmtDate(task.dueDate)}
                      </span>
                    </div>
                    <div className={styles.taskCardActions}>
                      <Button size="sm" variant="secondary" onClick={() => openEdit(task)}>
                        <Icon name="pencil" size={15} />
                        Edit
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setDeleting(task)}>
                        <Icon name="trash" size={15} />
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <EmptyState
              icon={filtered ? 'search' : 'inbox'}
              title={filtered ? 'No tasks found' : 'No tasks yet'}
              text={filtered ? 'Try adjusting your search or filters.' : 'Create your first task to get started.'}
              action={
                filtered ? (
                  <Button variant="secondary" onClick={tasks.resetFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button variant="primary" onClick={openCreate}>
                    <Icon name="plus" size={16} />
                    New task
                  </Button>
                )
              }
            />
          )}

          {tasks.pagination && total > 0 && (
            <div className={styles.pagination}>
              <span className={styles.paginationInfo}>
                {total} task{total === 1 ? '' : 's'} · Page {tasks.query.page} of {totalPages}
              </span>
              <div className={styles.paginationControls}>
                <Button
                  size="sm"
                  variant="secondary"
                  icon
                  aria-label="Previous page"
                  disabled={tasks.query.page <= 1}
                  onClick={() => tasks.setQuery({ page: tasks.query.page - 1 })}
                >
                  <Icon name="chevronLeft" size={16} />
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  icon
                  aria-label="Next page"
                  disabled={tasks.query.page >= totalPages}
                  onClick={() => tasks.setQuery({ page: tasks.query.page + 1 })}
                >
                  <Icon name="chevronRight" size={16} />
                </Button>
              </div>
            </div>
          )}

          {tasks.stats && tasks.stats.total > 0 && (
            <div className={styles.progressWrap}>
              <div
                className={styles.progressTrack}
                role="progressbar"
                aria-label="Task completion"
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <span className={styles.progressBar} style={{ width: `${progress}%` }} />
              </div>
              <p className={styles.progressText}>
                {tasks.stats.total} tasks · {progress}% done · todo {tasks.stats.byStatus.todo}, in progress{' '}
                {tasks.stats.byStatus.in_progress}, done {tasks.stats.byStatus.done}
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      <Drawer
        open={drawerOpen}
        title={editing ? 'Edit task' : 'New task'}
        onClose={() => {
          setDrawerOpen(false);
          setEditing(null);
        }}
      >
        <TaskForm
          task={editing}
          busy={tasks.mutating}
          onSubmit={handleSubmit}
          onCancel={() => {
            setDrawerOpen(false);
            setEditing(null);
          }}
        />
      </Drawer>

      <Sheet open={filtersOpen} title="Filters" onClose={() => setFiltersOpen(false)}>
        {filterControls('sheet')}
        <div className={styles.sheetActions}>
          <Button variant="secondary" block onClick={tasks.resetFilters}>
            Reset
          </Button>
          <Button variant="primary" block onClick={() => setFiltersOpen(false)}>
            Done
          </Button>
        </div>
      </Sheet>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete task"
        text={deleting ? `Delete “${deleting.title}”? This action cannot be undone.` : ''}
        confirmLabel="Delete"
        busy={deleteBusy}
        onConfirm={confirmDelete}
        onCancel={() => setDeleting(null)}
      />
    </>
  );
}
