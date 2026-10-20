import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import agrivaLogo from '../assets/agriva_logo.png'; // Adjust extension if .svg

export default function AuthLayout() {
    const { user, loading } = useAuth();

    if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>;
    if (user) return <Navigate to="/dashboard" replace />;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
            <div className="sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center">
                <img
                    src={agrivaLogo}
                    alt="Agriva Logo"
                    className="h-40 w-auto object-contain mb-1"
                />
            </div>
            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-white py-8 px-4 shadow sm:rounded-xl sm:px-10 border border-gray-100">
                    <Outlet />
                </div>
            </div>
        </div>
    );
}