import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMyTasks, updateTaskStatus } from '../../api/tasks';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';
import type { WorkItemStatus } from '../../types';
import { Link } from 'react-router-dom';
import { TaskRowSkeleton } from '../../components/common/Skeleton';

const STATUS_LABEL: Record<string, string> = {
  ToDo: 'To Do', InProgress: 'In Progress', Review: 'Review', Done: 'Done',
};
const STATUS_BADGE: Record<string, string> = {
  ToDo: 'badge-gray', InProgress: 'badge-yellow', Review: 'badge-purple', Done: 'badge-green',
};
const FILTER_OPTIONS = ['All', 'ToDo', 'InProgress', 'Review', 'Done'] as const;

function isOverdue(dueDate: string | null, status: string) {
  return dueDate && status !== 'Done' && new Date(dueDate) < new Date();
}

export function MyTasksPage() {
  const qc = useQueryClient();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<'All' | WorkItemStatus>('All');

  const { data: tasks = [], isLoading } = useQuery({
    queryKey: ['tasks', 'mine'],
    queryFn: getMyTasks,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: WorkItemStatus }) =>
      updateTaskStatus(id, status),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: ['tasks', 'mine'] });
      qc.invalidateQueries({ queryKey: ['tasks', 'project'] });
      qc.invalidateQueries({ queryKey: ['tasks', 'all'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      showToast(`Task moved to ${STATUS_LABEL[vars.status]}`);
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const filtered = filter === 'All' ? tasks : tasks.filter(t => t.status === filter);
  const overdueCount = tasks.filter(t => isOverdue(t.dueDate, t.status)).length;

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>My Tasks</h1>
          <p>
            {tasks.length} assigned
            {overdueCount > 0 && (
              <span className="badge badge-red" style={{ marginLeft: 10 }}>
                ⚠ {overdueCount} overdue
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Status Filter Tabs */}
      <div className="tab-bar">
        {FILTER_OPTIONS.map(f => (
          <button
            key={f}
            className={`tab-btn ${filter === f ? 'tab-active' : ''}`}
            onClick={() => setFilter(f as any)}
          >
            {f === 'All' ? `All (${tasks.length})` : `${STATUS_LABEL[f]} (${tasks.filter(t => t.status === f).length})`}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="task-list">
          {Array.from({ length: 4 }).map((_, i) => <TaskRowSkeleton key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 48, marginBottom: 12 }}>✅</div>
          {filter === 'All' ? (
            <>
              <p style={{ fontWeight: 600, marginBottom: 8 }}>No tasks assigned to you yet.</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                Contact your Admin to get tasks assigned to you.
              </p>
            </>
          ) : (
            <p>No <strong>{STATUS_LABEL[filter as string]}</strong> tasks assigned to you.</p>
          )}
        </div>
      ) : (
        <div className="task-list">
          {filtered.map((task) => {
            const overdue = isOverdue(task.dueDate, task.status);
            return (
              <div key={task.id} className={`task-item card ${overdue ? 'task-overdue' : ''}`}>
                <div className="task-item-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <h3>{task.title}</h3>
                    {overdue && <span className="badge badge-red">Overdue</span>}
                  </div>
                  <span className={`badge ${STATUS_BADGE[task.status]}`}>{STATUS_LABEL[task.status]}</span>
                </div>
                {task.description && <p className="task-desc">{task.description}</p>}
                <div className="task-meta">
                  <Link to={`/projects/${task.projectId}`}>📁 {task.projectName}</Link>
                  {task.dueDate && (
                    <span style={{ color: overdue ? 'var(--danger)' : 'inherit', fontWeight: overdue ? 600 : 400 }}>
                      📅 Due: {new Date(task.dueDate).toLocaleDateString()}
                    </span>
                  )}
                </div>
                {task.status !== 'Done' && (
                  <div className="task-actions">
                    {task.status === 'ToDo' && (
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: task.id, status: 'InProgress' })}
                      >
                        ▶ Start Task
                      </button>
                    )}
                    {task.status === 'InProgress' && (
                      <button
                        className="btn btn-sm btn-outline"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: task.id, status: 'Review' })}
                      >
                        📋 Submit for Review
                      </button>
                    )}
                    {task.status === 'Review' && (
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: task.id, status: 'Done' })}
                      >
                        ✓ Mark Done
                      </button>
                    )}
                  </div>
                )}
                {task.status === 'Done' && (
                  <p style={{ fontSize: 13, color: '#10b981', fontWeight: 500 }}>✓ Completed — task locked</p>
                )}
                {task.status === 'Done' && (
                  <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>✓ Completed</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
