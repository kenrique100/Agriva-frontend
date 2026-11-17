import { useEffect, useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFeatureFlags } from '@/context/FeatureFlagContext.jsx';
import { useIngredients } from '@/hooks/useIngredients';
import { formatCurrency } from '@/utils/formatters.js';
import api from '../../services/api';
import { Plus, Package, PackagePlus, RefreshCw, Loader2, Upload } from 'lucide-react';

import {
    Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table.jsx';
import { Badge } from '@/components/ui/badge.jsx';
import { Button } from '@/components/ui/button.jsx';

import FlashBanner from '@/components/shared/FlashBanner.jsx';
import EmptyState from '@/components/shared/EmptyState.jsx';
import PaginationControls from '@/components/shared/PaginationControls.jsx';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable.jsx';
import IngredientStockBadge from '@/components/feeding/IngredientStockBadge.jsx';

import CreateIngredientDialog from './CreateIngredientDialog.jsx';
import ReplenishStockDialog from './ReplenishStockDialog.jsx';

const PAGE_SIZE = 20;

const extractErrorMessage = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.errors) && data.errors.length) return data.errors.join(', ');
    if (typeof data === 'object' && !Array.isArray(data)) {
        const parts = Object.entries(data)
            .filter(([k, v]) => typeof v === 'string' && !['path', 'status', 'timestamp'].includes(k))
            .map(([k, v]) => `${k}: ${v}`);
        if (parts.length) return parts.join(', ');
    }
    return fallback;
};

export default function Ingredients() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    const {
        ingredients,
        stats,
        loading,
        error,
        refetch,
    } = useIngredients(page, PAGE_SIZE);

    const [showCreate, setShowCreate] = useState(false);
    const [replenishingIngredient, setReplenishingIngredient] = useState(null);
    const [flash, setFlash] = useState(null);
    const [isUploading, setIsUploading] = useState(false);

    const bulkInputRef = useRef(null);

    // Auto-dismiss flash after 5 s
    useEffect(() => {
        if (!flash) return undefined;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    if (!isEnabled('feeding', 'ingredients')) {
        return (
            <FeatureNotAvailable
                title="Feed Ingredients"
                message="Ingredient management is disabled on this server. Contact your farm administrator."
            />
        );
    }

    // Pagination state derived from the list response — the backend
    // PageResponse currently mirrors `content`, `hasNext`, `hasPrevious`.
    const hasNext = false;
    const hasPrev = page > 0;
    const pageNumber = page + 1;

    const goNext = () => setPage((p) => p + 1);
    const goPrev = () => setPage((p) => Math.max(0, p - 1));

    const columnCount = isMaster ? 6 : 5;

    const processingCount =
        (stats?.PENDING ?? 0) + (stats?.RETRYING ?? 0);

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/feeding/bulk/ingredients', body);
            const { totalRows, queued, failed } = res.data || {};
            setFlash({
                type: 'success',
                text: totalRows != null
                    ? `Uploaded: ${totalRows} rows. Queued: ${queued ?? 0}, Failed: ${failed ?? 0}.`
                    : 'Upload submitted. It will appear shortly.',
            });
            setPage(0);
            refetch();
        } catch (err) {
            setFlash({
                type: 'error',
                text: extractErrorMessage(err, 'Bulk upload failed.'),
            });
        } finally {
            setIsUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Feed Ingredients</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Master list of ingredients used in feed formulations.
                    </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                    {isMaster && (
                        <>
                            <input
                                type="file"
                                accept=".xlsx, .xls, .csv"
                                className="hidden"
                                ref={bulkInputRef}
                                onChange={handleBulkUpload}
                            />
                            <Button
                                variant="outline"
                                onClick={() => bulkInputRef.current?.click()}
                                disabled={isUploading}
                                className="w-full sm:w-auto"
                            >
                                <Upload className="w-4 h-4 mr-2" />
                                {isUploading ? 'Uploading...' : 'Upload Excel'}
                            </Button>
                        </>
                    )}
                    <Button
                        variant="outline"
                        onClick={refetch}
                        disabled={loading}
                        className="w-full sm:w-auto"
                    >
                        <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    {isMaster && (
                        <Button
                            onClick={() => setShowCreate(true)}
                            className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                        >
                            <Plus className="w-4 h-4 mr-2" /> New Ingredient
                        </Button>
                    )}
                </div>
            </div>

            {processingCount > 0 && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Processing {processingCount} bulk-uploaded row
                    {processingCount === 1 ? '' : 's'} — the list refreshes automatically.
                </div>
            )}

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Unit</TableHead>
                            <TableHead className="text-right">Cost / Unit</TableHead>
                            <TableHead className="hidden md:table-cell">Supplier</TableHead>
                            <TableHead>Stock on Hand</TableHead>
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
                        ) : ingredients.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={columnCount} className="p-0">
                                    <EmptyState
                                        icon={Package}
                                        title="No ingredients yet"
                                        description={
                                            isMaster
                                                ? 'Add your first ingredient, or upload an Excel file using the button above.'
                                                : 'Ask your farm admin to add ingredients for this farm.'
                                        }
                                    />
                                </TableCell>
                            </TableRow>
                        ) : (
                            ingredients.map((item) => (
                                <TableRow key={item.id}>
                                    <TableCell className="font-medium">
                                        {item.name}
                                        {item.densityKgPerL && (
                                            <span className="ml-2 text-xs text-muted-foreground">
                                                (density {item.densityKgPerL} kg/L)
                                            </span>
                                        )}
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant="outline" className="font-mono text-xs">
                                            {item.unit}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {item.costPerUnit != null
                                            ? formatCurrency(item.costPerUnit, item.currency || 'XAF')
                                            : <span className="text-muted-foreground">—</span>}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell text-sm text-muted-foreground">
                                        {item.supplier || '—'}
                                    </TableCell>
                                    <TableCell>
                                        <IngredientStockBadge
                                            currentStock={item.currentStock}
                                            unit={item.unit}
                                        />
                                    </TableCell>
                                    {isMaster && (
                                        <TableCell className="text-right">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setReplenishingIngredient(item)}
                                                title="Replenish stock"
                                            >
                                                <PackagePlus className="h-4 w-4 mr-1" /> Replenish
                                            </Button>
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
                itemCount={ingredients.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="ingredient"
            />

            {showCreate && (
                <CreateIngredientDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(created) => {
                        setShowCreate(false);
                        setFlash({
                            type: 'success',
                            text: `Ingredient "${created?.name || ''}" created.`,
                        });
                        refetch();
                    }}
                />
            )}

            {replenishingIngredient && (
                <ReplenishStockDialog
                    open={!!replenishingIngredient}
                    ingredient={replenishingIngredient}
                    onClose={() => setReplenishingIngredient(null)}
                    onSaved={(updated) => {
                        setReplenishingIngredient(null);
                        setFlash({
                            type: 'success',
                            text: `Stock for "${updated?.name || ''}" replenished.`,
                        });
                        refetch();
                    }}
                />
            )}
        </div>
    );
}