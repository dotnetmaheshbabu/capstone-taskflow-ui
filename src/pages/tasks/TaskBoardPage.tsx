import { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTasksByProject, updateTaskStatus, createTask, updateTask, deleteTask } from '../../api/tasks';
import { getProjectById } from '../../api/projects';
import { getUsers } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';
import type { TaskItem, WorkItemStatus } from '../../types';
import { useForm } from 'react-hook-form';
import { KanbanCardSkeleton } from '../../components/common/Skeleton';
import { Modal } from '../../components/common/Modal';

const COLUMNS: { status: WorkItemStatus; label: string; color: string }[] = [
  { status: 'ToDo', label: 'To Do', color: '#6366f1' },
  { status: 'InProgress', label: 'In Progress', color: '#f59e0b' },
  { status: 'Review', label: 'Review', color: '#8b5cf6' },
  { status: 'Done', label: 'Done', color: '#10b981' },
];

const NEXT_STATUSES_USER: Record<WorkItemStatus, WorkItemStatus[]> = {
  ToDo: ['InProgress'],
  InProgress: ['Review'],
  Review: ['Done'],
  Done: [],            // users cannot reopen a completed task
};

const NEXT_STATUSES_ADMIN: Record<WorkItemStatus, WorkItemStatus[]> = {
  ToDo: ['InProgress'],
  InProgress: ['Review', 'ToDo'],
  Review: ['Done', 'InProgress'],
  Done: ['InProgress'], // admins can reopen
};

interface TaskFormData { title: string; description: string; assigneeId: string; dueDate: string; status: WorkItemStatus; }

export function TaskBoardPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const id = Number(projectId);
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editTask, setEditTask] = useState<TaskItem | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<TaskItem | null>(null);

  const { data: tasks = [], isLoading } = useQuery({ queryKey: ['tasks', 'project', id], queryFn: () => getTasksByProject(id) });
  const { data: project } = useQuery({ queryKey: ['project', id], queryFn: () => getProjectById(id) });
  const { data: users = [] } = useQuery({ queryKey: ['users'], queryFn: getUsers, enabled: !!user?.isAdmin });

  const invalidateAll = () => Promise.all([
    qc.invalidateQueries({ queryKey: ['tasks', 'project', id] }),
    qc.invalidateQueries({ queryKey: ['tasks', 'mine'] }),
    qc.invalidateQueries({ queryKey: ['tasks', 'all'] }),
    qc.invalidateQueries({ queryKey: ['projects'] }),
    qc.invalidateQueries({ queryKey: ['project', id] }),
  ]);

  const statusMutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: number; status: WorkItemStatus }) => updateTaskStatus(taskId, status),
    onSuccess: () => invalidateAll(),
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const createForm = useForm<TaskFormData>();
  const createMutation = useMutation({
    mutationFn: (data: TaskFormData) => createTask({
      title: data.title, description: data.description, projectId: id,
      assigneeId: data.assigneeId ? Number(data.assigneeId) : null,
      dueDate: data.dueDate || null,
    }),
    onSuccess: () => { invalidateAll(); createForm.reset(); setShowCreateForm(false); showToast('Task created'); },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const editForm = useForm<TaskFormData>();
  const editMutation = useMutation({
    mutationFn: (data: TaskFormData) => updateTask(editTask!.id, {
      title: data.title, description: data.description,
      assigneeId: data.assigneeId ? Number(data.assigneeId) : null,
      dueDate: data.dueDate || null,
      status: data.status,
    }),
    onSuccess: () => { invalidateAll(); setEditTask(null); showToast('Task updated'); },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const deleteMutation = useMutation({
    mutationFn: (taskId: number) => deleteTask(taskId),
    onSuccess: () => { invalidateAll(); setConfirmDelete(null); showToast('Task deleted'); },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const openEdit = (task: TaskItem) => {
    editForm.reset({
      title: task.title,
      description: task.description,
      assigneeId: task.assigneeId?.toString() ?? '',
      dueDate: task.dueDate ? task.dueDate.split('T')[0] : '',
      status: task.status,
    });
    setEditTask(task);
  };

  if (isLoading) return (
    <div className="page">
      <div className="page-header"><div><div style={{width:200,height:28,background:'#e2e8f0',borderRadius:6,marginBottom:8}} className="skeleton"/><div style={{width:120,height:16}} className="skeleton"/></div></div>
      <div className="kanban-board">
        {COLUMNS.map(c => (
          <div key={c.status} className="kanban-column">
            <div className="kanban-column-header" style={{ borderTopColor: c.color }}><h3>{c.label}</h3></div>
            <div className="kanban-cards">{Array.from({length:2}).map((_,i) => <KanbanCardSkeleton key={i}/>)}</div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className="page">
      {/* Confirm Delete Dialog */}
      {confirmDelete && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <h3>Delete Task</h3>
            <p>Delete "<strong>{confirmDelete.title}</strong>"? This cannot be undone.</p>
            <div className="confirm-actions">
              <button className="btn btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={() => deleteMutation.mutate(confirmDelete.id)} disabled={deleteMutation.isPending}>Delete</button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Task Modal */}
      {editTask && (
        <Modal title="Edit Task" onClose={() => setEditTask(null)}>
          <form onSubmit={editForm.handleSubmit((d) => editMutation.mutate(d))} className="modal-form">
            <div className="form-group">
              <label>Title *</label>
              <input {...editForm.register('title', { required: true })} autoComplete="off" />
            </div>
            <div className="form-group">
              <label>Description</label>
              <textarea {...editForm.register('description')} rows={2} />
            </div>
            <div className="form-group">
              <label>Status</label>
              <select {...editForm.register('status')}>
                {COLUMNS.map((c) => <option key={c.status} value={c.status}>{c.label}</option>)}
              </select>
            </div>
            {user?.isAdmin && (
              <div className="form-group">
                <label>Assignee</label>
                <select {...editForm.register('assigneeId')}>
                  <option value="">Unassigned</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" {...editForm.register('dueDate')} />
            </div>
            <div className="modal-footer">
              <button type="button" onClick={() => setEditTask(null)} className="btn btn-outline">Cancel</button>
              <button type="submit" className="btn btn-primary" disabled={editMutation.isPending}>
                {editMutation.isPending ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      <div className="page-header">
        <div>
          <h1>{project?.name ?? 'Task Board'}</h1>
          <p>{tasks.length} tasks · {tasks.filter(t => t.status === 'Done').length} completed</p>
        </div>
        {user?.isAdmin && (
          <button className="btn btn-primary" onClick={() => setShowCreateForm(!showCreateForm)}>
            {showCreateForm ? 'Cancel' : '+ Add Task'}
          </button>
        )}
      </div>

      {/* Create Task Form */}
      {showCreateForm && (
        <form onSubmit={createForm.handleSubmit((d) => createMutation.mutate(d))} className="card task-form-inline">
          <div className="form-row">
            <div className="form-group">
              <label>Title *</label>
              <input {...createForm.register('title', { required: true })} placeholder="Task title" />
            </div>
            <div className="form-group">
              <label>Description</label>
              <input {...createForm.register('description')} placeholder="Optional" />
            </div>
            {user?.isAdmin && (
              <div className="form-group">
                <label>Assign To</label>
                <select {...createForm.register('assigneeId')}>
                  <option value="">Unassigned</option>
                  {users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
                </select>
              </div>
            )}
            <div className="form-group">
              <label>Due Date</label>
              <input type="date" {...createForm.register('dueDate')} />
            </div>
            <div className="form-group" style={{ justifyContent: 'flex-end' }}>
              <label>&nbsp;</label>
              <button type="submit" className="btn btn-primary" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Adding...' : 'Add Task'}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Kanban Board */}
      <div className="kanban-board">
        {COLUMNS.map(({ status, label, color }) => (
          <div key={status} className="kanban-column">
            <div className="kanban-column-header" style={{ borderTopColor: color }}>
              <h3>{label}</h3>
              <span className="badge" style={{ background: color + '20', color }}>{tasks.filter(t => t.status === status).length}</span>
            </div>
            <div className="kanban-cards">
              {tasks.filter(t => t.status === status).map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  currentUserId={user?.userId ?? 0}
                  isAdmin={!!user?.isAdmin}
                  onStatusChange={(s) => statusMutation.mutate({ taskId: task.id, status: s })}
                  onEdit={() => openEdit(task)}
                  onDelete={() => setConfirmDelete(task)}
                />
              ))}
              {tasks.filter(t => t.status === status).length === 0 && (
                <div className="kanban-empty">No tasks</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function TaskCard({ task, currentUserId, isAdmin, onStatusChange, onEdit, onDelete }: {
  task: TaskItem;
  currentUserId: number;
  isAdmin: boolean;
  onStatusChange: (s: WorkItemStatus) => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const canUpdate = isAdmin || task.assigneeId === currentUserId;
  const overdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status !== 'Done';
  const nextStatuses = isAdmin ? NEXT_STATUSES_ADMIN[task.status] : NEXT_STATUSES_USER[task.status];

  return (
    <div className="kanban-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <p className="kanban-card-title">{task.title}</p>
        {isAdmin && (
          <div style={{ display: 'flex', gap: 4 }}>
            <button className="btn btn-xs btn-outline" onClick={(e) => { e.stopPropagation(); onEdit(); }} title="Edit">✎</button>
            <button className="btn btn-xs btn-danger" onClick={onDelete} title="Delete">✕</button>
          </div>
        )}
      </div>
      {task.description && <p className="kanban-card-desc">{task.description}</p>}
      {task.assigneeName && (
        <p className="kanban-card-meta" style={{ fontWeight: task.assigneeId === currentUserId ? 600 : 400 }}>
          {task.assigneeId === currentUserId ? '👤 You' : `👤 ${task.assigneeName}`}
        </p>
      )}
      {task.dueDate && (
        <p className="kanban-card-meta" style={{ color: overdue ? 'var(--danger)' : 'inherit' }}>
          📅 {new Date(task.dueDate).toLocaleDateString()}
          {overdue && ' ⚠ Overdue'}
        </p>
      )}
      {task.status === 'Done' && !isAdmin && (
        <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>✓ Completed</p>
      )}
      {canUpdate && nextStatuses.length > 0 && (
        <div className="kanban-card-actions">
          {nextStatuses.map((s) => (
            <button key={s} className="btn btn-xs btn-outline" onClick={() => onStatusChange(s)}>
              → {s === 'ToDo' ? 'To Do' : s === 'InProgress' ? 'In Progress' : s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
