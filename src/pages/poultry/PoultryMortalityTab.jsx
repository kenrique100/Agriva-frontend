import { useEffect, useState } from 'react';
import { usePoultryMortality } from '@/hooks/usePoultryMetrics';
import { formatDate } from '@/utils/formatters';
import { Activity, Plus, AlertTriangle } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';

import RecordPoultryMortalityDialog from './RecordPoultryMortalityDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());

export default function PoultryMortalityTab({
                                                batch,
                                                isMaster,
                                                onBatchChanged,
                                            }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = usePoultryMortality(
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
        setFlash({ type: 'success', text: 'Mortality recorded — batch count decremented.' });
        refetch();
        onBatchChanged?.();
    };

    const isActive = batch?.status === 'ACTIVE';

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Activity className="h-5 w-5 text-red-600" />
                        Mortality Records
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Each record decrements the batch's current headcount.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowRecord(true)}
                        disabled={!isActive}
                        className="bg-primary-600 hover:bg-primary-700"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Mortality
                    </Button>
                )}
            </div>

            {!isActive && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        This batch is <strong>{batch.status}</strong>. Mortality can only be recorded on
                        ACTIVE batches.
                    </span>
                </div>
            )}

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Quantity</TableHead>
                            <TableHead>Suspected Cause</TableHead>
                            <TableHead className="hidden md:table-cell">Recorded By</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8">Loading…</TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={4} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : records.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={4} className="p-0">
                                    <EmptyState
                                        icon={Activity}
                                        title="No mortality recorded"
                                        description={
                                            isMaster && isActive
                                                ? 'No birds have been recorded as lost from this batch yet.'
                                                : 'No mortality records for this batch.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.map((r) => (
                                <TableRow key={r.id}>
                                    <TableCell className="text-sm whitespace-nowrap">
                                        {formatDate(r.recordedAt)}
                                    </TableCell>
                                    <TableCell className="text-right font-semibold text-red-600">
                                        -{fmtNum(r.quantity)}
                                    </TableCell>
                                    <TableCell
                                        className="text-sm text-muted-foreground max-w-[280px] truncate"
                                        title={r.suspectedCause || ''}
                                    >
                                        {r.suspectedCause || '—'}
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
                itemLabel="record"
            />

            {showRecord && (
                <RecordPoultryMortalityDialog
                    open={showRecord}
                    onClose={() => setShowRecord(false)}
                    onSaved={handleSaved}
                    batch={batch}
                />
            )}
        </div>
    );
}