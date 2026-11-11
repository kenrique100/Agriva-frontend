import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePoultryHouse, useHouseBatches } from '@/hooks/usePoultry';
import { useFeedings } from '@/hooks/useFeedings';
import api from '@/services/api';
import { formatDate } from '@/utils/formatters';
import {
    ArrowLeft, Home, MapPin, Users, Layers, Plus, Edit, Trash2,
    AlertTriangle, Utensils, ChevronRight, Egg, ExternalLink,
} from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import FlashBanner from '@/components/shared/FlashBanner';
import EmptyState from '@/components/shared/EmptyState';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import ConfirmDialog from '@/components/ui/Confirm-Dialog';
import PoultrySpeciesBadge from '@/components/poultry/PoultrySpeciesBadge';
import BatchStatusBadge from '@/components/poultry/BatchStatusBadge';
import FeedingsTable from '@/components/feeding/FeedingsTable';

import CreatePoultryHouseDialog from './CreatePoultryHouseDialog';
import CreateBatchDialog from './CreateBatchDialog';

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

export default function PoultryHouseDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: house, loading, error, refetch: refetchHouse } = usePoultryHouse(id);
    const {
        data: batches, loading: batchesLoading, error: batchesError,
        refetch: refetchBatches,
    } = useHouseBatches(id);

    // Preview of the last 10 feedings for this house
    const {
        data: feedingsRes, loading: feedingsLoading, error: feedingsError,
    } = useFeedings(0, 10, 'POULTRY', id);
    const recentFeedings = feedingsRes?.content || [];

    const [showEdit, setShowEdit] = useState(false);
    const [showCreateBatch, setShowCreateBatch] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleDelete = async () => {
        setDeletingBusy(true);
        try {
            await api.delete(`/poultry/houses/${id}`);
            navigate('/poultry/houses', { replace: true });
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to delete house.' });
            setShowDelete(false);
        } finally {
            setDeletingBusy(false);
        }
    };

    if (!isEnabled('poultry')) {
        return (
            <FeatureNotAvailable
                title="Poultry"
                message="The Poultry module is disabled on this server."
            />
        );
    }

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading house…</div>;
    }

    if (error || !house) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">House not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'This house may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/poultry/houses" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Houses
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const summary = house.batches;
    const allBatches = batches || [];
    const activeBatches = allBatches.filter((b) => b.status === 'ACTIVE');
    const closedBatches = allBatches.filter((b) => b.status !== 'ACTIVE');

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/poultry/houses')}
                className="-ml-2"
            >
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Houses
            </Button>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start gap-4">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <Home className="h-6 w-6 text-orange-600" />
                            <h1 className="text-2xl font-bold tracking-tight">{house.name}</h1>
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-2">
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {house.location || 'No location set'}
                            </span>
                            {house.capacity != null && (
                                <span className="inline-flex items-center gap-1">
                                    <Users className="h-4 w-4" />
                                    Capacity {fmtNum(house.capacity)}
                                </span>
                            )}
                        </div>
                    </div>
                    {isMaster && (
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                <Edit className="h-4 w-4 mr-1" /> Edit
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setShowDelete(true)}
                            >
                                <Trash2 className="h-4 w-4 mr-1" /> Delete
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <div className="rounded-2xl border shadow-sm bg-white p-5 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-orange-50 flex items-center justify-center shrink-0">
                        <Egg className="h-5 w-5 text-orange-600" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Current Headcount
                        </p>
                        <p className="text-xl font-extrabold tracking-tight mt-0.5">
                            {summary ? fmtNum(summary.totalCurrentCount) : '0'}
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-slate-50 flex items-center justify-center shrink-0">
                        <Users className="h-5 w-5 text-slate-600" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Initial Headcount
                        </p>
                        <p className="text-sm font-medium mt-0.5">
                            {summary ? fmtNum(summary.totalInitialCount) : '0'}
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-emerald-50 flex items-center justify-center shrink-0">
                        <Layers className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Active Batches
                        </p>
                        <p className="text-sm font-medium mt-0.5">
                            {summary ? summary.batchCount : 0}
                        </p>
                    </div>
                </div>

                <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-lg bg-violet-50 flex items-center justify-center shrink-0">
                        <Egg className="h-5 w-5 text-violet-600" />
                    </div>
                    <div className="min-w-0">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Species
                        </p>
                        <div className="flex flex-wrap gap-1 mt-1">
                            {(summary?.species || []).length > 0
                                ? summary.species.map((s) => (
                                    <PoultrySpeciesBadge key={s} species={s} />
                                ))
                                : <span className="text-sm text-muted-foreground">—</span>}
                        </div>
                    </div>
                </div>

                {summary?.averageWeightG != null && (
                    <div className="col-span-2 md:col-span-4 border-t pt-3 mt-1">
                        <span className="text-xs text-muted-foreground">Weighted average weight:</span>{' '}
                        <span className="text-sm font-semibold">{fmtWeight(summary.averageWeightG)}</span>
                        {summary.dominantStage && (
                            <>
                                <span className="text-xs text-muted-foreground ml-4">Dominant stage:</span>{' '}
                                <span className="text-sm font-semibold">{summary.dominantStage}</span>
                            </>
                        )}
                    </div>
                )}
            </div>

            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <Tabs defaultValue="batches">
                    <div className="px-6 pt-4 border-b bg-muted/30">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6">
                            <TabsTrigger
                                value="batches"
                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                            >
                                <Egg className="h-4 w-4 mr-2" /> Batches ({allBatches.length})
                            </TabsTrigger>
                            <TabsTrigger
                                value="feedings"
                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                            >
                                <Utensils className="h-4 w-4 mr-2" /> Feedings
                            </TabsTrigger>
                        </TabsList>
                    </div>

                    <TabsContent value="batches" className="m-0 p-6">
                        {isMaster && (
                            <div className="flex justify-end mb-4">
                                <Button
                                    size="sm"
                                    onClick={() => setShowCreateBatch(true)}
                                    className="bg-primary-600 hover:bg-primary-700"
                                >
                                    <Plus className="h-4 w-4 mr-1" /> New Batch
                                </Button>
                            </div>
                        )}

                        {batchesError && (
                            <div className="mb-4 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                                {batchesError}
                            </div>
                        )}

                        <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Batch</TableHead>
                                        <TableHead>Species</TableHead>
                                        <TableHead className="text-right">Initial</TableHead>
                                        <TableHead className="text-right">Current</TableHead>
                                        <TableHead>Arrival</TableHead>
                                        <TableHead>Stage</TableHead>
                                        <TableHead>Status</TableHead>
                                        <TableHead className="text-right w-[80px]">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {batchesLoading ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="text-center py-8">Loading…</TableCell>
                                        </TableRow>
                                    ) : allBatches.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={8} className="p-0">
                                                <EmptyState
                                                    icon={Egg}
                                                    title="No batches in this house"
                                                    description={
                                                        isMaster
                                                            ? 'Create your first batch to start tracking a flock.'
                                                            : 'Ask your farm admin to create a batch.'
                                                    }
                                                />
                                            </TableCell>
                                        </TableRow>
                                    ) : (
                                        [...activeBatches, ...closedBatches].map((b) => (
                                            <TableRow key={b.id}>
                                                <TableCell className="font-medium">
                                                    <Link
                                                        to={`/poultry/batches/${b.id}`}
                                                        className="text-gray-900 hover:text-primary-600"
                                                    >
                                                        {b.batchCode || b.id.slice(0, 8)}
                                                    </Link>
                                                </TableCell>
                                                <TableCell>
                                                    <PoultrySpeciesBadge species={b.species} />
                                                </TableCell>
                                                <TableCell className="text-right text-sm">
                                                    {fmtNum(b.initialCount)}
                                                </TableCell>
                                                <TableCell className="text-right text-sm font-semibold">
                                                    {fmtNum(b.currentCount)}
                                                </TableCell>
                                                <TableCell className="text-sm text-muted-foreground">
                                                    {formatDate(b.arrivalDate)}
                                                </TableCell>
                                                <TableCell className="text-sm">
                                                    {b.stage || <span className="text-muted-foreground">—</span>}
                                                </TableCell>
                                                <TableCell>
                                                    <BatchStatusBadge status={b.status} />
                                                </TableCell>
                                                <TableCell className="text-right">
                                                    <Link to={`/poultry/batches/${b.id}`}>
                                                        <Button variant="ghost" size="icon" title="View batch">
                                                            <ChevronRight className="h-4 w-4" />
                                                        </Button>
                                                    </Link>
                                                </TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                    </TabsContent>

                    {/* Feedings — real data from M8 */}
                    <TabsContent value="feedings" className="m-0 p-6">
                        <div className="flex justify-end mb-4">
                            <Link to={`/feeding/feedings?consumerType=POULTRY&consumerId=${id}`}>
                                <Button variant="outline" size="sm">
                                    View all feedings <ExternalLink className="h-3 w-3 ml-1" />
                                </Button>
                            </Link>
                        </div>
                        <FeedingsTable
                            feedings={recentFeedings}
                            loading={feedingsLoading}
                            error={feedingsError}
                            showConsumer={false}
                            emptyDescription="No feedings recorded for this house yet."
                        />
                        {recentFeedings.length >= 10 && (
                            <p className="text-xs text-muted-foreground text-center mt-3">
                                Showing the 10 most recent. Click "View all feedings" for the full history.
                            </p>
                        )}
                    </TabsContent>
                </Tabs>
            </div>

            {showEdit && (
                <CreatePoultryHouseDialog
                    open={showEdit}
                    house={house}
                    onClose={() => setShowEdit(false)}
                    onSaved={() => {
                        setShowEdit(false);
                        setFlash({ type: 'success', text: 'House updated.' });
                        refetchHouse();
                    }}
                />
            )}

            {showCreateBatch && (
                <CreateBatchDialog
                    open={showCreateBatch}
                    house={house}
                    onClose={() => setShowCreateBatch(false)}
                    onSaved={() => {
                        setShowCreateBatch(false);
                        setFlash({ type: 'success', text: 'Batch created.' });
                        refetchHouse();
                        refetchBatches();
                    }}
                />
            )}

            <ConfirmDialog
                open={showDelete}
                onClose={() => !deletingBusy && setShowDelete(false)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete Poultry House"
                description={`Delete "${house.name}"? This soft-deletes the house and hides it from all lists. Its batches become inaccessible through the API. Historical records remain in the database for audit.`}
                buttonLabel="Delete House"
            />
        </div>
    );
}