import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePoultryHouses } from '@/hooks/usePoultry';
import api from '@/services/api';
import { Plus, Home, ChevronRight, Edit, Trash2, Bird } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import PaginationControls from '@/components/shared/PaginationControls';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import ConfirmDialog from '@/components/ui/Confirm-Dialog';
import PoultrySpeciesBadge from '@/components/poultry/PoultrySpeciesBadge';

import CreatePoultryHouseDialog from './CreatePoultryHouseDialog';

const PAGE_SIZE = 20;

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());

function SummaryCell({ summary, loading }) {
    if (loading) {
        return <span className="text-xs text-muted-foreground">Loading…</span>;
    }
    if (!summary || summary.totalCurrentCount === 0) {
        return <span className="text-xs text-muted-foreground italic">No active batches</span>;
    }
    return (
        <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
                <Bird className="h-3.5 w-3.5 text-orange-500" />
                <span className="text-sm font-semibold">{fmtNum(summary.totalCurrentCount)}</span>
                <span className="text-xs text-muted-foreground">
                    / {fmtNum(summary.totalInitialCount)} initial
                </span>
            </div>
            <div className="flex flex-wrap gap-1">
                {(summary.species || []).map((s) => (
                    <PoultrySpeciesBadge key={s} species={s} />
                ))}
            </div>
        </div>
    );
}

export default function PoultryHouses() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    const { data: response, loading, error, refetch } = usePoultryHouses(
        isEnabled('poultry') ? page : null,
        PAGE_SIZE
    );

    const houses     = response?.content || [];
    const hasNext    = response?.hasNext === true;
    const hasPrev    = response?.hasPrevious === true;
    const pageNumber = (response?.page ?? page) + 1;

    // N+1 summary fetch — one GET /houses/{id} per row on the current page.
    const [summaryById, setSummaryById] = useState({});
    const [summaryLoading, setSummaryLoading] = useState(false);

    useEffect(() => {
        if (!houses.length) { setSummaryById({}); return; }
        let cancelled = false;
        setSummaryLoading(true);

        Promise.all(
            houses.map((h) =>
                api.get(`/poultry/houses/${h.id}`)
                    .then((r) => [h.id, r.data?.batches || null])
                    .catch(() => [h.id, null])
            )
        ).then((entries) => {
            if (!cancelled) {
                setSummaryById(Object.fromEntries(entries));
                setSummaryLoading(false);
            }
        });

        return () => { cancelled = true; };
    }, [houses]);

    const [showCreate, setShowCreate] = useState(false);
    const [editingHouse, setEditingHouse] = useState(null);
    const [deletingHouse, setDeletingHouse] = useState(null);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!isEnabled('poultry')) {
        return (
            <FeatureNotAvailable
                title="Poultry"
                message="The Poultry module is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const handleDelete = async () => {
        if (!deletingHouse) return;
        setDeletingBusy(true);
        try {
            await api.delete(`/poultry/houses/${deletingHouse.id}`);
            setFlash({ type: 'success', text: `House "${deletingHouse.name}" deleted.` });
            setDeletingHouse(null);
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to delete house.' });
            setDeletingHouse(null);
        } finally {
            setDeletingBusy(false);
        }
    };

    const columnCount = isMaster ? 6 : 5;

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Poultry Houses</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage your houses and the flocks raised in them.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New House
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
                            <TableHead className="text-right">Capacity</TableHead>
                            <TableHead>Active Batches</TableHead>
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
                        ) : houses.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState
                                        icon={Home}
                                        title="No poultry houses yet"
                                        description={
                                            isMaster
                                                ? 'Create your first house to start tracking flocks and feed.'
                                                : 'Ask your farm admin to create a house for this farm.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            houses.map((h) => {
                                const summary = summaryById[h.id];
                                return (
                                    <TableRow key={h.id}>
                                        <TableCell className="font-medium">
                                            <Link
                                                to={`/poultry/houses/${h.id}`}
                                                className="text-gray-900 hover:text-primary-600"
                                            >
                                                {h.name}
                                            </Link>
                                        </TableCell>
                                        <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                                            {h.location || '—'}
                                        </TableCell>
                                        <TableCell className="text-right text-sm">
                                            {h.capacity != null ? fmtNum(h.capacity) : '—'}
                                        </TableCell>
                                        <TableCell>
                                            <SummaryCell
                                                summary={summary}
                                                loading={summaryLoading && !summary}
                                            />
                                        </TableCell>
                                        {isMaster && (
                                            <TableCell className="text-right">
                                                <div className="flex justify-end gap-1">
                                                    <Link to={`/poultry/houses/${h.id}`}>
                                                        <Button variant="ghost" size="icon" title="View">
                                                            <ChevronRight className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        title="Edit"
                                                        onClick={() => setEditingHouse(h)}
                                                    >
                                                        <Edit className="h-4 w-4" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="text-red-500"
                                                        title="Delete"
                                                        onClick={() => setDeletingHouse(h)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </TableCell>
                                        )}
                                    </TableRow>
                                );
                            })
                        )}
                    </TableBody>
                </Table>
            </div>

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={houses.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="house"
            />

            {showCreate && (
                <CreatePoultryHouseDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(created) => {
                        setShowCreate(false);
                        setFlash({ type: 'success', text: `House "${created?.name || ''}" created.` });
                        refetch();
                    }}
                />
            )}

            {editingHouse && (
                <CreatePoultryHouseDialog
                    open={!!editingHouse}
                    house={editingHouse}
                    onClose={() => setEditingHouse(null)}
                    onSaved={(updated) => {
                        setEditingHouse(null);
                        setFlash({ type: 'success', text: `House "${updated?.name || ''}" updated.` });
                        refetch();
                    }}
                />
            )}

            <ConfirmDialog
                open={!!deletingHouse}
                onClose={() => !deletingBusy && setDeletingHouse(null)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete Poultry House"
                description={`Delete "${deletingHouse?.name || ''}"? This soft-deletes the house and hides it from all lists. Its batches become inaccessible through the API. Historical records remain in the database for audit.`}
                buttonLabel="Delete House"
            />
        </div>
    );
}