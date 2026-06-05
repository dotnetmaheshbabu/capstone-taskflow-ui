import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { getProjects, deleteProject } from '../../api/projects';
import { getUsers } from '../../api/users';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';
import type { ProjectStatus } from '../../types';
import { ProjectModal } from '../projects/ProjectModal';
import { ProjectCardSkeleton } from '../../components/common/Skeleton';

const STATUS_OPTIONS: { label: string; value: ProjectStatus | '' }[] = [
  { label: 'All Statuses', value: '' },
  { label: 'Active', value: 'Active' },
  { label: 'On Hold', value: 'OnHold' },
  { label: 'Completed', value: 'Completed' },
  { label: 'Cancelled', value: 'Cancelled' },
];

const STATUS_NUM: Record<string, number> = { Active: 0, OnHold: 1, Completed: 2, Cancelled: 3 };

const STATUS_BADGE: Record<string, string> = {
  Active: 'badge-green', OnHold: 'badge-yellow', Completed: 'badge-blue', Cancelled: 'badge-red',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const qc = useQueryClient();

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<ProjectStatus | ''>('');
  const [ownerId, setOwnerId] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editProject, setEditProject] = useState<any>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  const { data: projects = [], isLoading } = useQuery({
    queryKey: ['projects', search, status, ownerId],
    queryFn: () => getProjects({
      name: search || undefined,
      status: status ? STATUS_NUM[status] : undefined,
      // owner filter only sent for admins — backend enforces this too
      ownerId: user?.isAdmin && ownerId ? Number(ownerId) : undefined,
    }),
  });

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: getUsers,
    enabled: !!user?.isAdmin,
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['projects'] });
      qc.invalidateQueries({ queryKey: ['tasks'] });
      showToast('Project deleted');
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const activeCount = projects.filter(p => p.status === 'Active').length;
  const totalTasks = projects.reduce((s, p) => s + p.totalTasks, 0);
  const doneTasks = projects.reduce((s, p) => s + p.completedTasks, 0);

  return (
    <div className="page">
      {/* Confirm Delete */}
      {confirmDelete && (
        <div className="confirm-overlay">
          <div className="confirm-box">
            <h3>Delete Project</h3>
            <p>This will permanently delete the project and all its tasks. This cannot be undone.</p>
            <div className="confirm-actions">
              <button className="btn btn-outline" onClick={() => setConfirmDelete(null)}>Cancel</button>
              <button
                className="btn btn-danger"
                onClick={() => { deleteMutation.mutate(confirmDelete); setConfirmDelete(null); }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="page-header">
        <div>
          <h1>Project Dashboard</h1>
          <p>Welcome back, <strong>{user?.fullName}</strong></p>
        </div>
        {user?.isAdmin && (
          <button className="btn btn-primary" onClick={(e) => { e.stopPropagation(); setEditProject(null); setShowModal(true); }}>
            + New Project
          </button>
        )}
      </div>

      {/* Summary Stats */}
      {!isLoading && projects.length > 0 && (
        <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(140px,1fr))' }}>
          <div className="stat-card"><h3>{projects.length}</h3><p>Total Projects</p></div>
          <div className="stat-card"><h3>{activeCount}</h3><p>Active</p></div>
          <div className="stat-card"><h3>{totalTasks}</h3><p>Total Tasks</p></div>
          <div className="stat-card">
            <h3>{totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%</h3>
            <p>Completed</p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="filters" style={{ flexWrap: 'wrap' }}>
        <input
          className="search-input"
          placeholder="🔍 Search by name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select className="select" value={status} onChange={(e) => setStatus(e.target.value as any)}>
          {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        {user?.isAdmin && (
          <select className="select" value={ownerId} onChange={(e) => setOwnerId(e.target.value)}>
            <option value="">All Owners</option>
            {users.map((u) => <option key={u.id} value={u.id}>{u.fullName}</option>)}
          </select>
        )}
        {(search || status || ownerId) && (
          <button className="btn btn-outline btn-sm" onClick={() => { setSearch(''); setStatus(''); setOwnerId(''); }}>
            ✕ Clear Filters
          </button>
        )}
      </div>

      {/* Project Grid */}
      {isLoading ? (
        <div className="project-grid">
          {Array.from({ length: 6 }).map((_, i) => <ProjectCardSkeleton key={i} />)}
        </div>
      ) : projects.length === 0 ? (
        <div className="empty-state">
          <div style={{ fontSize: 48, marginBottom: 12 }}>📂</div>
          {user?.isAdmin ? (
            <p>No projects found. Create your first project using the button above.</p>
          ) : (search || status || ownerId) ? (
            <p>No projects match your filters.</p>
          ) : (
            <>
              <p style={{ fontWeight: 600, marginBottom: 8 }}>You haven't been assigned to any project yet.</p>
              <p style={{ color: 'var(--text-muted)', fontSize: 14 }}>
                Contact your Admin to get assigned to a project and start working on tasks.
              </p>
            </>
          )}
        </div>
      ) : (
        <div className="project-grid">
          {projects.map((p) => {
            const pct = p.totalTasks > 0 ? Math.round((p.completedTasks / p.totalTasks) * 100) : 0;
            return (
              <div key={p.id} className="project-card">
                <div className="project-card-header">
                  <h3>{p.name}</h3>
                  <span className={`badge ${STATUS_BADGE[p.status] ?? 'badge-gray'}`}>{p.status}</span>
                </div>
                <p className="project-desc">{p.description || <span style={{ color: 'var(--text-muted)', fontStyle: 'italic' }}>No description</span>}</p>
                <div className="project-meta">
                  <span>👤 {p.ownerName}</span>
                  <span>{p.completedTasks}/{p.totalTasks} tasks · {pct}%</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>
                <div className="project-actions">
                  <Link to={`/projects/${p.id}`} className="btn btn-sm btn-outline">View Board</Link>
                  {user?.isAdmin && (
                    <>
                      <button className="btn btn-sm btn-outline" onClick={(e) => { e.stopPropagation(); setEditProject(p); setShowModal(true); }}>Edit</button>
                      <button className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(p.id)}>Delete</button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <ProjectModal
          project={editProject}
          onClose={() => setShowModal(false)}
          onSuccess={() => {
        setShowModal(false);
        qc.invalidateQueries({ queryKey: ['projects'] });
      }}
        />
      )}
    </div>
  );
}
