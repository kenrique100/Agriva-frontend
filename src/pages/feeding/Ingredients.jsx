import { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext.jsx';
import { useFeatureFlags } from '@/context/FeatureFlagContext.jsx';
import { useFetch } from '@/hooks/useFetch.js';
import { formatCurrency } from '@/utils/formatters.js';
import { Plus, Package, PackagePlus } from 'lucide-react';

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

export default function Ingredients() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    // Gate the fetch behind the feature flag so a disabled backend doesn't
    // get bombarded with 404s.
    const { data: response, loading, error, refetch } = useFetch(
        isEnabled('feeding', 'ingredients')
            ? `/feeding/ingredients?page=${page}&size=${PAGE_SIZE}`
            : null
    );

    const ingredients = response?.content || [];
    const hasNext     = response?.hasNext === true;
    const hasPrev     = response?.hasPrevious === true;
    const pageNumber  = (response?.page ?? page) + 1;

    const [showCreate, setShowCreate] = useState(false);
    const [replenishingIngredient, setReplenishingIngredient] = useState(null);
    const [flash, setFlash] = useState(null);

    // Auto-dismiss flash after 5s (matches existing app pattern)
    useEffect(() => {
        if (!flash) return;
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

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const columnCount = isMaster ? 6 : 5;

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Feed Ingredients</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Master list of ingredients used in feed formulations.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> New Ingredient
                    </Button>
                )}
            </div>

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
                                                ? 'Add your first ingredient to start building formulations.'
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