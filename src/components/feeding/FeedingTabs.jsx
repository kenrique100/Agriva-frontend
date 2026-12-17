import { NavLink } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useCapability } from '@/hooks/useCapability';

const TABS = [
    { key: 'ingredients',  label: 'Ingredients',  to: '/feeding/ingredients' },
    { key: 'formulations', label: 'Formulations', to: '/feeding/formulations' },
    { key: 'productions',  label: 'Production',   to: '/feeding/productions' },
    { key: 'forecasts',    label: 'Forecasts',    to: '/feeding/forecasts' },
    { key: 'ai-forecasts', label: 'AI Forecasts', to: '/feeding/ai-forecasts', icon: Sparkles, capabilityKey: 'ai' },
    { key: 'feedstore',    label: 'Feed store',   to: '/feeding/feedstore' },
];

export default function FeedingTabs({ active }) {
    const { isEnabled } = useFeatureFlags();

    const aiFlagOn = isEnabled('feeding', 'aiFormulation');
    const aiCap = useCapability(aiFlagOn ? '/feeding/formulation-forecasts?page=0&size=1' : null);

    const visibleTabs = TABS.filter((t) => {
        if (t.capabilityKey === 'ai') {
            if (!aiFlagOn) return false;
            // Hide only when backend definitively reports unsupported (404/401/403).
            if (aiCap.supported === false) return false;
        }
        return true;
    });

    return (
        <nav className="flex items-center gap-6 border-b border-gray-200 mt-3 overflow-x-auto scrollbar-hide">
            {visibleTabs.map((t) => {
                const Icon = t.icon;
                return (
                    <NavLink
                        key={t.key}
                        to={t.to}
                        className={({ isActive }) => cn(
                            'pb-3 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors inline-flex items-center gap-1.5',
                            (isActive || active === t.key)
                                ? 'border-[#0B4E2E] text-[#0B4E2E]'
                                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        )}
                    >
                        {Icon && <Icon className="h-4 w-4 shrink-0" />}
                        {t.label}
                    </NavLink>
                );
            })}
        </nav>
    );
}