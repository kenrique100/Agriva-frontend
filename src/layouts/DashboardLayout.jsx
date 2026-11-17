import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useFeatureFlags } from '../context/FeatureFlagContext';
import {
    LayoutDashboard, ArrowRightLeft, Users, User, X, Menu,
    ChevronDown, ChevronRight, TrendingUp, TrendingDown, Briefcase,
    UserCog, ClipboardList, Wallet,
    Sprout, Map, BookOpen,
    Wheat, Package, Calculator, FlaskConical, Warehouse, Utensils, Upload,
    Fish, Egg, FileSpreadsheet,
} from 'lucide-react';
import agrivaEmblem from '../assets/agriva_emblem.png';

export default function DashboardLayout() {
    const { user } = useAuth();
    const { theme, setTheme } = useTheme();
    const { isEnabled } = useFeatureFlags();
    const location = useLocation();

    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isFeedingOpen, setIsFeedingOpen] = useState(false);
    const [isFisheryOpen, setIsFisheryOpen] = useState(false);
    const [isPoultryOpen, setIsPoultryOpen] = useState(false);
    const [isTransactionsOpen, setIsTransactionsOpen] = useState(false);
    const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);
    const [isCropsOpen, setIsCropsOpen] = useState(false);

    useEffect(() => {
        if (['/transactions', '/incomes', '/expenses', '/investments'].some(p => location.pathname.startsWith(p))) setIsTransactionsOpen(true);
        if (['/personnel', '/tasks', '/salaries'].some(p => location.pathname.startsWith(p))) setIsPersonnelOpen(true);
        if (location.pathname.startsWith('/crops')) setIsCropsOpen(true);
        if (location.pathname.startsWith('/feeding')) setIsFeedingOpen(true);
        if (location.pathname.startsWith('/fishery')) setIsFisheryOpen(true);
        if (location.pathname.startsWith('/poultry')) setIsPoultryOpen(true);
        // Close mobile menu on route change
        setIsMobileMenuOpen(false);
    }, [location.pathname]);

    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const isSubUser = user?.role === 'SUB_USER';
    const hasOwnProfile = user?.role === 'MASTER' || user?.role === 'SUB_USER';

    const feedingEnabled = isEnabled('feeding');
    const fisheryEnabled = isEnabled('fishery');
    const poultryEnabled = isEnabled('poultry');

    const isActive = (prefix) => location.pathname === prefix || location.pathname.startsWith(prefix + '/');
    const isExactActive = (path) => location.pathname === path;

    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 overflow-hidden transition-colors duration-200">
            {/* Mobile Header */}
            <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-40 flex items-center px-4 justify-between shadow-sm">
                <button onClick={() => setIsMobileMenuOpen(true)} className="p-2 -ml-2 text-gray-600 hover:bg-gray-100 rounded-lg">
                    <Menu className="h-6 w-6" />
                </button>
                <div className="flex items-center gap-2">
                    <img src={agrivaEmblem} alt="Agriva" className="h-6 w-6 object-contain" />
                    <span className="text-lg font-extrabold tracking-tight text-green-700">Agriva</span>
                </div>
                <div className="w-8" /> {/* Spacer for balance */}
            </div>

            {isMobileMenuOpen && (
                <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setIsMobileMenuOpen(false)} />
            )}

            <aside className={`
                fixed inset-y-0 left-0 z-50 w-64 bg-white dark:bg-gray-950 border-r border-gray-200 dark:border-gray-800 flex flex-col
                transition-transform duration-300 ease-in-out
                lg:static lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <div className="h-16 flex items-center px-6 border-b border-gray-200 dark:border-gray-800 justify-between shrink-0">
                    <div className="flex items-center gap-2">
                        <img src={agrivaEmblem} alt="Agriva" className="h-8 w-8 object-contain" />
                        <span className="text-xl font-extrabold tracking-tight text-green-700 dark:text-green-500">Agriva</span>
                    </div>
                    <button onClick={() => setIsMobileMenuOpen(false)} className="lg:hidden text-gray-500 dark:text-gray-400 p-2 -mr-2">
                        <X className="h-6 w-6" />
                    </button>
                </div>

                <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
                    <Link to="/dashboard" className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg transition-colors ${isActive('/dashboard') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                        <LayoutDashboard className="mr-3 h-5 w-5 text-gray-400" /> Dashboard
                    </Link>

                    {/* Feed Management */}
                    {feedingEnabled && (
                        <div>
                            <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg transition-colors ${isActive('/feeding') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                                <Link to="/feeding/ingredients" className="flex-1 flex items-center px-4 py-2.5">
                                    <Wheat className="mr-3 h-5 w-5 text-gray-400" /> Feed Management
                                </Link>
                                <button onClick={(e) => { e.preventDefault(); setIsFeedingOpen(!isFeedingOpen); }} className="p-2 mr-2 hover:bg-gray-100 rounded-md">
                                    {isFeedingOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                                </button>
                            </div>
                            {isFeedingOpen && (
                                <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                    {isEnabled('feeding', 'ingredients') && <Link to="/feeding/ingredients" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Package className="mr-2 h-4 w-4" /> Ingredients</Link>}
                                    {isEnabled('feeding', 'forecast') && <Link to="/feeding/forecasts" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Calculator className="mr-2 h-4 w-4" /> Forecasts</Link>}
                                    {isEnabled('feeding', 'formulation') && <Link to="/feeding/formulations" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><FlaskConical className="mr-2 h-4 w-4" /> Formulations</Link>}
                                    {isEnabled('feeding', 'production') && <Link to="/feeding/productions" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Warehouse className="mr-2 h-4 w-4" /> Productions</Link>}
                                    {isEnabled('feeding', 'consumption') && <Link to="/feeding/feedings" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Utensils className="mr-2 h-4 w-4" /> Feedings</Link>}
                                </div>
                            )}
                        </div>
                    )}

                    {/* Fishery & Poultry */}
                    {fisheryEnabled && <Link to="/fishery/ponds" className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${isActive('/fishery') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}><Fish className="mr-3 h-5 w-5 text-gray-400" /> Fishery</Link>}
                    {poultryEnabled && <Link to="/poultry/houses" className={`flex items-center px-4 py-2.5 text-sm font-medium rounded-lg ${isActive('/poultry') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}><Egg className="mr-3 h-5 w-5 text-gray-400" /> Poultry</Link>}

                    {/* Crop Management */}
                    <div>
                        <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg ${isActive('/crops') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                            <Link to="/crops/cycles" className="flex-1 flex items-center px-4 py-2.5"><Sprout className="mr-3 h-5 w-5 text-gray-400" /> Crops</Link>
                            <button onClick={() => setIsCropsOpen(!isCropsOpen)} className="p-2 mr-2 hover:bg-gray-100 rounded-md">{isCropsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
                        </div>
                        {isCropsOpen && (
                            <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                <Link to="/crops/cycles" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Sprout className="mr-2 h-4 w-4" /> Cycles</Link>
                                <Link to="/crops/fields" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Map className="mr-2 h-4 w-4" /> Fields</Link>
                                <Link to="/crops/catalog" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><BookOpen className="mr-2 h-4 w-4" /> Catalog</Link>
                            </div>
                        )}
                    </div>

                    {/* Transactions */}
                    <div>
                        <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg ${['/transactions', '/incomes', '/expenses'].some(p => isActive(p)) ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                            <Link to="/transactions" className="flex-1 flex items-center px-4 py-2.5"><ArrowRightLeft className="mr-3 h-5 w-5 text-gray-400" /> Transactions</Link>
                            <button onClick={() => setIsTransactionsOpen(!isTransactionsOpen)} className="p-2 mr-2 hover:bg-gray-100 rounded-md">{isTransactionsOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
                        </div>
                        {isTransactionsOpen && (
                            <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                <Link to="/incomes" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><TrendingUp className="mr-2 h-4 w-4" /> Incomes</Link>
                                <Link to="/expenses" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><TrendingDown className="mr-2 h-4 w-4" /> Expenses</Link>
                                {isMaster && <Link to="/investments" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Briefcase className="mr-2 h-4 w-4" /> Investments</Link>}
                            </div>
                        )}
                    </div>

                    {/* Personnel */}
                    {(isMaster || isSubUser) && (
                        <div>
                            <div className={`w-full flex items-center justify-between text-sm font-medium rounded-lg ${isActive('/personnel') || isActive('/tasks') ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50'}`}>
                                <Link to={isMaster ? '/personnel' : '/personnel/me'} className="flex-1 flex items-center px-4 py-2.5"><UserCog className="mr-3 h-5 w-5 text-gray-400" /> Personnel</Link>
                                <button onClick={() => setIsPersonnelOpen(!isPersonnelOpen)} className="p-2 mr-2 hover:bg-gray-100 rounded-md">{isPersonnelOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
                            </div>
                            {isPersonnelOpen && (
                                <div className="mt-1 ml-4 pl-4 border-l border-gray-200 space-y-1">
                                    {isMaster && <Link to="/personnel" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Users className="mr-2 h-4 w-4" /> All Personnel</Link>}
                                    {hasOwnProfile && <Link to="/personnel/me" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><User className="mr-2 h-4 w-4" /> My Profile</Link>}
                                    <Link to="/tasks" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><ClipboardList className="mr-2 h-4 w-4" /> Tasks</Link>
                                    <Link to="/salaries" className="flex items-center px-4 py-2 text-sm text-gray-500 hover:bg-gray-50 rounded-lg"><Wallet className="mr-2 h-4 w-4" /> {isMaster ? 'Payroll' : 'My Salaries'}</Link>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="pt-4 pb-1">
                        <p className="px-4 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Farm Management</p>
                        {isMaster && <Link to="/farm/templates" className="flex items-center px-4 py-2.5 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-50"><FileSpreadsheet className="mr-3 h-5 w-5 text-gray-400" /> Import Templates</Link>}
                    </div>
                </nav>
            </aside>

            {/* Main Content Area */}
            <div className="flex-1 flex flex-col min-w-0 overflow-y-auto pt-16 lg:pt-0">
                <Outlet />
            </div>
        </div>
    );
}