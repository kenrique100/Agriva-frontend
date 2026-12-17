import { useMemo, useState } from 'react';
import { TrendingUp } from 'lucide-react';
import { useGrowthSamples } from '@/hooks/useFisheryOps';
import { formatDate, formatNumber } from '@/utils/formatters';
import { stageLabel } from '@/utils/fishStages';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import PaginationControls from '@/components/shared/PaginationControls';
import TimelineList, { TimelineRow } from '@/components/fishery/TimelineList';
import UserName from '@/components/fishery/UserName';
import WeightChart from '@/components/fishery/WeightChart';
import FisheryExportButton from '@/components/fishery/FisheryExportButton';

const PAGE_SIZE = 50;

export default function GrowthSamplesTab({ pondId, isMaster, onRecord }) {
    const [page, setPage] = useState(0);
    const { data, loading, error } = useGrowthSamples(pondId, page, PAGE_SIZE);
    const rows = data?.content ?? [];
    const hasNext = data?.hasNext ?? false;
    const hasPrev = data?.hasPrevious ?? false;

    const { adg, nextDue } = useMemo(() => {
        // Sort ascending to compute ADG between the last two samples
        const sorted = [...rows].sort((a, b) => a.sampledAt.localeCompare(b.sampledAt));
        if (sorted.length < 2) return { adg: null, nextDue: null };
        const last = sorted[sorted.length - 1];
        const prev = sorted[sorted.length - 2];
        if (last.species !== prev.species) return { adg: null, nextDue: null };
        const days = Math.max(1, Math.round((new Date(last.sampledAt) - new Date(prev.sampledAt)) / 86400000));
        const gain = Number(last.averageWeightG) - Number(prev.averageWeightG);
        if (!Number.isFinite(gain) || days <= 0) return { adg: null, nextDue: null };
        const adgValue = gain / days;
        // Next sample due: 14 days after last sample
        const lastDate = new Date(last.sampledAt);
        const due = new Date(lastDate.getTime() + 14 * 86400000);
        return { adg: adgValue, nextDue: due };
    }, [rows]);

    return (
        <div className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-emerald-600 shrink-0" /> Growth samples
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Sample weights drive stage and biomass calculations.
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                    {adg != null && (
                        <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-200">
                            ADG: {adg.toFixed(2)} g/day
                        </Badge>
                    )}
                    {nextDue && (
                        <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-200">
                            Next sample: {nextDue.toLocaleDateString()}
                        </Badge>
                    )}
                    <FisheryExportButton
                        endpoint="samples"
                        label="Export CSV"
                        title="Export growth samples"
                        description="Downloads growth samples for the whole farm in the selected range. Backend export is farm-wide, not per-pond."
                        variant="outline"
                        size="sm"
                        className="bg-white"
                    />
                    {isMaster && (
                        <Button size="sm" onClick={onRecord} className="bg-primary-600 hover:bg-primary-700">
                            Record
                        </Button>
                    )}
                </div>
            </div>

            <WeightChart samples={rows} />

            <TimelineList
                items={rows}
                loading={loading}
                error={error}
                emptyIcon={TrendingUp}
                emptyTitle="No samples yet"
                emptyDescription="Record a sample to start tracking growth."
                renderItem={(r) => (
                    <TimelineRow
                        dotClass="bg-emerald-500"
                        title={`${r.species} · ${formatNumber(r.averageWeightG, { maximumFractionDigits: 2 })} g (n=${r.sampleSize})`}
                        subtitle={
                            <span>
                                {formatDate(r.sampledAt)}
                                {' · '}
                                <UserName id={r.recordedByUserId} name={r.recordedByName} />
                            </span>
                        }
                        chip={r.stage ? <Badge variant="outline" className="text-[10px]">{stageLabel(r.stage)}</Badge> : null}
                    />
                )}
            />

            <PaginationControls
                pageNumber={page + 1} itemCount={rows.length}
                hasNext={hasNext} hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                loading={loading} itemLabel="sample"
            />
        </div>
    );
}