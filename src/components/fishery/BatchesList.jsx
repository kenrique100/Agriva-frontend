import { Layers } from 'lucide-react';
import { formatDate, formatNumber } from '@/utils/formatters';
import { Badge } from '@/components/ui/badge';
import EmptyState from '@/components/shared/EmptyState';

/**
 * Compact cohort list. Renders nothing when there are no batches, which is
 * the case for ponds stocked before R1's backfill.
 */
export default function BatchesList({ batches = [], loading }) {
    if (loading) return <div className="text-sm text-muted-foreground">Loading cohorts…</div>;
    if (!batches.length) {
        return (
            <EmptyState
                icon={Layers}
                title="No cohorts yet"
                description="Cohorts are created automatically when you stock a pond."
            />
        );
    }
    return (
        <div className="space-y-2">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Cohorts ({batches.length})
            </h4>
            {batches.map((b) => (
                <div key={b.id} className="rounded-lg border bg-white p-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium text-sm">{b.species}</span>
                            <Badge variant="outline" className="text-[10px]">{b.status}</Badge>
                        </div>
                        <div className="text-xs text-muted-foreground mt-0.5">
                            Started {formatDate(b.startDate)} · {formatNumber(b.currentHeadCount)} / {formatNumber(b.initialHeadCount)} fish
                        </div>
                    </div>
                    <div className="text-right shrink-0">
                        <div className="text-xs text-muted-foreground">Survival</div>
                        <div className="text-sm font-semibold tabular-nums">
                            {b.survivalPct != null ? `${b.survivalPct}%` : '—'}
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}