import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useFetch } from '@/hooks/useFetch';
import { useFarmStore } from '@/hooks/useProductions';
import { formatCurrency, formatDate, formatDateTime } from '@/utils/formatters';
import {
    Plus, Factory, Package, Info,
} from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle,
} from '@/components/ui/dialog';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import FeedStoreCard from '@/components/feeding/FeedStoreCard';

import CreateProductionDialog from './CreateProductionDialog';

const PAGE_SIZE = 20;

const fmtKg = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 4 })} kg`;

export default function Productions() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const currency = user?.preferredCurrency || 'XAF';

    const productionEnabled = isEnabled('feeding', 'production');

    const [page, setPage] = useState(0);
    const [showDetails, setShowDetails] = useState(null);

    const {
        data: batchRes, loading, error, refetch: refetchBatches,
    } = useFetch(
        productionEnabled
            ? `/feeding/productions?page=${page}&size=${PAGE_SIZE}`
            : null
    );

    const {
        data: store, loading: storeLoading, error: storeError,
        refetch: refetchStore,
    } = useFarmStore(productionEnabled);

    const batches     = batchRes?.content || [];
    const hasNext     = batchRes?.hasNext === true;
    const hasPrev     = batchRes?.hasPrevious === true;
    const pageNumber  = (batchRes?.page ?? page) + 1;
    const bagSizeKg   = Number(store?.bagSizeKg ?? 50);

    const [showCreate, setShowCreate] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!productionEnabled) {
        return (
            <FeatureNotAvailable
                title="Feed Productions"
                message="Feed production is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleCreateSaved = (created) => {
        setShowCreate(false);
        setFlash({
            type: 'success',
            text: `Produced ${created?.producedKg ?? '—'} kg from "${created?.formulationName ?? ''}" — ${created?.numberOfBags ?? 0} bags + ${created?.bulkRemainderKg ?? 0} kg bulk.`,
        });
        refetchBatches();
        refetchStore();
    };

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Productions &amp; Farm Store</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Turn formulations into physical feed bags. Every batch is immutable and adds to the farm store.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New Production
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {/* Store card */}
            <FeedStoreCard
                store={store}
                loading={storeLoading}
                error={storeError}
                onRefresh={refetchStore}
            />

            {/* Batches table */}
            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Formulation</TableHead>
                            <TableHead className="text-right">Produced</TableHead>
                            <TableHead>Bags</TableHead>
                            <TableHead className="text-right hidden md:table-cell">Cost</TableHead>
                            <TableHead className="hidden md:table-cell">Notes</TableHead>
                            <TableHead className="text-right w-[80px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8">Loading…</TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={7} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : batches.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={7} className="p-0">
                                    <EmptyState
                                        icon={Factory}
                                        title="No production batches yet"
                                        description={
                                            isMaster
                                                ? 'Produce your first batch from a formulation to add feed to the farm store.'
                                                : 'Ask your farm admin to run a production batch.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            batches.map((b) => (
                                <TableRow key={b.id}>
                                    <TableCell className="text-sm">
                                        {formatDate(b.productionDate)}
                                    </TableCell>
                                    <TableCell className="font-medium">
                                        {b.formulationName}
                                        <div className="text-[11px] text-muted-foreground font-mono">
                                            {b.formulationId?.slice(0, 8)}
                                        </div>
                                    </TableCell>
                                    <TableCell className="text-right font-semibold">
                                        {fmtKg(b.producedKg)}
                                    </TableCell>
                                    <TableCell className="text-sm">
                                        <span className="inline-flex items-center gap-1">
                                            <Package className="h-3.5 w-3.5 text-muted-foreground" />
                                            {b.numberOfBags} × {Number(b.bagSizeKg)} kg
                                            {Number(b.bulkRemainderKg) > 0 && (
                                                <span className="text-muted-foreground">
                                                    {' '}+ {fmtKg(b.bulkRemainderKg)}
                                                </span>
                                            )}
                                        </span>
                                    </TableCell>
                                    <TableCell className="text-right text-sm hidden md:table-cell">
                                        {b.costTotal != null
                                            ? formatCurrency(b.costTotal, currency)
                                            : <span className="text-muted-foreground">—</span>}
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell max-w-[200px] truncate">
                                        {b.notes || '—'}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={() => setShowDetails(b)}
                                        >
                                            <Info className="h-4 w-4" />
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={batches.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="batch"
            />

            {/* Details dialog */}
            <Dialog open={!!showDetails} onOpenChange={(o) => !o && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[500px]">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <Package className="h-5 w-5 text-primary-600" />
                            Production Batch
                        </DialogTitle>
                    </DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Formulation
                                </p>
                                <Link
                                    to={`/feeding/formulations/${showDetails.formulationId}`}
                                    onClick={() => setShowDetails(null)}
                                    className="font-medium text-primary-700 hover:underline"
                                >
                                    {showDetails.formulationName}
                                </Link>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Production Date
                                </p>
                                <p className="font-medium">{formatDate(showDetails.productionDate)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Produced
                                </p>
                                <p className="font-semibold">{fmtKg(showDetails.producedKg)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Bag Size
                                </p>
                                <p className="font-medium">{Number(showDetails.bagSizeKg)} kg</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Full Bags
                                </p>
                                <p className="font-medium">{showDetails.numberOfBags}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Bulk Remainder
                                </p>
                                <p className="font-medium">{fmtKg(showDetails.bulkRemainderKg)}</p>
                            </div>
                            <div>
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Total Cost
                                </p>
                                <p className="font-medium">
                                    {showDetails.costTotal != null
                                        ? formatCurrency(showDetails.costTotal, currency)
                                        : '—'}
                                </p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-xs font-semibold text-muted-foreground uppercase">
                                    Notes
                                </p>
                                <p className="font-medium whitespace-pre-wrap">
                                    {showDetails.notes || <span className="text-muted-foreground italic">None</span>}
                                </p>
                            </div>
                            <div className="col-span-2 border-t pt-3 mt-1 text-xs text-muted-foreground">
                                Created {formatDateTime(showDetails.createdAt)}
                                {showDetails.createdByUserId && (
                                    <> by user {showDetails.createdByUserId.slice(0, 8)}</>
                                )}
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Create dialog */}
            {showCreate && (
                <CreateProductionDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={handleCreateSaved}
                    bagSizeKg={bagSizeKg}
                />
            )}
        </div>
    );
}