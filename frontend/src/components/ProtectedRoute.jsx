import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f5f7fa] flex items-center justify-center">
        <div className="text-sm text-[#475569] font-medium">
          Loading IQAC Portal...
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const fallback =
      user.role === 'COORDINATOR' || user.role === 'ADMIN'
        ? '/coordinator/dashboard'
        : user.role === 'DEAN'
          ? '/dean/dashboard'
          : '/staff/dashboard';
    return <Navigate to={fallback} replace />;
  }

  return children;
}
