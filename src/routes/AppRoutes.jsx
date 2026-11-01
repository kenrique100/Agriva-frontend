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
import DataNotice from '../pages/legal/DataNotice';
import Settings from '../pages/settings/Settings';           // ← NEW

// Personnel / Tasks / Salaries
import PersonnelList from '../pages/personnel/PersonnelList';
import PersonnelProfile from '../pages/personnel/PersonnelProfile';
import TaskList from '../pages/personnel/TaskList';
import SalaryList from '../pages/personnel/SalaryList';

// Crop Management (Split into 3 separate pages)
import CropCycles from '../pages/crops/CropCycles';
import Fields from '../pages/crops/Fields';
import CropCatalog from '../pages/crops/CropCatalog';
import CropCycleDetails from '../pages/crops/CropCycleDetails';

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
        { path: '/privacy', element: <DataNotice /> },
        {
            element: <ProtectedRoute><DashboardLayout /></ProtectedRoute>,
            children: [
                { path: '/dashboard', element: <Dashboard /> },
                { path: '/transactions', element: <Transactions /> },
                { path: '/incomes', element: <Incomes /> },
                { path: '/expenses', element: <Expenses /> },
                { path: '/investments', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><Investments /></ProtectedRoute> },

                // Settings — every authenticated role
                { path: '/settings', element: <Settings /> },

                // Personnel / Tasks / Salaries
                { path: '/personnel', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><PersonnelList /></ProtectedRoute> },
                { path: '/personnel/me', element: <ProtectedRoute allowedRoles={['SUB_USER', 'MASTER', 'ADMIN']}><PersonnelProfile self /></ProtectedRoute> },
                { path: '/personnel/:id', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><PersonnelProfile /></ProtectedRoute> },
                { path: '/tasks', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><TaskList /></ProtectedRoute> },
                { path: '/salaries', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><SalaryList /></ProtectedRoute> },

                // Crop Management
                { path: '/crops', element: <Navigate to="/crops/cycles" replace /> },
                { path: '/crops/cycles', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><CropCycles /></ProtectedRoute> },
                { path: '/crops/fields', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><Fields /></ProtectedRoute> },
                { path: '/crops/catalog', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><CropCatalog /></ProtectedRoute> },
                { path: '/crops/cycles/:id', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><CropCycleDetails /></ProtectedRoute> },

                // Farm management
                { path: '/farm/users', element: <ProtectedRoute allowedRoles={['MASTER']}><FarmUsers /></ProtectedRoute> },
                { path: '/farm/templates', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><Templates /></ProtectedRoute> },

                // Admin
                { path: '/admin/users', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute> },
                { path: '/admin/farms', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminFarms /></ProtectedRoute> },
            ],
        },
        { path: '*', element: <Navigate to="/login" replace /> },
    ]);
}