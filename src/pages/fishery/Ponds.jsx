import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePonds } from '@/hooks/usePonds';
import api from '@/services/api';
import { Plus, Waves, ChevronRight, Edit, Trash2, Fish } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import ConfirmDialog from '@/components/ui/Confirm-Dialog';

import CreatePondDialog from './CreatePondDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) =>
    v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 });

/**
 * Compact species + headcount summary used in the list. Prefers the pond
 * detail's `stock` (fetched via N+1), falls back to a muted dash.
 */
function StockCell({ stock, loading }) {
    if (loading) {
        return <span className="text-xs text-muted-foreground">Loading…</span>;
    }
    if (!stock || stock.totalQuantity === 0) {
        return <span className="text-xs text-muted-foreground italic">No stock</span>;
    }
    return (
        <div className="flex items-center gap-2">
            <Fish className="h-3.5 w-3.5 text-blue-500" />
            <span className="text-sm font-semibold">
                {fmtNum(stock.totalQuantity)}
            </span>
            <span className="text-xs text-muted-foreground truncate max-w-[140px]" title={stock.species?.join(', ')}>
                {stock.species?.join(', ') || ''}
            </span>
        </div>
    );
}

export default function Ponds() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    const { data: response, loading, error, refetch } = usePonds(
        isEnabled('fishery')
            ? page
            : null,
        PAGE_SIZE
    );

    const ponds      = response?.content || [];
    const hasNext    = response?.hasNext === true;
    const hasPrev    = response?.hasPrevious === true;
    const pageNumber = (response?.page ?? page) + 1;

    // N+1 stock summary fetch: one GET /ponds/{id} per row on the current page.
    const [stockByPondId, setStockByPondId] = useState({});
    const [stockLoading, setStockLoading] = useState(false);

    useEffect(() => {
        if (!ponds.length) { setStockByPondId({}); return; }

        let cancelled = false;
        setStockLoading(true);

        Promise.all(
            ponds.map((p) =>
                api.get(`/fishery/ponds/${p.id}`)
                    .then((r) => [p.id, r.data?.stock || null])
                    .catch(() => [p.id, null])
            )
        ).then((entries) => {
            if (!cancelled) {
                setStockByPondId(Object.fromEntries(entries));
                setStockLoading(false);
            }
        });

        return () => { cancelled = true; };
    }, [ponds]);

    const [showCreate, setShowCreate] = useState(false);
    const [editingPond, setEditingPond] = useState(null);
    const [deletingPond, setDeletingPond] = useState(null);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!isEnabled('fishery')) {
        return (
            <FeatureNotAvailable
                title="Fishery"
                message="The Fishery module is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleDelete = async () => {
        if (!deletingPond) return;
        setDeletingBusy(true);
        try {
            await api.delete(`/fishery/ponds/${deletingPond.id}`);
            setFlash({ type: 'success', text: `Pond "${deletingPond.name}" deleted.` });
            setDeletingPond(null);
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to delete pond.' });
            setDeletingPond(null);
        } finally {
            setDeletingBusy(false);
        }
    };

    const columnCount = isMaster ? 6 : 5;

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Ponds</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage your aquaculture ponds and their live stock.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New Pond
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead className="hidden md:table-cell">Location</TableHead>
                            <TableHead className="text-right">Area (m²)</TableHead>
                            <TableHead className="text-right hidden md:table-cell">Depth (m)</TableHead>
                            <TableHead>Stock</TableHead>
                            {isMaster && <TableHead className="text-right w-[140px]">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="text-center py-8">
                                    Loading…
                                </TableCell>
                            </TableRow>
                        ) : error ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="text-center py-8 text-red-500">
                                    {error}
                                </TableCell>
                            </TableRow>
                        ) : ponds.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState
                                        icon={Waves}
                                        title="No ponds yet"
                                        description={
                                            isMaster
                                                ? 'Create your first pond to start tracking stock and feedings.'
                                                : 'Ask your farm admin to create a pond for this farm.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            ponds.map((p) => (
                                <TableRow key={p.id}>
                                    <TableCell className="font-medium">
                                        <Link
                                            to={`/fishery/ponds/${p.id}`}
                                            className="text-gray-900 hover:text-primary-600"
                                        >
                                            {p.name}
                                        </Link>
                                    </TableCell>
                                    <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                                        {p.location || '—'}
                                    </TableCell>
                                    <TableCell className="text-right text-sm">
                                        {p.surfaceAreaM2 != null ? fmtNum(p.surfaceAreaM2) : '—'}
                                    </TableCell>
                                    <TableCell className="text-right text-sm hidden md:table-cell">
                                        {p.depthM != null ? fmtNum(p.depthM) : '—'}
                                    </TableCell>
                                    <TableCell>
                                        <StockCell
                                            stock={stockByPondId[p.id]}
                                            loading={stockLoading && !stockByPondId[p.id]}
                                        />
                                    </TableCell>
                                    {isMaster && (
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Link to={`/fishery/ponds/${p.id}`}>
                                                    <Button variant="ghost" size="icon" title="View">
                                                        <ChevronRight className="h-4 w-4" />
                                                    </Button>
                                                </Link>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    title="Edit"
                                                    onClick={() => setEditingPond(p)}
                                                >
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-red-500"
                                                    title="Delete"
                                                    onClick={() => setDeletingPond(p)}
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    )}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={ponds.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="pond"
            />

            {showCreate && (
                <CreatePondDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(created) => {
                        setShowCreate(false);
                        setFlash({ type: 'success', text: `Pond "${created?.name || ''}" created.` });
                        refetch();
                    }}
                />
            )}

            {editingPond && (
                <CreatePondDialog
                    open={!!editingPond}
                    pond={editingPond}
                    onClose={() => setEditingPond(null)}
                    onSaved={(updated) => {
                        setEditingPond(null);
                        setFlash({ type: 'success', text: `Pond "${updated?.name || ''}" updated.` });
                        refetch();
                    }}
                />
            )}

            <ConfirmDialog
                open={!!deletingPond}
                onClose={() => !deletingBusy && setDeletingPond(null)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete Pond"
                description={`Delete "${deletingPond?.name || ''}"? This soft-deletes the pond and hides it from all lists. Historical feedings, mortality records, and growth samples remain in the database for audit but the pond can no longer be fed to.`}
                buttonLabel="Delete Pond"
            />
        </div>
    );
}