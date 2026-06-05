import { useForm } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createUser, type CreateUserRequest } from '../../api/users';
import { extractErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';
import { Modal } from '../../components/common/Modal';

interface FormData extends CreateUserRequest {
  confirmPassword: string;
}

interface Props {
  onClose: () => void;
}

export function AddMemberModal({ onClose }: Props) {
  const qc = useQueryClient();
  const { showToast } = useToast();

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ defaultValues: { isAdmin: false } });

  const mutation = useMutation({
    mutationFn: ({ confirmPassword, ...data }: FormData) => createUser(data),
    onSuccess: (user) => {
      qc.invalidateQueries({ queryKey: ['users'] });
      showToast(`${user.fullName} added to the team`);
      onClose();
    },
    onError: (err: any) => showToast(extractErrorMessage(err), 'error'),
  });

  return (
    <Modal title="Add Team Member" onClose={onClose}>
      <form onSubmit={handleSubmit((d) => mutation.mutate(d))} className="modal-form">
        <div className="form-group">
          <label>Full Name *</label>
          <input
            {...register('fullName', { required: 'Full name is required' })}
            placeholder="Jane Smith"
            autoComplete="off"
          />
          {errors.fullName && <span className="error">{errors.fullName.message}</span>}
        </div>

        <div className="form-group">
          <label>Email *</label>
          <input
            type="email"
            {...register('email', { required: 'Email is required' })}
            placeholder="jane@example.com"
            autoComplete="off"
          />
          {errors.email && <span className="error">{errors.email.message}</span>}
        </div>

        <div className="form-group">
          <label>Password *</label>
          <input
            type="password"
            {...register('password', {
              required: 'Password is required',
              minLength: { value: 8, message: 'Minimum 8 characters' },
            })}
            placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
            autoComplete="new-password"
          />
          {errors.password && <span className="error">{errors.password.message}</span>}
        </div>

        <div className="form-group">
          <label>Confirm Password *</label>
          <input
            type="password"
            {...register('confirmPassword', {
              required: 'Please confirm the password',
              validate: (val) => val === watch('password') || 'Passwords do not match',
            })}
            placeholder="Re-enter password"
            autoComplete="new-password"
          />
          {errors.confirmPassword && <span className="error">{errors.confirmPassword.message}</span>}
        </div>

        <div className="form-group">
          <label className="checkbox-label">
            <input type="checkbox" {...register('isAdmin')} />
            <span>Grant Admin privileges</span>
          </label>
          <p className="field-hint">Admins can manage projects, tasks, and team members.</p>
        </div>

        <div className="modal-footer">
          <button type="button" onClick={onClose} className="btn btn-outline">Cancel</button>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting || mutation.isPending}>
            {mutation.isPending ? 'Adding...' : 'Add Member'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
