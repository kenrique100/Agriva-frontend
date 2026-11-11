import { useEffect, useState } from 'react';
import { useGrowthSamples } from '@/hooks/useFisheryOps';
import { formatDate } from '@/utils/formatters';
import { TrendingUp, Plus, AlertTriangle } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';

import RecordGrowthSampleDialog from './RecordGrowthSampleDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

function stageFor(avgG) {
    const w = Number(avgG);
    if (!Number.isFinite(w) || w <= 0) return null;
    if (w < 50)  return 'FINGERLING';
    if (w < 200) return 'JUVENILE';
    if (w < 500) return 'GROWER';
    return 'ADULT';
}

export default function GrowthSamplesTab({
                                             pondId,
                                             pondName,
                                             stockRows,
                                             isMaster,
                                             onPondChanged,
                                         }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = useGrowthSamples(pondId, page, PAGE_SIZE);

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
        setFlash({ type: 'success', text: 'Growth sample recorded — average weight updated.' });
        refetch();
        onPondChanged?.();
    };

    const noStock = !stockRows || stockRows.every((s) => Number(s.quantity) === 0);

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-emerald-600" />
                        Growth Samples
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Each sample updates the pond's average weight and may shift the dominant stage.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowRecord(true)}
                        disabled={noStock}
                        className="bg-primary-600 hover:bg-primary-700"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Sample
                    </Button>
                )}
            </div>

            {noStock && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        No live stock in this pond. Add stock from the Stock tab before recording growth samples.
                    </span>
                </div>
            )}

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Species</TableHead>
                            <TableHead className="text-right">Avg Weight</TableHead>
                            <TableHead className="text-right">Sample Size</TableHead>
                            <TableHead>Derived Stage</TableHead>
                            <TableHead className="hidden md:table-cell">Recorded By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8">Loading…</TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={6} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : records.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={6} className="p-0">
                                    <EmptyState
                                        icon={TrendingUp}
                                        title="No growth samples yet"
                                        description={
                                            isMaster
                                                ? 'Record a sample to start tracking the flock’s weight progression.'
                                                : 'No growth samples recorded on this pond.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.map((r) => (
                                <TableRow key={r.id}>
                                    <TableCell className="text-sm whitespace-nowrap">
                                        {formatDate(r.sampledAt)}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="text-xs font-mono">
                                            {r.species}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {fmtWeight(r.averageWeightG)}
                                    </TableCell>
                                    <TableCell className="text-right text-sm">
                                        {fmtNum(r.sampleSize)}
                                    </TableCell>
                                    <TableCell>
                                        {stageFor(r.averageWeightG) ? (
                                            <Badge variant="outline" className="text-xs font-mono">
                                                {stageFor(r.averageWeightG)}
                                            </Badge>
                                        ) : '—'}
                                    </TableCell>
                                    <TableCell className="text-xs text-muted-foreground hidden md:table-cell">
                                        {r.recordedByUserId
                                            ? r.recordedByUserId.slice(0, 8)
                                            : '—'}
                                    </TableCell>
                                </TableRow>
                            ))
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
                <RecordGrowthSampleDialog
                    open={showRecord}
                    onClose={() => setShowRecord(false)}
                    onSaved={handleSaved}
                    pondId={pondId}
                    pondName={pondName}
                    stockRows={stockRows}
                />
            )}
        </div>
    );
}