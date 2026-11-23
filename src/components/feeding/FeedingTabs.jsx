import { NavLink } from 'react-router-dom';
import { cn } from '@/lib/utils';

const TABS = [
    { key: 'ingredients',  label: 'Ingredients',  to: '/feeding/ingredients' },
    { key: 'formulations', label: 'Formulations', to: '/feeding/formulations' },
    { key: 'productions',  label: 'Production',   to: '/feeding/productions' },
    { key: 'forecasts',    label: 'Forecasts',    to: '/feeding/forecasts' },
    { key: 'feedstore',    label: 'Feed store',   to: '/feeding/feedstore' },
];

export default function FeedingTabs({ active }) {
    return (
        <nav className="flex items-center gap-6 border-b border-gray-200 mt-3 overflow-x-auto scrollbar-hide">
            {TABS.map((t) => (
                <NavLink
                    key={t.key}
                    to={t.to}
                    className={({ isActive }) => cn(
                        'pb-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors',
                        (isActive || active === t.key)
                            ? 'border-[#0B4E2E] text-[#0B4E2E]'
                            : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    )}
                >
                    {t.label}
                </NavLink>
            ))}
        </nav>
    );
}