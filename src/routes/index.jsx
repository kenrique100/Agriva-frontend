import { Navigate, useRoutes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import DashboardLayout from '../layouts/DashboardLayout';
import AuthLayout from '../layouts/AuthLayout';

import Login from '../pages/auth/Login';
import RegisterMaster from '../pages/auth/RegisterMaster';
import ForgotPassword from '../pages/auth/ForgotPassword';
import Dashboard from '../pages/dashboard/Dashboard';
import Incomes from '../pages/financials/Incomes';
import Expenses from '../pages/financials/Expenses';
import Investments from '../pages/financials/Investments';
import Transactions from '../pages/financials/Transactions';
import FarmUsers from '../pages/users/FarmUsers';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminFarms from '../pages/admin/AdminFarms';
import Templates from '../pages/templates/Templates';
import TermsOfService from '../pages/legal/TermsOfService';

// RENAMED: PrivacyPolicy → DataNotice (avoids ad-blocker keyword filters)
import DataNotice from '../pages/legal/DataNotice';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;
    return children;
};

export default function AppRoutes() {
    return useRoutes([
        {
            path: '/',
            element: <AuthLayout />,
            children: [
                { index: true, element: <Navigate to="/login" replace /> },
                { path: 'login', element: <Login /> },
                { path: 'forgot-password', element: <ForgotPassword /> },
            ],
        },

        { path: '/register', element: <RegisterMaster /> },
        { path: '/terms', element: <TermsOfService /> },
        // Route URL stays user-friendly — only the FILE was renamed
        { path: '/privacy', element: <DataNotice /> },

        {
            element: <ProtectedRoute><DashboardLayout /></ProtectedRoute>,
            children: [
                { path: '/dashboard', element: <Dashboard /> },
                { path: '/transactions', element: <Transactions /> },
                { path: '/incomes', element: <Incomes /> },
                { path: '/expenses', element: <Expenses /> },
                { path: '/investments', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><Investments /></ProtectedRoute> },
                { path: '/farm/users', element: <ProtectedRoute allowedRoles={['MASTER']}><FarmUsers /></ProtectedRoute> },
                { path: '/farm/templates', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><Templates /></ProtectedRoute> },
                { path: '/admin/users', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute> },
                { path: '/admin/farms', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminFarms /></ProtectedRoute> },
            ],
        },

        { path: '*', element: <Navigate to="/login" replace /> },
    ]);
}