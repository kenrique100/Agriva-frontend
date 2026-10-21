import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard, ArrowRightLeft, Users, Building2, LogOut, Menu, X,
    ChevronDown, ChevronRight, TrendingUp, TrendingDown, Briefcase,
    FileSpreadsheet, UserCog, ClipboardList, Wallet,
} from 'lucide-react';
import agrivaEmblem from '../assets/agriva_emblem.png';

export default function DashboardLayout() {
    const { user, logout } = useAuth();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
    const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);

    useEffect(() => {
        if (['/transactions', '/incomes', '/expenses', '/investments'].includes(location.pathname)) {
            setIsTransactionsOpen(true);
        }
        if (['/personnel', '/tasks', '/salaries'].some(p => location.pathname.startsWith(p))) {
            setIsPersonnelOpen(true);
        }
    }, [location.pathname]);

    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const isAdmin  = user?.role === 'ADMIN';
    const isSubUser = user?.role === 'SUB_USER';

    const handleNavClick = () => setIsMobileMenuOpen(false);
    const isActive = (prefix) => location.pathname === prefix || location.pathname.startsWith(prefix + '/');

    return (
        <div className="flex h-screen bg-gray-50 overflow-hidden">
            {isMobileMenuOpen && (
                <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 flex flex-col
                transition-transform duration-300 ease-in-out
                lg:static lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <div className="h-16 flex items-center px-6 border-b border-gray-200 justify-between">
                    <div className="flex items-center gap-2">
                        <img src={agrivaEmblem} alt="Agriva" className="h-8 w-8 object-contain" />
                        <span className="text-xl font-extrabold tracking-tight text-green-700">Agriva</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-gray-500">
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                    <Link to="/dashboard" onClick={handleNavClick}
                          className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                              isActive('/dashboard') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                          }`}>
                        <LayoutDashboard className="mr-3 h-5 w-5 text-gray-400" /> Dashboard
                    </Link>

                    {/* Transactions */}
                    <div>
                        <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${
                            ['/transactions', '/incomes', '/expenses', '/investments'].some(p => isActive(p))
                                ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                        }`}>
                            <Link to="/transactions" onClick={handleNavClick} className="flex-1 flex items-center px-4 py-2.5">
                                <ArrowRightLeft className="mr-3 h-5 w-5 text-gray-400" /> Transactions
                            </Link>
                            <button onClick={(e) => { e.preventDefault(); setIsTransactionsOpen(!isTransactionsOpen); }}
                                    className="p-2 mr-2 hover:bg-gray-100 rounded-md">
                                {isTransactionsOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                            </button>
                        </div>
                        {isTransactionsOpen && (
                            <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                <Link to="/incomes" onClick={handleNavClick} className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                    isActive('/incomes') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}><TrendingUp className="mr-2 h-4 w-4" /> Incomes</Link>
                                <Link to="/expenses" onClick={handleNavClick} className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                    isActive('/expenses') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                }`}><TrendingDown className="mr-2 h-4 w-4" /> Expenses</Link>
                                {isMaster && (
                                    <Link to="/investments" onClick={handleNavClick} className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                        isActive('/investments') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                    }`}><Briefcase className="mr-2 h-4 w-4" /> Investments</Link>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Personnel / Tasks / Salaries */}
                    {(isMaster || isSubUser) && (
                        <div>
                            <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${
                                ['/personnel', '/tasks', '/salaries'].some(p => isActive(p))
                                    ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                            }`}>
                                <Link to={isMaster ? '/personnel' : '/personnel/me'} onClick={handleNavClick} className="flex-1 flex items-center px-4 py-2.5">
                                    <UserCog className="mr-3 h-5 w-5 text-gray-400" /> Personnel
                                </Link>
                                <button onClick={(e) => { e.preventDefault(); setIsPersonnelOpen(!isPersonnelOpen); }}
                                        className="p-2 mr-2 hover:bg-gray-100 rounded-md">
                                    {isPersonnelOpen ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
                                </button>
                            </div>
                            {isPersonnelOpen && (
                                <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                    <Link to={isMaster ? '/personnel' : '/personnel/me'} onClick={handleNavClick}
                                          className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                              isActive('/personnel') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                          }`}><Users className="mr-2 h-4 w-4" /> {isMaster ? 'All Personnel' : 'My Profile'}</Link>
                                    <Link to="/tasks" onClick={handleNavClick}
                                          className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                              isActive('/tasks') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                          }`}><ClipboardList className="mr-2 h-4 w-4" /> Tasks</Link>
                                    {isMaster && (
                                        <Link to="/salaries" onClick={handleNavClick}
                                              className={`flex items-center px-4 py-2 text-sm rounded-lg ${
                                                  isActive('/salaries') ? 'text-primary-700 bg-primary-50' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-50'
                                              }`}><Wallet className="mr-2 h-4 w-4" /> Payroll</Link>
                                    )}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Farm Management */}
                    <div className="pt-4 pb-1">
                        <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Farm Management</p>
                        {user?.role === 'MASTER' && (
                            <Link to="/farm/users" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${
                                      isActive('/farm/users') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                                  }`}>
                                <Users className="mr-3 h-5 w-5 text-gray-400" /> Farm Users
                            </Link>
                        )}
                        {isMaster && (
                            <Link to="/farm/templates" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${
                                      isActive('/farm/templates') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                                  }`}>
                                <FileSpreadsheet className="mr-3 h-5 w-5 text-gray-400" /> Sample Templates
                            </Link>
                        )}
                    </div>

                    {/* Admin */}
                    {isAdmin && (
                        <div className="pt-4 pb-1">
                            <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Admin</p>
                            <Link to="/admin/users" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${
                                      isActive('/admin/users') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                                  }`}>
                                <Users className="mr-3 h-5 w-5 text-gray-400" /> All Users
                            </Link>
                            <Link to="/admin/farms" onClick={handleNavClick}
                                  className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${
                                      isActive('/admin/farms') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'
                                  }`}>
                                <Building2 className="mr-3 h-5 w-5 text-gray-400" /> All Farms
                            </Link>
                        </div>
                    )}
                </nav>

                <div className="p-4 border-t border-gray-200">
                    <button onClick={logout} className="w-full flex items-center px-4 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50">
                        <LogOut className="mr-3 h-5 w-5" /> Logout
                    </button>
                </div>
            </aside>

            <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
                <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 sm:px-8 shrink-0">
                    <button onClick={() => setIsMobileMenuOpen(true)} className="lg:hidden text-gray-500 p-2 -ml-2">
                        <Menu className="h-6 w-6" />
                    </button>
                    <h1 className="text-lg sm:text-xl font-semibold text-gray-800 truncate ml-2 sm:ml-0 capitalize">
                        {location.pathname.split('/').pop().replace(/-/g, ' ') || 'Dashboard'}
                    </h1>
                </header>
                <div className="flex-1 overflow-y-auto p-4 sm:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}