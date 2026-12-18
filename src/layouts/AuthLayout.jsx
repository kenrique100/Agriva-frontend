
import { Outlet, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    Wallet,
    Sprout,
    ShieldCheck,
    Users
} from 'lucide-react';

import agrivaLogo from '../assets/agriva_emblem.png';
import vineyardBackground from '../assets/vineyard-france.jpg';

export default function AuthLayout() {
    const { user, loading } = useAuth();

    if (loading) {
        return (
            <div className="flex h-screen items-center justify-center">
                Loading...
            </div>
        );
    }

    if (user) {
        return <Navigate to="/dashboard" replace />;
    }

    return (
        <div className="min-h-screen flex bg-[#f8faf8]">

            {/* Left Panel - Branding with Vineyard Background (Hidden on mobile) */}
            <div
                className="hidden lg:flex lg:w-[45%] text-white p-12 flex-col justify-center relative overflow-hidden bg-cover bg-center"
                style={{
                    backgroundImage: `linear-gradient(rgba(13, 95, 59, 0.82), rgba(13, 95, 59, 0.88)), url(${vineyardBackground})`
                }}
            >

                {/* Background decorative circles */}
                <div className="absolute top-0 left-0 w-96 h-96 bg-white/5 rounded-full -translate-x-1/2 -translate-y-1/2" />

                <div className="absolute bottom-0 right-0 w-96 h-96 bg-white/5 rounded-full translate-x-1/3 translate-y-1/3" />

                <div className="relative z-10 max-w-md">

                    <h1 className="text-4xl font-bold leading-tight mb-4">
                        Run your whole farm from one place.
                    </h1>

                    <p className="text-primary-100 mb-10 text-lg">
                        Money, crops, fish, poultry, feed and your team —
                        together in one workspace.
                    </p>

                    {/* Features */}
                    <div className="space-y-6">

                        <div className="flex items-center gap-4">
                            <div className="bg-white/10 p-2 rounded-lg">
                                <Wallet size={20} />
                            </div>
                            <span className="font-medium">
                                Income, expenses and investments
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="bg-white/10 p-2 rounded-lg">
                                <Sprout size={20} />
                            </div>
                            <span className="font-medium">
                                Crops, fishery and poultry
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="bg-white/10 p-2 rounded-lg">
                                <ShieldCheck size={20} />
                            </div>
                            <span className="font-medium">
                                Feed formulation and production
                            </span>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="bg-white/10 p-2 rounded-lg">
                                <Users size={20} />
                            </div>
                            <span className="font-medium">
                                Personnel, tasks and payroll
                            </span>
                        </div>

                    </div>
                </div>
            </div>

            {/* Right Panel - Authentication Forms */}
            <div className="flex-1 flex flex-col justify-center py-6 px-3 sm:py-10 sm:px-6 lg:px-8">

                <div className="sm:mx-auto sm:w-full sm:max-w-md">

                    {/* Agriva Emblem and Name */}
                    <div className="flex items-center justify-center gap-3 mb-8">

                        <img
                            src={agrivaLogo}
                            alt="Agriva Emblem"
                            className="w-16 h-16 sm:w-20 sm:h-20 object-contain"
                        />

                        <span className="text-3xl font-bold tracking-tight text-[#0D5F3B]">
                            Agriva
                        </span>

                    </div>

                    {/* Form Card */}
                    <div className="bg-white py-6 px-4 shadow-xl shadow-gray-200/50 rounded-2xl sm:py-8 sm:px-8 lg:px-10 border border-gray-100">
                        <Outlet />
                    </div>

                </div>
            </div>

        </div>
    );
}
