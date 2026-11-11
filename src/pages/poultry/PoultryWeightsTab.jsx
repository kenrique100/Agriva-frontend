import { useEffect, useState } from 'react';
import { usePoultryWeights } from '@/hooks/usePoultryMetrics';
import { formatDate } from '@/utils/formatters';
import { Scale, Plus, AlertTriangle, TrendingUp, TrendingDown } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';

import RecordWeightSampleDialog from './RecordWeightSampleDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

/**
 * Compute delta between consecutive samples. The backend returns sorted
 * `sampledAt DESC`, so row i+1 is chronologically the next-older sample.
 */
function deltaFor(records, idx) {
    const cur = Number(records[idx].averageWeightG);
    const prev = records[idx + 1];
    if (!prev) return null;
    const prevWeight = Number(prev.averageWeightG);
    if (!Number.isFinite(cur) || !Number.isFinite(prevWeight)) return null;
    return cur - prevWeight;
}

export default function PoultryWeightsTab({
                                              batch,
                                              isMaster,
                                              onBatchChanged,
                                          }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = usePoultryWeights(
        batch?.id, page, PAGE_SIZE
    );

    const records    = res?.content || [];
    const hasNext    = res?.hasNext === true;
    const hasPrev    = res?.hasPrevious === true;
    const pageNumber = (res?.page ?? page) + 1;

    const [showRecord, setShowRecord] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleSaved = () => {
        setShowRecord(false);
        setFlash({ type: 'success', text: 'Weight sample recorded — batch average updated.' });
        refetch();
        onBatchChanged?.();
    };

    const isActive = batch?.status === 'ACTIVE';
    const noBaseline = batch?.initialAvgWeightG == null;

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Scale className="h-5 w-5 text-emerald-600" />
                        Weight Samples
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Each sample updates the batch's average weight. The first sample also seeds the FCR baseline.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowRecord(true)}
                        disabled={!isActive}
                        className="bg-primary-600 hover:bg-primary-700"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Sample
                    </Button>
                )}
            </div>

            {!isActive && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        This batch is <strong>{batch.status}</strong>. Weight samples can only be
                        recorded on ACTIVE batches.
                    </span>
                </div>
            )}

            {isActive && noBaseline && (
                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                    Recording the first weight sample will seed the FCR baseline.
                </div>
            )}

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Avg Weight</TableHead>
                            <TableHead className="text-right">Δ vs Previous</TableHead>
                            <TableHead className="text-right">Sample Size</TableHead>
                            <TableHead className="hidden md:table-cell">Recorded By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8">Loading…</TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={5} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : records.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={5} className="p-0">
                                    <EmptyState
                                        icon={Scale}
                                        title="No weight samples yet"
                                        description={
                                            isMaster && isActive
                                                ? 'Record your first sample to start tracking growth.'
                                                : 'No weight samples recorded for this batch.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.map((r, idx) => {
                                const delta = deltaFor(records, idx);
                                return (
                                    <TableRow key={r.id}>
                                        <TableCell className="text-sm whitespace-nowrap">
                                            {formatDate(r.sampledAt)}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {fmtWeight(r.averageWeightG)}
                                        </TableCell>
                                        <TableCell className="text-right text-sm">
                                            {delta == null ? (
                                                <span className="text-muted-foreground">—</span>
                                            ) : delta > 0 ? (
                                                <span className="text-emerald-700 font-medium inline-flex items-center gap-1">
                                                    <TrendingUp className="h-3 w-3" />
                                                    +{delta.toLocaleString(undefined, {
                                                    maximumFractionDigits: 2,
                                                })} g
                                                </span>
                                            ) : delta < 0 ? (
                                                <span className="text-red-700 font-medium inline-flex items-center gap-1">
                                                    <TrendingDown className="h-3 w-3" />
                                                    {delta.toLocaleString(undefined, {
                                                        maximumFractionDigits: 2,
                                                    })} g
                                                </span>
                                            ) : (
                                                <span className="text-muted-foreground">0 g</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right text-sm">
                                            {fmtNum(r.sampleSize)}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                                            {r.recordedByUserId
                                                ? r.recordedByUserId.slice(0, 8)
                                                : '—'}
                                        </TableCell>
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={records.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="sample"
            />

            {showRecord && (
                <RecordWeightSampleDialog
                    open={showRecord}
                    onClose={() => setShowRecord(false)}
                    onSaved={handleSaved}
                    batch={batch}
                />
            )}
        </div>
    );
}