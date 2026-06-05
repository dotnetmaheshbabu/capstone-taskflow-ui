import { useForm } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { createProject, updateProject } from '../../api/projects';
import { useToast } from '../../context/ToastContext';
import { extractErrorMessage } from '../../api/client';
import { Modal } from '../../components/common/Modal';
import type { Project } from '../../types';

const STATUS_OPTIONS = [
  { label: 'Active', value: 0 },
  { label: 'On Hold', value: 1 },
  { label: 'Completed', value: 2 },
  { label: 'Cancelled', value: 3 },
];

const STATUS_LABEL_TO_NUM: Record<string, number> = {
  Active: 0, OnHold: 1, Completed: 2, Cancelled: 3,
};

interface Props {
  project: Project | null;
  onClose: () => void;
  onSuccess: () => void;
}

interface FormData { name: string; description: string; status: number; }

export function ProjectModal({ project, onClose, onSuccess }: Props) {
  const { showToast } = useToast();

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<FormData>({
    defaultValues: {
      name: project?.name ?? '',
      description: project?.description ?? '',
      status: project ? STATUS_LABEL_TO_NUM[project.status] : 0,
    },
  });

  const createMutation = useMutation({
    mutationFn: createProject,
    onSuccess: () => { showToast('Project created successfully'); onSuccess(); },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const updateMutation = useMutation({
    mutationFn: (data: FormData) => updateProject(project!.id, data),
    onSuccess: () => { showToast('Project updated'); onSuccess(); },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  const onSubmit = (data: FormData) => {
    data.status = Number(data.status);
    project ? updateMutation.mutate(data) : createMutation.mutate(data);
  };

  return (
    <Modal title={project ? 'Edit Project' : 'New Project'} onClose={onClose}>
      <form onSubmit={handleSubmit(onSubmit)} className="modal-form">
        <div className="form-group">
          <label>Project Name *</label>
          <input
            {...register('name', { required: 'Name is required' })}
            placeholder="e.g. Website Redesign"
            autoComplete="off"
          />
          {errors.name && <span className="error">{errors.name.message}</span>}
        </div>
        <div className="form-group">
          <label>Description</label>
          <textarea {...register('description')} rows={3} placeholder="Describe the project..." />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select {...register('status')}>
            {STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div className="modal-footer">
          <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
          <button
            type="submit"
            className="btn btn-primary"
            disabled={isSubmitting || createMutation.isPending || updateMutation.isPending}
          >
            {(createMutation.isPending || updateMutation.isPending) ? 'Saving...' : project ? 'Save Changes' : 'Create Project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
