import { lazy, Suspense } from 'react';
import { Navigate, useRoutes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import DashboardLayout from '../layouts/DashboardLayout';
import AuthLayout from '../layouts/AuthLayout';

// ── Lazy-loaded pages (each becomes its own chunk) ──────────────────────────
const Login          = lazy(() => import('../pages/auth/Login'));
const RegisterMaster = lazy(() => import('../pages/auth/RegisterMaster'));
const Dashboard      = lazy(() => import('../pages/dashboard/Dashboard'));
const Incomes        = lazy(() => import('../pages/financials/Incomes'));
const Expenses       = lazy(() => import('../pages/financials/Expenses'));
const Investments    = lazy(() => import('../pages/financials/Investments'));
const Transactions   = lazy(() => import('../pages/financials/Transactions'));
const FarmUsers      = lazy(() => import('../pages/users/FarmUsers'));
const AdminUsers     = lazy(() => import('../pages/admin/AdminUsers'));
const AdminFarms     = lazy(() => import('../pages/admin/AdminFarms'));

// ── Shared loader (used by both Suspense and auth gate) ─────────────────────
const PageLoader = () => (
    <div className="flex h-screen items-center justify-center">
        <span className="text-muted-foreground">Loading...</span>
    </div>
);

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    if (loading) return <PageLoader />;
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to="/dashboard" replace />;
    }
    return children;
};

export default function AppRoutes() {
    const routes = useRoutes([
        {
            path: '/',
            element: <AuthLayout />,
            children: [
                { path: 'login',    element: <Login /> },
                { path: 'register', element: <RegisterMaster /> },
                { path: '/',        element: <Navigate to="/login" replace /> },
            ],
        },
        {
            path: '/',
            element: (
                <ProtectedRoute>
                    <DashboardLayout />
                </ProtectedRoute>
            ),
            children: [
                { path: 'dashboard',    element: <Dashboard /> },
                { path: 'incomes',      element: <Incomes /> },
                { path: 'expenses',     element: <Expenses /> },
                { path: 'transactions', element: <Transactions /> },
                {
                    path: 'investments',
                    element: (
                        <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}>
                            <Investments />
                        </ProtectedRoute>
                    ),
                },
                {
                    path: 'farm/users',
                    element: (
                        <ProtectedRoute allowedRoles={['MASTER']}>
                            <FarmUsers />
                        </ProtectedRoute>
                    ),
                },
                {
                    path: 'admin/users',
                    element: (
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                            <AdminUsers />
                        </ProtectedRoute>
                    ),
                },
                {
                    path: 'admin/farms',
                    element: (
                        <ProtectedRoute allowedRoles={['ADMIN']}>
                            <AdminFarms />
                        </ProtectedRoute>
                    ),
                },
            ],
        },
        { path: '*', element: <Navigate to="/dashboard" replace /> },
    ]);

    return <Suspense fallback={<PageLoader />}>{routes}</Suspense>;
}