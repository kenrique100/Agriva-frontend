import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import {
    LayoutDashboard, ArrowRightLeft, Users, User, Building2, LogOut, Menu, X,
    ChevronDown, ChevronRight, TrendingUp, TrendingDown, Briefcase,
    FileSpreadsheet, UserCog, ClipboardList, Wallet, Sun, Moon, Monitor,
    Sprout, Map, BookOpen, Settings as SettingsIcon
} from 'lucide-react';
import agrivaEmblem from '../assets/agriva_emblem.png';

export default function DashboardLayout() {
    const { user, logout } = useAuth();
    const { theme, setTheme } = useTheme();
    const location = useLocation();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
    const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);
    const [isCropsOpen, setIsCropsOpen] = useState(false);
    const [isThemeOpen, setIsThemeOpen] = useState(false);

    useEffect(() => {
        if (['/transactions', '/incomes', '/expenses', '/investments'].some(p => location.pathname.startsWith(p))) {
            setIsTransactionsOpen(true);
        }
        if (['/personnel', '/tasks', '/salaries'].some(p => location.pathname.startsWith(p))) {
            setIsPersonnelOpen(true);
        }
        if (location.pathname.startsWith('/crops')) {
            setIsCropsOpen(true);
        }
    }, [location.pathname]);

    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const isAdmin  = user?.role === 'ADMIN';
    const isSubUser = user?.role === 'SUB_USER';
    // MASTER and SUB_USER both have a personnel record → can view "My Profile".
    // ADMIN has no personnel record → "My Profile" is hidden.
    const hasOwnProfile = user?.role === 'MASTER' || user?.role === 'SUB_USER';

    const handleNavClick = () => setIsMobileMenuOpen(false);
    const isActive = (prefix) => location.pathname === prefix || location.pathname.startsWith(prefix + '/');
    const isExactActive = (path) => location.pathname === path;

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden transition-colors duration-200">
            {isMobileMenuOpen && (
                <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800 flex flex-col
                transition-transform duration-300 ease-in-out
                lg:static lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-gray-800 justify-between">
                    <div className="flex items-center gap-2">
                        <img src={agrivaEmblem} alt="Agriva" className="h-8 w-8 object-contain" />
                        <span className="text-xl font-extrabold tracking-tight text-green-700 dark:text-green-500">Agriva</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-gray-500 dark:text-gray-400">
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                    <Link to="/dashboard" onClick={handleNavClick}
                          className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                              isActive('/dashboard')
                                  ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400'
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                          }`}>
                        <LayoutDashboard className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Dashboard
                    </Link>

                    {/* Crop Management Dropdown */}
                    <div>
                        <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${
                            isActive('/crops')
                                ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                        }`}>
                            <Link to="/crops/cycles" onClick={handleNavClick} className="flex-1 flex items-center px-4 py-2.5">
                                <Sprout className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Crop Management
                            </Link>
                            <button onClick={(e) => { e.preventDefault(); setIsCropsOpen(!isCropsOpen); }}
                                    className="p-2 mr-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                                {isCropsOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                            </button>
                        </div>
                        {isCropsOpen && (
                            <div className="mt-1 ml-4 pl-4 border-l border-gray-200 dark:border-gray-800 space-y-1">
                                <Link to="/crops/cycles" onClick={handleNavClick}
                                      className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                          isActive('/crops/cycles') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                      }`}>
                                    <Sprout className="mr-2 h-4 w-4" /> Active Cycles
                                </Link>
                                <Link to="/crops/fields" onClick={handleNavClick}
                                      className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                          isActive('/crops/fields') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                      }`}>
                                    <Map className="mr-2 h-4 w-4" /> Fields
                                </Link>
                                <Link to="/crops/catalog" onClick={handleNavClick}
                                      className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                          isActive('/crops/catalog') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                      }`}>
                                    <BookOpen className="mr-2 h-4 w-4" /> Crop Catalog
                                </Link>
                            </div>
                        )}
                    </div>

                    {/* Transactions Dropdown */}
                    <div>
                        <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${
                            ['/transactions', '/incomes', '/expenses', '/investments'].some(p => isActive(p))
                                ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400'
                                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                        }`}>
                            <Link to="/transactions" onClick={handleNavClick} className="flex-1 flex items-center px-4 py-2.5">
                                <ArrowRightLeft className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Transactions
                            </Link>
                            <button onClick={(e) => { e.preventDefault(); setIsTransactionsOpen(!isTransactionsOpen); }}
                                    className="p-2 mr-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                                {isTransactionsOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                            </button>
                        </div>
                        {isTransactionsOpen && (
                            <div className="mt-1 ml-4 pl-4 border-l border-gray-200 dark:border-gray-800 space-y-1">
                                <Link to="/incomes" onClick={handleNavClick}
                                      className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                          isActive('/incomes') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                      }`}>
                                    <TrendingUp className="mr-2 h-4 w-4" /> Incomes
                                </Link>
                                <Link to="/expenses" onClick={handleNavClick}
                                      className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                          isActive('/expenses') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                      }`}>
                                    <TrendingDown className="mr-2 h-4 w-4" /> Expenses
                                </Link>
                                {isMaster && (
                                    <Link to="/investments" onClick={handleNavClick}
                                          className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                              isActive('/investments') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                          }`}>
                                        <Briefcase className="mr-2 h-4 w-4" /> Investments
                                    </Link>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Personnel Dropdown */}
                    {(isMaster || isSubUser) && (
                        <div>
                            <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${
                                ['/personnel', '/tasks', '/salaries'].some(p => isActive(p))
                                    ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400'
                                    : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                            }`}>
                                <Link to={isMaster ? '/personnel' : '/personnel/me'} onClick={handleNavClick} className="flex-1 flex items-center px-4 py-2.5">
                                    <UserCog className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Personnel
                                </Link>
                                <button onClick={(e) => { e.preventDefault(); setIsPersonnelOpen(!isPersonnelOpen); }}
                                        className="p-2 mr-2 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md transition-colors">
                                    {isPersonnelOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                                </button>
                            </div>
                            {isPersonnelOpen && (
                                <div className="mt-1 ml-4 pl-4 border-l border-gray-200 dark:border-gray-800 space-y-1">
                                    {isMaster && (
                                        <Link to="/personnel" onClick={handleNavClick}
                                              className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                                  isExactActive('/personnel') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                              }`}>
                                            <Users className="mr-2 h-4 w-4" /> All Personnel
                                        </Link>
                                    )}
                                    {hasOwnProfile && (
                                        <Link to="/personnel/me" onClick={handleNavClick}
                                              className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                                  isExactActive('/personnel/me') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                              }`}>
                                            <User className="mr-2 h-4 w-4" /> My Profile
                                        </Link>
                                    )}
                                    <Link to="/tasks" onClick={handleNavClick}
                                          className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                              isActive('/tasks') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                          }`}>
                                        <ClipboardList className="mr-2 h-4 w-4" /> Tasks
                                    </Link>
                                    <Link to="/salaries" onClick={handleNavClick}
                                          className={`flex items-center px-4 py-2 text-sm rounded-lg transition-colors ${
                                              isActive('/salaries') ? 'text-primary-700 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/30' : 'text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                          }`}>
                                        <Wallet className="mr-2 h-4 w-4" /> {isMaster ? 'Payroll' : 'My Salaries'}
                                    </Link>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="pt-4 pb-1">
                        <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Farm Management</p>
                        {user?.role === 'MASTER' && (
                            <Link to="/farm/users" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                      isActive('/farm/users') ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                  }`}>
                                <Users className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Farm Users
                            </Link>
                        )}
                        {isMaster && (
                            <Link to="/farm/templates" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                      isActive('/farm/templates') ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                  }`}>
                                <FileSpreadsheet className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> Sample Templates
                            </Link>
                        )}
                    </div>

                    {isAdmin && (
                        <div className="pt-4 pb-1">
                            <p className="px-4 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">Admin</p>
                            <Link to="/admin/users" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                      isActive('/admin/users') ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                  }`}>
                                <Users className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> All Users
                            </Link>
                            <Link to="/admin/farms" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                                      isActive('/admin/farms') ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                                  }`}>
                                <Building2 className="mr-3 h-5 w-5 text-gray-400 dark:text-gray-500" /> All Farms
                            </Link>
                        </div>
                    )}
                </nav>

                {/* Account section — Settings + Logout */}
                <div className="p-4 border-t border-gray-200 dark:border-gray-800">
                    <Link to="/settings" onClick={handleNavClick}
                          className={`w-full flex items-center px-4 py-2 text-sm font-medium rounded-lg mb-2 transition-colors ${
                              isActive('/settings')
                                  ? 'bg-primary-50 dark:bg-primary-950/30 text-primary-700 dark:text-primary-400'
                                  : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-900'
                          }`}>
                        <SettingsIcon className="mr-3 h-5 w-5" /> Settings
                    </Link>
                    <button onClick={logout} className="w-full flex items-center px-4 py-2 text-sm font-medium text-red-600 dark:text-red-400 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors">
                        <LogOut className="mr-3 h-5 w-5" /> Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="h-16 bg-white dark:bg-gray-950 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between px-4 sm:px-8 shrink-0 transition-colors duration-200">
                    <div className="flex items-center gap-4">
                        <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden text-gray-500 dark:text-gray-400 p-2 -ml-2">
                            <Menu className="h-6 w-6" />
                        </button>
                        <h1 className="text-lg sm:text-xl font-semibold text-gray-800 dark:text-gray-100 truncate ml-2 sm:ml-0 capitalize">
                            {location.pathname.split('/').filter(Boolean).pop()?.replace(/-/g, ' ') || 'Dashboard'}
                        </h1>
                    </div>

                    <div className="relative">
                        <button
                            onClick={() => setIsThemeOpen(!isThemeOpen)}
                            className="flex items-center gap-2 p-2 rounded-lg text-gray-500 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800 transition-colors"
                        >
                            {theme === 'light' ? <Sun className="h-5 w-5" /> : theme === 'dark' ? <Moon className="h-5 w-5" /> : <Monitor className="h-5 w-5" />}
                        </button>

                        {isThemeOpen && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setIsThemeOpen(false)} />
                                <div className="absolute right-0 mt-2 w-36 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 py-1 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                    <button onClick={() => { setTheme('light'); setIsThemeOpen(false); }} className={`w-full flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${theme === 'light' ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-700 dark:text-gray-200'}`}>
                                        <Sun className="mr-2 h-4 w-4" /> Light
                                    </button>
                                    <button onClick={() => { setTheme('dark'); setIsThemeOpen(false); }} className={`w-full flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${theme === 'dark' ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-700 dark:text-gray-200'}`}>
                                        <Moon className="mr-2 h-4 w-4" /> Dark
                                    </button>
                                    <button onClick={() => { setTheme('system'); setIsThemeOpen(false); }} className={`w-full flex items-center px-4 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 ${theme === 'system' ? 'text-primary-600 dark:text-primary-400 font-medium' : 'text-gray-700 dark:text-gray-200'}`}>
                                        <Monitor className="mr-2 h-4 w-4" /> System
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </header>

                <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-gray-50 dark:bg-gray-900 transition-colors duration-200">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}