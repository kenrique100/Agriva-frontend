import {
    Utensils, Activity, TrendingUp, Stethoscope, Package,
    ArrowRightLeft, SlidersHorizontal, Droplet, FlaskConical,
} from 'lucide-react';

const ACTIONS = [
    { key: 'feed',            label: 'Feed',            Icon: Utensils },
    { key: 'mortality',       label: 'Mortality',       Icon: Activity },
    { key: 'sample',          label: 'Sample',          Icon: TrendingUp },
    { key: 'treatment',       label: 'Treatment',       Icon: Stethoscope },
    { key: 'water-reading',   label: 'Water reading',   Icon: Droplet,      waterOnly: true },
    { key: 'water-treatment', label: 'Water treatment', Icon: FlaskConical, waterOnly: true },
    { key: 'harvest',         label: 'Harvest',         Icon: Package,      writeOnly: true },
];

const OVERFLOW = [
    { key: 'transfer', label: 'Transfer', Icon: ArrowRightLeft, writeOnly: true },
    { key: 'adjust',   label: 'Adjust',   Icon: SlidersHorizontal, writeOnly: true },
];

export default function QuickActionBar({
                                           isMaster,
                                           disabled,
                                           onAction,
                                           showTransfer = false,
                                           showAdjust = false,
                                           showWater = false,
                                       }) {
    if (disabled) return null;

    const visible = ACTIONS.filter((a) => {
        if (a.waterOnly && !showWater) return false;
        if (a.writeOnly && !isMaster) return false;
        return true;
    });

    const overflow = OVERFLOW.filter((a) => {
        if (a.key === 'transfer' && !showTransfer) return false;
        if (a.key === 'adjust' && !showAdjust) return false;
        return !a.writeOnly || isMaster;
    });

    return (
        <div className="sticky top-0 z-20 -mx-4 sm:mx-0 sm:rounded-lg sm:border sm:bg-white sm:shadow-sm bg-white border-b sm:border-b">
            <div className="flex gap-1 px-3 py-2 overflow-x-auto" role="toolbar" aria-label="Quick actions">
                {visible.map(({ key, label, Icon }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onAction(key)}
                        className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-100 active:scale-95 transition"
                    >
                        <Icon className="h-4 w-4" />
                        {label}
                    </button>
                ))}
                {overflow.length > 0 && (
                    <>
                        <div className="w-px bg-gray-200 mx-1" />
                        {overflow.map(({ key, label, Icon }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => onAction(key)}
                                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-2 rounded-md text-sm font-medium text-gray-500 hover:bg-gray-100 active:scale-95 transition"
                            >
                                <Icon className="h-4 w-4" />
                                {label}
                            </button>
                        ))}
                    </>
                )}
            </div>
        </div>
    );
}