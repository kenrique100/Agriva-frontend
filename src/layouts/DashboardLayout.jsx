import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, TrendingUp, TrendingDown, Briefcase,
    ArrowRightLeft, Users, Building2, LogOut
} from 'lucide-react';

export default function DashboardLayout() {
    const { user, logout } = useAuth();
    const location = useLocation();

    const navigation = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard, roles: ['MASTER', 'SUB_USER', 'ADMIN'] },
        { name: 'Incomes', href: '/incomes', icon: TrendingUp, roles: ['MASTER', 'SUB_USER'] },
        { name: 'Expenses', href: '/expenses', icon: TrendingDown, roles: ['MASTER', 'SUB_USER'] },
        { name: 'Investments', href: '/investments', icon: Briefcase, roles: ['MASTER', 'ADMIN'] },
        { name: 'Transactions', href: '/transactions', icon: ArrowRightLeft, roles: ['MASTER', 'SUB_USER'] },
        { name: 'Farm Users', href: '/farm/users', icon: Users, roles: ['MASTER'] },
        { name: 'All Users', href: '/admin/users', icon: Users, roles: ['ADMIN'] },
        { name: 'All Farms', href: '/admin/farms', icon: Building2, roles: ['ADMIN'] },
    ];

    const allowedNav = navigation.filter(item => item.roles.includes(user?.role));

    return (
        <div className="flex h-screen bg-gray-50">
            <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
                <div className="h-16 flex items-center px-6 border-b border-gray-200">
                    <span className="text-xl font-bold text-primary-600">Agriva</span>
                </div>
                <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                    {allowedNav.map((item) => {
                        const isActive = location.pathname === item.href;
                        return (
                            <Link
                                key={item.name}
                                to={item.href}
                                className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                    isActive ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                }`}
                            >
                                <item.icon className={`mr-3 h-5 w-5 ${isActive ? 'text-primary-600' : 'text-gray-400'}`} />
                                {item.name}
                            </Link>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-gray-200">
                    <div className="flex items-center mb-4">
                        <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold">
                            {user?.email?.charAt(0).toUpperCase()}
                        </div>
                        <div className="ml-3">
                            <p className="text-sm font-medium text-gray-700 truncate">{user?.email}</p>
                            <p className="text-xs text-gray-500">{user?.role}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="w-full flex items-center px-4 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    >
                        <LogOut className="mr-3 h-5 w-5" />
                        Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8">
                    <h1 className="text-xl font-semibold text-gray-800">
                        {allowedNav.find(n => n.href === location.pathname)?.name || 'Overview'}
                    </h1>
                </header>
                <div className="flex-1 overflow-y-auto p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}