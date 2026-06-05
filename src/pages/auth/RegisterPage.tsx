import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { register as registerUser } from '../../api/auth';
import { extractErrorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { RegisterRequest } from '../../types';

interface FormData extends RegisterRequest { confirmPassword: string; }

export function RegisterPage() {
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<FormData>();
  const { signIn } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const onSubmit = async ({ confirmPassword, ...data }: FormData) => {
    try {
      const response = await registerUser(data);
      signIn(response);
      showToast('Account created! Welcome to TaskFlow.', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      showToast(extractErrorMessage(err), 'error');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>⚡ TaskFlow</h1>
        <h2>Create Account</h2>
        <form onSubmit={handleSubmit(onSubmit)} className="auth-form">
          <div className="form-group">
            <label>Full Name</label>
            <input {...register('fullName', { required: 'Full name is required' })} placeholder="John Doe" />
            {errors.fullName && <span className="error">{errors.fullName.message}</span>}
          </div>
          <div className="form-group">
            <label>Email</label>
            <input type="email" {...register('email', { required: 'Email is required' })} placeholder="you@example.com" />
            {errors.email && <span className="error">{errors.email.message}</span>}
          </div>
          <div className="form-group">
            <label>Password</label>
            <input
              type="password"
              {...register('password', { required: 'Required', minLength: { value: 8, message: 'Min 8 characters' } })}
              placeholder="Min 8 chars, 1 uppercase, 1 number, 1 symbol"
            />
            {errors.password && <span className="error">{errors.password.message}</span>}
          </div>
          <div className="form-group">
            <label>Confirm Password</label>
            <input
              type="password"
              {...register('confirmPassword', {
                required: 'Please confirm your password',
                validate: (val) => val === watch('password') || 'Passwords do not match',
              })}
              placeholder="••••••••"
            />
            {errors.confirmPassword && <span className="error">{errors.confirmPassword.message}</span>}
          </div>
          <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account...' : 'Create Account'}
          </button>
        </form>
        <p style={{ textAlign: 'center' }}>Already have an account? <Link to="/login">Sign In</Link></p>
      </div>
    </div>
  );
}
