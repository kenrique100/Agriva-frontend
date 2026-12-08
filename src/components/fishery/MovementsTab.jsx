import { useState } from 'react';
import { ArrowDownRight, ArrowUpRight, ArrowRightLeft, SlidersHorizontal, Activity } from 'lucide-react';
import { formatDate, formatNumber } from '@/utils/formatters';
import { usePondMovements } from '@/hooks/usePondMovements';
import PaginationControls from '@/components/shared/PaginationControls';
import TimelineList, { TimelineRow } from './TimelineList';

const PAGE_SIZE = 20;

const TYPE_META = {
    STOCKING:       { icon: ArrowDownRight, dot: 'bg-emerald-500', label: 'Stocking' },
    MORTALITY:      { icon: ArrowUpRight,   dot: 'bg-red-500',     label: 'Mortality' },
    HARVEST:        { icon: ArrowUpRight,   dot: 'bg-amber-500',   label: 'Harvest' },
    TRANSFER_IN:    { icon: ArrowDownRight, dot: 'bg-blue-500',    label: 'Transfer in' },
    TRANSFER_OUT:   { icon: ArrowUpRight,   dot: 'bg-violet-500',  label: 'Transfer out' },
    ADJUSTMENT:     { icon: SlidersHorizontal, dot: 'bg-gray-500', label: 'Adjustment' },
    VOID:           { icon: ArrowDownRight, dot: 'bg-gray-400',    label: 'Void' },
};

export default function MovementsTab({ pondId }) {
    const [page, setPage] = useState(0);
    const { data, loading, error } = usePondMovements(pondId, { page, size: PAGE_SIZE });

    const rows = data?.content ?? [];
    const hasNext = data?.hasNext ?? false;
    const hasPrev = data?.hasPrev ?? false;

    return (
        <div className="space-y-4">
            <TimelineList
                items={rows}
                loading={loading}
                error={error}
                emptyIcon={ArrowRightLeft}
                emptyTitle="No movements yet"
                emptyDescription="Stock movements appear here as you stock, harvest, transfer or adjust."
                renderItem={(m) => {
                    const meta = TYPE_META[m.movementType] || { icon: Activity, dot: 'bg-gray-400', label: m.movementType };
                    const sign = Number(m.quantityDelta) > 0 ? '+' : '';
                    return (
                        <TimelineRow
                            dotClass={meta.dot}
                            title={
                                <span>
                                    {meta.label} · {sign}{formatNumber(m.quantityDelta)} {m.species}
                                </span>
                            }
                            subtitle={
                                <span>
                                    {formatDate(m.occurredOn)}
                                    {m.reason ? ` · ${m.reason}` : ''}
                                    {m.recordedByName ? ` · ${m.recordedByName}` : ''}
                                </span>
                            }
                        />
                    );
                }}
            />
            <PaginationControls
                pageNumber={page + 1}
                itemCount={rows.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                loading={loading}
                itemLabel="movement"
            />
        </div>
    );
}