import { Link } from 'react-router-dom';
import {
    Wheat, FlaskConical, Package, ClipboardList, TrendingUp,
    Sparkles, Warehouse,
} from 'lucide-react';

const TABS = [
    { key: 'ingredients',  to: '/feeding/ingredients',  label: 'Ingredients',  icon: Wheat },
    { key: 'formulations', to: '/feeding/formulations', label: 'Formulations', icon: FlaskConical },
    { key: 'productions',  to: '/feeding/productions',  label: 'Productions',  icon: Package },
    { key: 'feedings',     to: '/feeding/feedings',     label: 'Feedings',     icon: ClipboardList },
    { key: 'forecasts',    to: '/feeding/forecasts',    label: 'Forecasts',    icon: TrendingUp },
    { key: 'ai-forecasts', to: '/feeding/ai-forecasts', label: 'AI Forecasts', icon: Sparkles },
    { key: 'feedstore',    to: '/feeding/feedstore',    label: 'Feed Store',   icon: Warehouse },
];

export default function FeedingHeader({ active, subtitle, actions, showTabs = false }) {
    return (
        <div className="space-y-4">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight text-gray-900">Feeding</h1>
                    {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
                </div>
                {actions && (
                    <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
                        {actions}
                    </div>
                )}
            </div>

            {showTabs && (
                <div className="flex items-center gap-1 border-b border-gray-200 overflow-x-auto">
                    {TABS.map(({ key, to, label, icon: Icon }) => (
                        <Link
                            key={key}
                            to={to}
                            className={`px-3 py-2 text-sm font-medium border-b-2 transition-colors whitespace-nowrap inline-flex items-center gap-1.5 ${
                                active === key
                                    ? 'border-emerald-600 text-emerald-700'
                                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                            }`}
                        >
                            <Icon className="h-4 w-4" /> {label}
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
}