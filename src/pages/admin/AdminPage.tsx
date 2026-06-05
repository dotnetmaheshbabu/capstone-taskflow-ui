import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getUsers, toggleAdmin, deleteUser } from '../../api/users';
import { getProjects } from '../../api/projects';
import { getAllTasks, deleteTask } from '../../api/tasks';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { WorkItemStatus } from '../../types';
import { TableRowSkeleton } from '../../components/common/Skeleton';
import { AddMemberModal } from './AddMemberModal';

const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: 'All Statuses', value: '' },
  { label: 'To Do', value: 'ToDo' },
  { label: 'In Progress', value: 'InProgress' },
  { label: 'Review', value: 'Review' },
  { label: 'Done', value: 'Done' },
];

const STATUS_BADGE: Record<string, string> = {
  ToDo: 'badge-gray', InProgress: 'badge-yellow', Review: 'badge-purple', Done: 'badge-green',
};
const STATUS_LABEL: Record<string, string> = {
  ToDo: 'To Do', InProgress: 'In Progress', Review: 'Review', Done: 'Done',
};

export function AdminPage() {
  const { user: currentUser } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();
  const [activeTab, setActiveTab] = useState<'overview' | 'members' | 'tasks'>('overview');
  const [showAddMember, setShowAddMember] = useState(false);
  const [taskStatusFilter, setTaskStatusFilter] = useState('');
  const [taskAssigneeFilter, setTaskAssigneeFilter] = useState('');
  const [confirmAction, setConfirmAction] = useState<null | { label: string; onConfirm: () => void }>(null);

  const { data: users = [], isLoading: usersLoading } = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const { data: projects = [], isLoading: projectsLoading } = useQuery({ queryKey: ['projects'], queryFn: () => getProjects() });
  const { data: allTasks = [], isLoading: tasksLoading } = useQuery({
    queryKey: ['tasks', 'all', taskStatusFilter, taskAssigneeFilter],
    queryFn: () => getAllTasks({
      status: taskStatusFilter || undefined,
      assigneeId: taskAssigneeFilter ? Number(taskAssigneeFilter) : undefined,
    }),
    // Always load — don't wait for tab click
  });

  const toggleAdminMutation = useMutation({
    mutationFn: toggleAdmin,
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: ['users'] });
      showToast(`${updated.fullName} is now ${updated.isAdmin ? 'Admin' : 'User'}`);
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const deleteUserMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['users'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      showToast('Team member removed');
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const deleteTaskMutation = useMutation({
    mutationFn: deleteTask,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tasks'] });
      qc.invalidateQueries({ queryKey: ['projects'] });
      showToast('Task deleted');
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const totalTasks = projects.reduce((s, p) => s + p.totalTasks, 0);
  const completedTasks = projects.reduce((s, p) => s + p.completedTasks, 0);

  const handleToggleAdmin = (id: number, name: string, isCurrentlyAdmin: boolean) => {
    setConfirmAction({
      label: `${isCurrentlyAdmin ? 'Demote' : 'Promote'} ${name} to ${isCurrentlyAdmin ? 'User' : 'Admin'}?`,
      onConfirm: () => { toggleAdminMutation.mutate(id); setConfirmAction(null); },
    });
  };

  const handleDeleteTask = (id: number, title: string) => {
    setConfirmAction({
      label: `Delete task "${title}"? This cannot be undone.`,
      onConfirm: () => { deleteTaskMutation.mutate(id); setConfirmAction(null); },
    });
  };

  const handleDeleteUser = (id: number, name: string) => {
    setConfirmAction({
      label: `Remove "${name}" from the team? They must not own any projects.`,
      onConfirm: () => { deleteUserMutation.mutate(id); setConfirmAction(null); },
    });
  };

  return (
    <div className="page">
      {/* Confirm Dialog */}
      {confirmAction && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <h3>Confirm Action</h3>
            <p>{confirmAction.label}</p>
            <div className="confirm-actions">
              <button className="btn btn-outline" onClick={() => setConfirmAction(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={confirmAction.onConfirm}>Confirm</button>
            </div>
          </div>
        </div>
      )}

      <div className="page-header">
        <div>
          <h1>Admin Panel</h1>
          <p>Manage team members, tasks, and project oversight</p>
        </div>
      </div>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>{projects.length}</h3>
          <p>Total Projects</p>
        </div>
        <div className="stat-card">
          <h3>{projects.filter((p) => p.status === 'Active').length}</h3>
          <p>Active Projects</p>
        </div>
        <div className="stat-card">
          <h3>{users.length}</h3>
          <p>Team Members</p>
        </div>
        <div className="stat-card">
          <h3>{users.filter((u) => u.isAdmin).length}</h3>
          <p>Admins</p>
        </div>
        <div className="stat-card">
          <h3>{totalTasks}</h3>
          <p>Total Tasks</p>
        </div>
        <div className="stat-card">
          <h3>{totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0}%</h3>
          <p>Overall Completion</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tab-bar">
        {(['overview', 'members', 'tasks'] as const).map((tab) => (
          <button
            key={tab}
            className={`tab-btn ${activeTab === tab ? 'tab-active' : ''}`}
            onClick={() => setActiveTab(tab)}
          >
            {tab === 'overview' ? '📊 Project Overview' : tab === 'members' ? '👥 Team Members' : '✅ All Tasks'}
          </button>
        ))}
      </div>

      {/* Tab: Project Overview */}
      {activeTab === 'overview' && (
        <section className="admin-section">
          {projectsLoading ? (
            <table className="data-table"><tbody>{Array.from({length:4}).map((_,i) => <TableRowSkeleton key={i} cols={5}/>)}</tbody></table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Owner</th>
                  <th>Status</th>
                  <th>Tasks</th>
                  <th>Progress</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong><br /><small style={{ color: 'var(--text-muted)' }}>{p.description}</small></td>
                    <td>{p.ownerName}</td>
                    <td><span className={`badge ${p.status === 'Active' ? 'badge-green' : p.status === 'OnHold' ? 'badge-yellow' : 'badge-gray'}`}>{p.status}</span></td>
                    <td>{p.completedTasks}/{p.totalTasks}</td>
                    <td>
                      <div className="progress-bar" style={{ width: 120 }}>
                        <div className="progress-fill" style={{ width: p.totalTasks ? `${(p.completedTasks / p.totalTasks) * 100}%` : '0%' }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* Tab: Team Members */}
      {showAddMember && <AddMemberModal onClose={() => setShowAddMember(false)} />}

      {activeTab === 'members' && (
        <section className="admin-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <p className="section-hint" style={{ margin: 0 }}>
              Manage team access — promote to Admin or remove members.
            </p>
            <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); setShowAddMember(true); }}>
              + Add Member
            </button>
          </div>
          {usersLoading ? (
            <table className="data-table"><tbody>{Array.from({length:4}).map((_,i) => <TableRowSkeleton key={i} cols={5}/>)}</tbody></table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div className="avatar">{u.fullName.charAt(0).toUpperCase()}</div>
                        {u.fullName}
                        {u.id === currentUser?.userId && <span className="badge badge-blue">You</span>}
                      </div>
                    </td>
                    <td>{u.email}</td>
                    <td>
                      <span className={`badge ${u.isAdmin ? 'badge-purple' : 'badge-gray'}`}>
                        {u.isAdmin ? '🛡 Admin' : '👤 User'}
                      </span>
                    </td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      {u.id !== currentUser?.userId ? (
                        <div style={{ display: 'flex', gap: 8 }}>
                          <button
                            className={`btn btn-sm ${u.isAdmin ? 'btn-outline' : 'btn-primary'}`}
                            onClick={() => handleToggleAdmin(u.id, u.fullName, u.isAdmin)}
                            disabled={toggleAdminMutation.isPending}
                          >
                            {u.isAdmin ? 'Demote' : 'Promote'}
                          </button>
                          <button
                            className="btn btn-sm btn-danger"
                            onClick={() => handleDeleteUser(u.id, u.fullName)}
                            disabled={deleteUserMutation.isPending}
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>— (you)</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}

      {/* Tab: All Tasks */}
      {activeTab === 'tasks' && (
        <section className="admin-section">
          <div className="filters" style={{ marginBottom: 16 }}>
            <select className="select" value={taskStatusFilter} onChange={(e) => setTaskStatusFilter(e.target.value)}>
              {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select className="select" value={taskAssigneeFilter} onChange={(e) => setTaskAssigneeFilter(e.target.value)}>
              <option value="">All Members</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
            </select>
          </div>
          {tasksLoading ? (
            <table className="data-table"><tbody>{Array.from({length:5}).map((_,i) => <TableRowSkeleton key={i} cols={6}/>)}</tbody></table>
          ) : allTasks.length === 0 ? (
            <div className="empty-state">No tasks found for selected filters.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Project</th>
                  <th>Assignee</th>
                  <th>Status</th>
                  <th>Due Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {allTasks.map((t) => {
                  const overdue = t.dueDate && new Date(t.dueDate) < new Date() && t.status !== 'Done';
                  return (
                    <tr key={t.id}>
                      <td><strong>{t.title}</strong>{t.description && <><br /><small style={{ color: 'var(--text-muted)' }}>{t.description}</small></>}</td>
                      <td>{t.projectName}</td>
                      <td>{t.assigneeName ?? <span style={{ color: 'var(--text-muted)' }}>Unassigned</span>}</td>
                      <td><span className={`badge ${STATUS_BADGE[t.status]}`}>{STATUS_LABEL[t.status]}</span></td>
                      <td style={{ color: overdue ? 'var(--danger)' : 'inherit' }}>
                        {t.dueDate ? new Date(t.dueDate).toLocaleDateString() : '—'}
                        {overdue && <span className="badge badge-red" style={{ marginLeft: 6 }}>Overdue</span>}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDeleteTask(t.id, t.title)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
