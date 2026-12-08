import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Utensils, ExternalLink } from 'lucide-react';
import { useFeedings } from '@/hooks/useFeedings';
import { formatDate, formatNumber } from '@/utils/formatters';
import { Button } from '@/components/ui/button';
import PaginationControls from '@/components/shared/PaginationControls';
import TimelineList, { TimelineRow } from '@/components/fishery/TimelineList';

const PAGE_SIZE = 20;

export default function FeedingsTab({ pondId, onRecord, isMaster }) {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useFeedings(page, PAGE_SIZE, 'FISHERY', pondId);
    const rows = data?.content ?? [];
    const hasNext = data?.hasNext ?? false;
    const hasPrev = data?.hasPrev ?? false;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Utensils className="h-5 w-5 text-blue-600" /> Feedings
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">Feed given to this pond.</p>
                </div>
                <div className="flex gap-2">
                    {isMaster && (
                        <Button size="sm" onClick={onRecord} className="bg-primary-600 hover:bg-primary-700">
                            Feed
                        </Button>
                    )}
                    <Link to={`/feeding/feedings?consumerType=FISHERY&consumerId=${pondId}`}>
                        <Button variant="outline" size="sm">
                            View all <ExternalLink className="h-3 w-3 ml-1" />
                        </Button>
                    </Link>
                </div>
            </div>

            <TimelineList
                items={rows}
                loading={loading}
                error={error}
                emptyIcon={Utensils}
                emptyTitle="No feedings yet"
                emptyDescription="Feeding records appear here as they are logged."
                renderItem={(f) => (
                    <TimelineRow
                        dotClass="bg-blue-500"
                        title={`${formatNumber(f.quantityKg, { maximumFractionDigits: 2 })} kg`}
                        subtitle={
                            <span>
                                {formatDate(f.fedAt)}
                                {f.notes ? ` · ${f.notes}` : ''}
                            </span>
                        }
                    />
                )}
            />

            <PaginationControls
                pageNumber={page + 1} itemCount={rows.length}
                hasNext={hasNext} hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                loading={loading} itemLabel="feeding"
            />
        </div>
    );
}