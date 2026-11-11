import { Clock, RefreshCw, CheckCircle2, XCircle } from 'lucide-react';

const TILES = [
    { key: 'PENDING',  label: 'Pending',  Icon: Clock,         tone: 'text-slate-600 bg-slate-50',   iconTone: 'text-slate-600' },
    { key: 'RETRYING', label: 'Retrying', Icon: RefreshCw,     tone: 'text-amber-700 bg-amber-50',   iconTone: 'text-amber-600' },
    { key: 'MOVED',    label: 'Moved',    Icon: CheckCircle2,  tone: 'text-emerald-700 bg-emerald-50', iconTone: 'text-emerald-600' },
    { key: 'FAILED',   label: 'Failed',   Icon: XCircle,       tone: 'text-red-700 bg-red-50',       iconTone: 'text-red-600' },
];

/**
 * Four-tile summary of a staged stream's row counts by status.
 * Reads `stats` = { PENDING, RETRYING, MOVED, FAILED } from the backend.
 */
export default function StagingStatsBar({ stats, loading }) {
    if (!stats && !loading) return null;

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {TILES.map(({ key, label, Icon, tone, iconTone }) => (
                <div
                    key={key}
                    className={`rounded-lg border border-transparent px-4 py-3 ${tone}`}
                >
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-80">
                        <Icon className={`h-3.5 w-3.5 ${iconTone}`} />
                        {label}
                    </div>
                    <p className="text-2xl font-extrabold tracking-tight mt-1">
                        {loading ? '…' : (stats?.[key] ?? 0).toLocaleString()}
                    </p>
                </div>
            ))}
        </div>
    );
}