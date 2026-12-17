import { Navigate, useRoutes } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

import DashboardLayout from '../layouts/DashboardLayout';
import AuthLayout from '../layouts/AuthLayout';

import Login from '../pages/auth/Login';
import RegisterMaster from '../pages/auth/RegisterMaster';
import ForgotPassword from '../pages/auth/ForgotPassword';
import ResetPassword from '../pages/auth/ResetPassword';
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
import Settings from '../pages/settings/Settings';

import PersonnelList from '../pages/personnel/PersonnelList';
import PersonnelProfile from '../pages/personnel/PersonnelProfile';
import TaskList from '../pages/personnel/TaskList';
import SalaryList from '../pages/personnel/SalaryList';

import CropCycles from '../pages/crops/CropCycles';
import Fields from '../pages/crops/Fields';
import CropCatalog from '../pages/crops/CropCatalog';
import CropCycleDetails from '../pages/crops/CropCycleDetails';
import Harvests from '../pages/crops/Harvests';

import StockOverview from '../pages/fishery/StockOverview';
import MortalityOverview from '../pages/fishery/MortalityOverview';
import TreatmentsOverview from '../pages/fishery/TreatmentsOverview';
import HarvestsOverview from '../pages/fishery/HarvestsOverview';
import NotFound from '../pages/NotFound';

// FEEDING HUB
import Ingredients from '../pages/feeding/Ingredients';
import Formulations from '../pages/feeding/Formulations';
import Productions from '../pages/feeding/Productions';
import Forecasts from '../pages/feeding/Forecasts';
import Feedings from '../pages/feeding/Feedings';
import FeedingLayout from '../layouts/FeedingLayout';
import FeedStore from '../pages/feeding/FeedStore';
import ForecastDetails from '../pages/feeding/ForecastDetails';
import FormulationDetails from '../pages/feeding/FormulationDetails';
import AiFormulationForecasts from '../pages/feeding/AiFormulationForecasts';
import AiFormulationForecastDetails from '../pages/feeding/AiFormulationForecastDetails';

import Ponds from '../pages/fishery/Ponds';
import PondDetail from '../pages/fishery/PondDetail';
import Equipment from '../pages/fishery/Equipment';
import CostBookings from '../pages/fishery/CostBookings';
import PoultryHouses from '../pages/poultry/PoultryHouses';
import PoultryHouseDetail from '../pages/poultry/PoultryHouseDetail';
import PoultryBatchDetail from '../pages/poultry/PoultryBatchDetail';
import ComingSoon from '../pages/shared/ComingSoon';



const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user, loading } = useAuth();
    if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/dashboard" replace />;
    return children;
};

const VIEW_ROLES = ['MASTER', 'SUB_USER', 'ADMIN'];

export default function AppRoutes() {
    return useRoutes([
        {
            path: '/',
            element: <AuthLayout />,
            children: [
                { index: true, element: <Navigate to="/login" replace /> },
                { path: 'login', element: <Login /> },
                { path: 'forgot-password', element: <ForgotPassword /> },
                { path: 'reset-password', element: <ResetPassword /> },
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
                { path: '/settings', element: <Settings /> },
                { path: '/help', element: <ComingSoon title="Help & Support" description="Our support team is building a dedicated help center for you." /> },

                { path: '/personnel', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><PersonnelList /></ProtectedRoute> },
                { path: '/personnel/me', element: <ProtectedRoute allowedRoles={['SUB_USER', 'MASTER', 'ADMIN']}><PersonnelProfile self /></ProtectedRoute> },
                { path: '/personnel/:id', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><PersonnelProfile /></ProtectedRoute> },
                { path: '/tasks', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><TaskList /></ProtectedRoute> },
                { path: '/salaries', element: <ProtectedRoute allowedRoles={['MASTER', 'SUB_USER', 'ADMIN']}><SalaryList /></ProtectedRoute> },

                { path: '/crops', element: <Navigate to="/crops/cycles" replace /> },
                { path: '/crops/cycles', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><CropCycles /></ProtectedRoute> },
                { path: '/crops/cycles/:id', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><CropCycleDetails /></ProtectedRoute> },
                { path: '/crops/fields', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Fields /></ProtectedRoute> },
                { path: '/crops/catalog', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><CropCatalog /></ProtectedRoute> },
                { path: '/crops/harvests', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Harvests /></ProtectedRoute> },

                { path: '/fishery/stock',      element: <ProtectedRoute allowedRoles={VIEW_ROLES}><StockOverview /></ProtectedRoute> },
                { path: '/fishery/mortality',  element: <ProtectedRoute allowedRoles={VIEW_ROLES}><MortalityOverview /></ProtectedRoute> },
                { path: '/fishery/treatments', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><TreatmentsOverview /></ProtectedRoute> },
                { path: '/fishery/harvests',   element: <ProtectedRoute allowedRoles={VIEW_ROLES}><HarvestsOverview /></ProtectedRoute> },

                // FEED MANAGEMENT — unified tabbed hub
                {
                    path: '/feeding',
                    element: <ProtectedRoute allowedRoles={VIEW_ROLES}><FeedingLayout /></ProtectedRoute>,
                    children: [
                        { index: true, element: <Navigate to="/feeding/ingredients" replace /> },
                        { path: 'ingredients',   element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Ingredients /></ProtectedRoute> },
                        { path: 'formulations',  element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Formulations /></ProtectedRoute> },
                        { path: 'productions',   element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Productions /></ProtectedRoute> },
                        { path: 'forecasts',     element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Forecasts /></ProtectedRoute> },
                        { path: 'ai-forecasts',  element: <ProtectedRoute allowedRoles={VIEW_ROLES}><AiFormulationForecasts /></ProtectedRoute> },
                        { path: 'feedstore',     element: <ProtectedRoute allowedRoles={VIEW_ROLES}><FeedStore /></ProtectedRoute> },
                    ],
                },
                { path: '/feeding/forecasts/:id',   element: <ProtectedRoute allowedRoles={VIEW_ROLES}><ForecastDetails /></ProtectedRoute> },
                { path: '/feeding/formulations/:id',element: <ProtectedRoute allowedRoles={VIEW_ROLES}><FormulationDetails /></ProtectedRoute> },
                { path: '/feeding/ai-forecasts/:id',element: <ProtectedRoute allowedRoles={VIEW_ROLES}><AiFormulationForecastDetails /></ProtectedRoute> },
                { path: '/feeding/feedings',        element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Feedings /></ProtectedRoute> },

                { path: '/fishery', element: <Navigate to="/fishery/ponds" replace /> },
                { path: '/fishery/ponds', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Ponds /></ProtectedRoute> },
                { path: '/fishery/ponds/:id', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><PondDetail /></ProtectedRoute> },
                { path: '/fishery/equipment', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><Equipment /></ProtectedRoute> },
                { path: '/fishery/cost-bookings', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><CostBookings /></ProtectedRoute> },

                { path: '/poultry', element: <Navigate to="/poultry/houses" replace /> },
                { path: '/poultry/houses', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><PoultryHouses /></ProtectedRoute> },
                { path: '/poultry/houses/:id', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><PoultryHouseDetail /></ProtectedRoute> },
                { path: '/poultry/batches/:id', element: <ProtectedRoute allowedRoles={VIEW_ROLES}><PoultryBatchDetail /></ProtectedRoute> },

                { path: '/farm/users', element: <ProtectedRoute allowedRoles={['MASTER']}><FarmUsers /></ProtectedRoute> },
                { path: '/farm/templates', element: <ProtectedRoute allowedRoles={['MASTER', 'ADMIN']}><Templates /></ProtectedRoute> },
                { path: '/admin/users', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminUsers /></ProtectedRoute> },
                { path: '/admin/farms', element: <ProtectedRoute allowedRoles={['ADMIN']}><AdminFarms /></ProtectedRoute> },
            ],
        },
        { path: '*', element: <NotFound /> },
    ]);
}