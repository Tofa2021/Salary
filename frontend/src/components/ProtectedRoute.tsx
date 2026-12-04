import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/auth';
import { canRoleView } from '../hooks/usePermission';

export default function ProtectedRoute() {
    const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
    const initialized = useAuthStore((s) => s.initialized);
    const role = useAuthStore((s) => s.role);
    const location = useLocation();

    if (!initialized) {
        return null;
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" replace state={{ from: location.pathname }} />;
    }

    if (role && location.pathname !== '/' && !canRoleView(role, location.pathname)) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}
