import { useState } from 'react';
import { Package } from 'lucide-react';
import { formatDate, formatNumber } from '@/utils/formatters';
import { useHarvests } from '@/hooks/useHarvests';
import PaginationControls from '@/components/shared/PaginationControls';
import TimelineList, { TimelineRow } from './TimelineList';
import UserName from './UserName';

const PAGE_SIZE = 20;

export default function HarvestsTab({ pondId }) {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useHarvests(pondId, page, PAGE_SIZE);

    const rows = data?.content ?? [];
    const hasNext = data?.hasNext ?? false;
    const hasPrev = data?.hasPrev ?? false;

    return (
        <div className="space-y-4">
            <TimelineList
                items={rows}
                loading={loading}
                error={error}
                emptyIcon={Package}
                emptyTitle="No harvests yet"
                emptyDescription="Record the first harvest from the Stock tab."
                renderItem={(h) => {
                    const voided = h.voided === true;
                    return (
                        <TimelineRow
                            dotClass={voided ? 'bg-gray-300' : 'bg-amber-500'}
                            title={
                                <span className={voided ? 'line-through opacity-60' : ''}>
                                    {formatNumber(h.quantity)} {h.species}
                                    {h.totalWeightKg != null && ` · ${formatNumber(h.totalWeightKg, { maximumFractionDigits: 2 })} kg`}
                                </span>
                            }
                            subtitle={
                                <span>
                                    {formatDate(h.harvestedAt)}
                                    {h.buyer ? ` · ${h.buyer}` : ''}
                                    {' · '}
                                    <UserName id={h.createdByUserId} name={h.createdByName} />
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
                itemLabel="harvest"
            />
        </div>
    );
}