import { useEffect, useState } from 'react';
import { usePoultryEggs } from '@/hooks/usePoultryMetrics';
import { formatDate } from '@/utils/formatters';
import { Shell, Plus, AlertTriangle } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';

import RecordEggsDialog from './RecordEggsDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());

export default function PoultryEggsTab({
                                           batch,
                                           isMaster,
                                       }) {
    const [page, setPage] = useState(0);
    const { data: res, loading, error, refetch } = usePoultryEggs(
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
        setFlash({ type: 'success', text: 'Egg record created.' });
        refetch();
    };

    const isActive = batch?.status === 'ACTIVE';

    return (
        <div className="space-y-4">
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="text-base font-semibold flex items-center gap-2">
                        <Shell className="h-5 w-5 text-amber-600" />
                        Egg Production
                    </h3>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Daily egg collections for this {batch?.species} batch.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        size="sm"
                        onClick={() => setShowRecord(true)}
                        disabled={!isActive}
                        className="bg-primary-600 hover:bg-primary-700"
                    >
                        <Plus className="h-4 w-4 mr-1" /> Record Eggs
                    </Button>
                )}
            </div>

            {!isActive && (
                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                    <span>
                        Egg production can only be recorded on ACTIVE batches.
                    </span>
                </div>
            )}

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead className="text-right">Collected</TableHead>
                            <TableHead className="text-right">Broken</TableHead>
                            <TableHead className="text-right">Net Good</TableHead>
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
                                        icon={Shell}
                                        title="No egg records yet"
                                        description={
                                            isMaster && isActive
                                                ? 'Record your first collection to start tracking output.'
                                                : 'No egg records for this batch.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            records.map((r) => {
                                const net = (r.eggsCollected ?? 0) - (r.brokenEggs ?? 0);
                                return (
                                    <TableRow key={r.id}>
                                        <TableCell className="text-sm whitespace-nowrap">
                                            {formatDate(r.recordedAt)}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold">
                                            {fmtNum(r.eggsCollected)}
                                        </TableCell>
                                        <TableCell className="text-right text-sm">
                                            {r.brokenEggs > 0 ? (
                                                <Badge variant="outline" className="text-xs border-red-200 text-red-700 bg-red-50">
                                                    {fmtNum(r.brokenEggs)}
                                                </Badge>
                                            ) : (
                                                <span className="text-muted-foreground">0</span>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-right font-semibold text-emerald-700">
                                            {fmtNum(net)}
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
                itemLabel="record"
            />

            {showRecord && (
                <RecordEggsDialog
                    open={showRecord}
                    onClose={() => setShowRecord(false)}
                    onSaved={handleSaved}
                    batch={batch}
                />
            )}
        </div>
    );
}