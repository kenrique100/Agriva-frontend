import { Link } from 'react-router-dom';
import { Utensils, Activity, TrendingUp, Waves } from 'lucide-react';
import { formatNumber, relativeDays } from '@/utils/formatters';
import { deriveFisheryStatus } from '@/utils/fisheryStatus';
import { stageLabel } from '@/utils/fishStages';
import StatusChip from './StatusChip';
import PondSparkline from './PondSparkline';

const STATUS_BAR = {
    healthy:       'bg-emerald-500',
    needsSampling: 'bg-amber-500',
    withdrawal:    'bg-red-500',
    inactive:      'bg-gray-300',
};

const QUICK_ACTIONS = [
    { key: 'feed',      label: 'Feed',      Icon: Utensils,   hover: 'hover:text-blue-600' },
    { key: 'mortality', label: 'Mortality', Icon: Activity,   hover: 'hover:text-red-600' },
    { key: 'sample',    label: 'Sample',    Icon: TrendingUp, hover: 'hover:text-emerald-600' },
];

/**
 * @param {object}   props
 * @param {object}   props.pond
 * @param {Function} props.onQuickAction  — (action, pond) => void
 * @param {Array}    [props.sparklineData] — optional [{ date, weightG }]
 */
export default function PondCard({ pond, onQuickAction, sparklineData }) {
    const status = deriveFisheryStatus(pond);
    const stock = pond.stock || {};
    const species = stock.species || [];
    const pondTypeName = pond.pondTypeInfo?.displayName || pond.pondType || null;
    const biomassKg =
        stock.totalQuantity && stock.averageWeightG
            ? (Number(stock.totalQuantity) * Number(stock.averageWeightG)) / 1000
            : null;

    const fmtG = (v) =>
        v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 1 })} g`;
    const fmtKg = (v) =>
        v == null ? '—' : `${formatNumber(v, { maximumFractionDigits: 1 })} kg`;

    return (
        <div className="relative bg-white rounded-xl border shadow-sm hover:shadow-md hover:-translate-y-0.5 transition overflow-hidden flex flex-col">
            <div className={`h-1 w-full ${STATUS_BAR[status]}`} aria-hidden="true" />

            <Link to={`/fishery/ponds/${pond.id}`} className="block p-5 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                        <h3 className="font-semibold text-gray-900 truncate">{pond.name}</h3>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                            {pond.location || 'No location'} · {pond.surfaceAreaM2 ?? '—'} m² · {pond.depthM ?? '—'} m
                        </p>
                        {pondTypeName && (
                            <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                                <Waves className="h-2.5 w-2.5" />
                                {pondTypeName}
                            </span>
                        )}
                    </div>
                    <StatusChip status={status} />
                </div>

                {(species.length > 0 || stock.dominantStage) && (
                    <div className="flex flex-wrap gap-1 mt-3">
                        {species.slice(0, 3).map((s) => (
                            <span
                                key={s}
                                className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-slate-100 text-slate-700"
                            >
                                {s}
                            </span>
                        ))}
                        {stock.dominantStage && (
                            <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-100">
                                {stageLabel(stock.dominantStage)}
                            </span>
                        )}
                    </div>
                )}

                <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                    <div>
                        <p className="text-muted-foreground">Fish</p>
                        <p className="font-semibold text-sm tabular-nums">
                            {formatNumber(stock.totalQuantity ?? 0)}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Avg weight</p>
                        <p className="font-semibold text-sm tabular-nums">
                            {fmtG(stock.averageWeightG)}
                        </p>
                    </div>
                    <div>
                        <p className="text-muted-foreground">Biomass</p>
                        <p className="font-semibold text-sm tabular-nums">
                            {fmtKg(biomassKg)}
                        </p>
                    </div>
                </div>

                <div className="mt-3">
                    <PondSparkline data={sparklineData} />
                </div>

                {pond.lastSampleAt && (
                    <p className="text-[11px] text-muted-foreground mt-2">
                        Last sample: {relativeDays(pond.lastSampleAt)}
                    </p>
                )}
            </Link>

            <div className="flex border-t border-gray-100 bg-gray-50/50" role="toolbar" aria-label={`Quick actions for ${pond.name}`}>
                {QUICK_ACTIONS.map(({ key, label, Icon, hover }) => (
                    <button
                        key={key}
                        type="button"
                        onClick={() => onQuickAction?.(key, pond)}
                        className={`flex-1 flex items-center justify-center gap-1 py-2.5 text-xs font-medium text-gray-600 ${hover} transition`}
                        aria-label={`${label} for ${pond.name}`}
                    >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                    </button>
                ))}
            </div>
        </div>
    );
}