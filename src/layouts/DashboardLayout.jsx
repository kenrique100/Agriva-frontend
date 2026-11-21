import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useFeatureFlags } from '../context/FeatureFlagContext';
import {
    LayoutDashboard, ArrowRightLeft, TrendingUp, TrendingDown, Briefcase,
    Sprout, Fish, Egg, Utensils, Users, ClipboardList, Wallet, UserCog,
    Search, ChevronDown, HelpCircle, LogOut, Menu, X, Home, MoreHorizontal,
} from 'lucide-react';
import agrivaEmblem from '../assets/agriva_emblem.png';

const SIDEBAR_LINKS = [
    {
        section: 'OVERVIEW',
        items: [
            { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
        ]
    },
    {
        section: 'FINANCE',
        items: [
            { name: 'Transactions', path: '/transactions', icon: ArrowRightLeft },
            { name: 'Income', path: '/incomes', icon: TrendingUp },
            { name: 'Expenses', path: '/expenses', icon: TrendingDown },
            { name: 'Investments', path: '/investments', icon: Briefcase, roles: ['MASTER', 'ADMIN'] },
        ]
    },
    {
        section: 'FARM',
        items: [
            { name: 'Crops', path: '/crops/cycles', icon: Sprout },
            { name: 'Fishery', path: '/fishery/ponds', icon: Fish, flag: 'fishery' },
            { name: 'Poultry', path: '/poultry/houses', icon: Egg, flag: 'poultry' },
            { name: 'Feeding', path: '/feeding/ingredients', icon: Utensils, flag: 'feeding' },
        ]
    },
    {
        section: 'TEAM',
        items: [
            { name: 'Personnel', path: '/personnel', icon: Users, roles: ['MASTER', 'SUB_USER', 'ADMIN'] },
            { name: 'Tasks', path: '/tasks', icon: ClipboardList, roles: ['MASTER', 'SUB_USER', 'ADMIN'] },
            { name: 'Payroll', path: '/salaries', icon: Wallet, roles: ['MASTER', 'SUB_USER', 'ADMIN'] },
        ]
    },
    {
        section: 'ACCOUNT',
        items: [
            { name: 'Profile & Team', path: '/personnel/me', icon: UserCog, roles: ['SUB_USER', 'MASTER', 'ADMIN'] },
        ]
    }
];

export default function DashboardLayout() {
    const { user, logout } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const location = useLocation();
    const navigate = useNavigate();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false); // Kept for mobile top bar, though bottom nav is primary
    const [searchQuery, setSearchQuery] = useState('');

    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const isSubUser = user?.role === 'SUB_USER';

    // Close mobile menu on route change
    useEffect(() => {
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/');

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const renderSidebarLinks = () => {
        return SIDEBAR_LINKS.map((group) => {
            // Check if the current user has permission to see *any* item in this section
            const visibleItems = group.items.filter(item => {
                if (item.roles && !item.roles.includes(user?.role)) return false;
                if (item.flag && !isEnabled(item.flag)) return false;
                return true;
            });

            if (visibleItems.length === 0) return null;

            return (
                <div key={group.section} className="mb-6">
                    <p className="px-4 text-[10px] font-bold text-white/40 uppercase tracking-widest mb-2">
                        {group.section}
                    </p>
                    <div className="space-y-1">
                        {visibleItems.map((item) => {
                            const active = isActive(item.path);
                            return (
                                <Link
                                    key={item.name}
                                    to={item.path}
                                    className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                                        active
                                            ? 'bg-white text-[#0B4E2E]'
                                            : 'text-white/70 hover:bg-white/10 hover:text-white'
                                    }`}
                                >
                                    <item.icon className="h-5 w-5 shrink-0" />
                                    {item.name}
                                </Link>
                            );
                        })}
                    </div>
                </div>
            );
        });
    };

    const renderBottomNav = () => {
        const tabs = [
            { name: 'Overview', path: '/dashboard', icon: Home },
            { name: 'Finance', path: '/transactions', icon: Briefcase },
            { name: 'Farm', path: '/crops/cycles', icon: Sprout },
            { name: 'Team', path: '/personnel', icon: Users, roles: ['MASTER', 'SUB_USER', 'ADMIN'] },
            { name: 'More', path: '/settings', icon: MoreHorizontal },
        ];

        return (
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 flex justify-around items-center py-2 pb-safe z-50">
                {tabs.filter(t => !t.roles || t.roles.includes(user?.role)).map(tab => {
                    const active = isActive(tab.path);
                    return (
                        <Link key={tab.name} to={tab.path} className={`flex flex-col items-center gap-1 p-2 ${active ? 'text-[#0B4E2E]' : 'text-gray-400'}`}>
                            <tab.icon className={`h-5 w-5 ${active ? 'text-[#0B4E2E]' : 'text-gray-400'}`} />
                            <span className="text-[10px] font-medium">{tab.name}</span>
                        </Link>
                    );
                })}
            </div>
        );
    };

    return (
        <div className="flex h-screen bg-[#F4F7F6] overflow-hidden font-sans">

            <aside className="hidden lg:flex flex-col w-64 bg-[#0B4E2E] h-full shrink-0">
                <div className="h-16 flex items-center px-6 shrink-0">
                    <Link to="/dashboard" className="flex items-center gap-2 text-white">
                        <img src={agrivaEmblem} alt="Agriva" className="h-8 w-8 object-contain bg-white rounded-full p-1" />
                        <span className="text-xl font-bold tracking-tight">Agriva</span>
                    </Link>
                </div>

                <nav className="flex-1 overflow-y-auto px-3 py-4 scrollbar-hide">
                    {renderSidebarLinks()}
                </nav>

                <div className="p-4 border-t border-white/10">
                    <Link to="/help" className="flex items-center justify-between px-4 py-2.5 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white rounded-lg transition-colors">
                        <div className="flex items-center gap-3">
                            <HelpCircle className="h-5 w-5" />
                            Help & Support
                        </div>
                        <span className="bg-[#E89F16] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Soon</span>
                    </Link>
                    <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2.5 mt-2 text-sm font-medium text-white/70 hover:bg-white/10 hover:text-white rounded-lg transition-colors">
                        <LogOut className="h-5 w-5" />
                        Log out
                    </button>
                </div>
            </aside>

            <aside className="hidden md:flex lg:hidden flex-col w-20 bg-[#0B4E2E] h-full shrink-0 items-center py-4">
                <Link to="/dashboard" className="mb-6">
                    <img src={agrivaEmblem} alt="Agriva" className="h-10 w-10 object-contain bg-white rounded-full p-1.5" />
                </Link>
                <nav className="flex-1 flex flex-col gap-2 w-full px-2">
                    {SIDEBAR_LINKS.flatMap(g => g.items).filter(item => {
                        if (item.roles && !item.roles.includes(user?.role)) return false;
                        if (item.flag && !isEnabled(item.flag)) return false;
                        return true;
                    }).map((item) => {
                        const active = isActive(item.path);
                        return (
                            <Link key={item.name} to={item.path} title={item.name} className={`flex items-center justify-center w-12 h-12 mx-auto rounded-xl transition-colors ${active ? 'bg-white text-[#0B4E2E]' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
                                <item.icon className="h-6 w-6" />
                            </Link>
                        );
                    })}
                </nav>
            </aside>

            <div className="flex-1 flex flex-col min-w-0 overflow-hidden pb-16 md:pb-0">

                {/* TOP HEADER */}
                <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-6 shrink-0 z-10">
                    {/* Mobile Top Bar */}
                    <div className="flex md:hidden items-center gap-3">
                        <img src={agrivaEmblem} alt="Agriva" className="h-8 w-8 object-contain" />
                        <div className="flex items-center gap-1 text-sm font-bold text-[#0B4E2E]">
                            {user?.farmName || 'K-Farms'} <ChevronDown className="h-4 w-4" />
                        </div>
                    </div>

                    {/* Desktop Top Bar */}
                    <div className="hidden md:flex items-center gap-4 flex-1">
                        <div className="relative w-96 max-w-md">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0B4E2E]/20 focus:border-[#0B4E2E] transition-all"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                            />
                        </div>
                        <div className="flex items-center gap-2 ml-auto text-sm text-gray-500 bg-gray-50 border border-gray-200 px-3 py-1.5 rounded-lg cursor-pointer hover:bg-gray-100">
                            This month <ChevronDown className="h-3 w-3" />
                        </div>
                    </div>

                    {/* User / Farm Selector */}
                    <div className="flex items-center gap-3">
                        <div className="hidden md:flex items-center gap-2 text-sm font-semibold text-gray-700">
                            {user?.farmName || 'K-Farms'} <span className="text-gray-300">•</span> <span className="text-[#E89F16]">{user?.role}</span>
                        </div>
                        <div className="h-8 w-8 rounded-full bg-[#0B4E2E] text-white flex items-center justify-center font-bold text-xs">
                            {user?.username?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="md:hidden p-2 text-gray-600">
                            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
                        </button>
                    </div>
                </header>

                {/* Mobile Dropdown Menu (when hamburger clicked) */}
                {isMobileMenuOpen && (
                    <div className="md:hidden absolute top-16 left-0 right-0 bg-white border-b border-gray-200 shadow-lg z-20 max-h-[calc(100vh-8rem)] overflow-y-auto">
                        <div className="p-4 space-y-4">
                            {SIDEBAR_LINKS.map(group => (
                                <div key={group.section}>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">{group.section}</p>
                                    {group.items.filter(item => {
                                        if (item.roles && !item.roles.includes(user?.role)) return false;
                                        if (item.flag && !isEnabled(item.flag)) return false;
                                        return true;
                                    }).map(item => (
                                        <Link key={item.name} to={item.path} className="flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg">
                                            <item.icon className="h-5 w-5 text-gray-400" /> {item.name}
                                        </Link>
                                    ))}
                                </div>
                            ))}
                            <div className="border-t pt-4">
                                <Link to="/help" className="flex items-center justify-between px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 rounded-lg">
                                    <div className="flex items-center gap-3"><HelpCircle className="h-5 w-5 text-gray-400" /> Help & Support</div>
                                    <span className="bg-[#E89F16] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">Soon</span>
                                </Link>
                                <button onClick={handleLogout} className="w-full flex items-center gap-3 px-3 py-2.5 mt-1 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg">
                                    <LogOut className="h-5 w-5" /> Log out
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {/* PAGE CONTENT */}
                <main className="flex-1 overflow-y-auto">
                    <Outlet />
                </main>
            </div>

            {/* MOBILE BOTTOM NAVIGATION */}
            {renderBottomNav()}
        </div>
    );
}