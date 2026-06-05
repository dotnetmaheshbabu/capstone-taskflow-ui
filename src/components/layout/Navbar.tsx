import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { logout } from '../../api/auth';

export function Navbar() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout().catch(() => {});
    signOut();
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <Link to="/dashboard">⚡ TaskFlow</Link>
      </div>
      <div className="navbar-links">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/tasks">My Tasks</Link>
        {user?.isAdmin && <Link to="/admin">Admin</Link>}
      </div>
      <div className="navbar-user">
        <span>{user?.fullName}</span>
        <button onClick={handleLogout} className="btn btn-outline">Logout</button>
      </div>
    </nav>
  );
}
