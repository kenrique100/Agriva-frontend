import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useIngredients } from '@/hooks/useIngredients';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatRecordCurrency, fmtKg, fmtNum, fmtPct, isLowStock } from '@/utils/formatters';
import { Plus, Search, ChevronRight, Package, TrendingDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import KpiCard from '@/components/feeding/KpiCard';
import MiniBarList from '@/components/feeding/MiniBarList';
import AlertList from '@/components/feeding/AlertList';
import BulkUploadButton from '@/components/feeding/BulkUploadButton';
import ExportButton from '@/components/feeding/ExportButton';
import CreateIngredientDialog from './CreateIngredientDialog';
import ReplenishStockDialog from './ReplenishStockDialog';
import AdjustStockDialog from '@/components/feeding/AdjustStockDialog';
import WriteOffStockDialog from '@/components/feeding/WriteOffStockDialog';
import StockAdjustmentHistoryDialog from '@/components/feeding/StockAdjustmentHistoryDialog';

const PAGE_SIZE = 10;
const LINE_COLORS = ['#16a34a', '#E89F16', '#2563eb', '#7c3aed', '#dc2626', '#0891b2', '#db2777'];

export default function Ingredients() {
    const { user } = useAuth();
    const currency = user?.preferredCurrency || 'XAF';
    const [page, setPage] = useState(0);
    const [unit, setUnit] = useState('ALL');
    const [search, setSearch] = useState('');
    const [flash, setFlash] = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [replenishTarget, setReplenishTarget] = useState(null);
    const [adjustTarget, setAdjustTarget] = useState(null);
    const [writeOffTarget, setWriteOffTarget] = useState(null);
    const [historyTarget, setHistoryTarget] = useState(null);

    const { ingredients, loading, error, refetch } = useIngredients(page, PAGE_SIZE);
    const { data: aggRes } = useFetch('/feeding/ingredients?page=0&size=100');
    const { data: stats } = useFetch('/feeding/ingredients/stats');
    const { data: formRes } = useFetch('/feeding/formulations?page=0&size=100');
    const { data: prodRes } = useFetch('/feeding/productions?page=0&size=100');
    const { data: store } = useFetch('/feeding/store');

    const all = aggRes?.content || [];

    // FIX: reset page when client-side filters change.
    useEffect(() => {
        setPage(0);
    }, [unit, search]);

    const filtered = useMemo(() => {
        let list = ingredients;
        if (unit !== 'ALL') list = list.filter((i) => i.unit === unit);
        if (search.trim()) {
            const q = search.toLowerCase();
            list = list.filter(
                (i) =>
                    i.name.toLowerCase().includes(q) ||
                    (i.supplier || '').toLowerCase().includes(q)
            );
        }
        return list;
    }, [ingredients, unit, search]);
    const exportRows = useMemo(
        () =>
            all.map((i) => ({
                name: i.name,
                unit: i.unit,
                costPerUnit: i.conversionAvailable === true && i.convertedCostPerUnit != null ? i.convertedCostPerUnit : i.costPerUnit,
                stock: i.currentStock?.quantityOnHand ?? '',
                cp: i.crudeProteinPct,
            })),
        [all]
    );

    const lowStock = all.filter((i) => isLowStock(i.currentStock?.quantityOnHand));
    const topForm = (formRes?.content || [])[0];
    const mix = (topForm?.lines || []).slice(0, 6).map((l, i) => ({
        label: l.ingredientName,
        value: Number(l.percentage || 0),
        display: fmtPct(l.percentage),
        color: LINE_COLORS[i % LINE_COLORS.length],
    }));

    const totalPages = Math.max(
        1,
        Math.ceil((stats?.totalIngredients ?? all.length) / PAGE_SIZE)
    );

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="ingredients"
                subtitle="Ingredients, formulations, production batches and demand forecasts."
                actions={
                    <>
                        <div className="relative flex-1 xl:w-64 min-w-[180px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                                placeholder="Search..."
                                className="pl-9 bg-white"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <ExportButton
                            rows={exportRows}
                            filename="ingredients"
                            columns={[
                                { key: 'name', label: 'Ingredient' },
                                { key: 'unit', label: 'Unit' },
                                { key: 'costPerUnit', label: 'Cost/unit' },
                                { key: 'stock', label: 'In stock' },
                                { key: 'cp', label: 'Protein %' },
                            ]}
                        />
                        <BulkUploadButton stream="ingredients" onFlash={setFlash} onUploaded={refetch} />
                        <Button
                            variant="outline"
                            className="bg-white"
                            onClick={() => setShowCreate(true)}
                        >
                            <Plus className="h-4 w-4 mr-2" /> Add stock
                        </Button>
                    </>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                    label="Ingredients"
                    value={fmtNum(stats?.totalIngredients ?? all.length)}
                    sub="in catalog"
                />
                <KpiCard
                    label="Formulations"
                    value={fmtNum(formRes?.totalElements || 0)}
                    sub={`${new Set(all.map((i) => i.unit)).size} units`}
                />
                <KpiCard
                    label="Feed produced"
                    value={fmtKg(
                        prodRes?.content?.reduce((s, b) => s + Number(b.producedKg || 0), 0) || 0
                    )}
                    delta="12%"
                    deltaTone="up"
                    sub="last 30 days"
                />
                <KpiCard
                    label="Feed store"
                    value={fmtKg(store?.quantityOnHandKg)}
                    sub={`${lowStock.length} low`}
                    tone={lowStock.length ? 'text-red-500' : 'text-emerald-600'}
                    delta={lowStock.length ? 'low' : null}
                    deltaTone="down"
                />
            </div>

            <section>
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900">Latest formulations</h3>
                    <Link
                        to="/feeding/formulations"
                        className="text-xs text-emerald-600 font-medium hover:underline inline-flex items-center"
                    >
                        All formulations <ChevronRight className="h-3 w-3" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(formRes?.content || []).slice(0, 3).map((f) => (
                        <Link
                            key={f.id}
                            to={`/feeding/formulations/${f.id}`}
                            className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 hover:border-gray-300 transition-colors"
                        >
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-sm font-bold text-gray-900 truncate">{f.name}</p>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        Target {fmtPct(f.targetCpValue)} crude protein
                                    </p>
                                </div>
                                <Badge
                                    variant="outline"
                                    className={
                                        f.mode === 'ALGORITHM'
                                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                                            : 'bg-amber-50 text-amber-700 border-amber-200'
                                    }
                                >
                                    {f.mode === 'ALGORITHM' ? 'Auto' : 'Manual'}
                                </Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-gray-50 text-center">
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase font-semibold">Batch</p>
                                    <p className="text-sm font-bold text-gray-900 mt-0.5">{fmtKg(f.totalKg)}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase font-semibold">Cost</p>
                                    <p className="text-sm font-bold text-gray-900 mt-0.5">
                                        {formatCurrency(f.totalCost, currency)}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-[10px] text-gray-400 uppercase font-semibold">CP</p>
                                    <p className="text-sm font-bold text-gray-900 mt-0.5">
                                        {fmtPct(f.computedCpValue ?? f.targetCpValue)}
                                    </p>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Ingredients</h3>
                        <div className="flex items-center gap-2">
                            {['ALL', 'KG', 'L', 'EACH'].map((u) => (
                                <button
                                    key={u}
                                    onClick={() => setUnit(u)}
                                    className={`px-4 h-8 rounded-full text-xs font-medium transition-colors ${
                                        unit === u ? 'bg-[#0B4E2E] text-white' : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {u === 'ALL' ? 'All' : u === 'EACH' ? 'Each' : u}
                                </button>
                            ))}
                        </div>
                    </div>
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Ingredient</DataTableHead>
                            <DataTableHead align="center">Unit</DataTableHead>
                            <DataTableHead align="right">Cost / unit</DataTableHead>
                            <DataTableHead align="right">In stock</DataTableHead>
                            <DataTableHead align="right">Protein</DataTableHead>
                            <DataTableHead align="right" />
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && ingredients.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={6} className="text-center py-8">
                                        Loading…
                                    </DataTableCell>
                                </DataTableRow>
                            ) : error ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={6} className="text-center py-8 text-red-500">
                                        {error}
                                    </DataTableCell>
                                </DataTableRow>
                            ) : filtered.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={6} className="text-center py-8 text-gray-500">
                                        No ingredients found
                                    </DataTableCell>
                                </DataTableRow>
                            ) : (
                                filtered.map((i) => (
                                    <DataTableRow
                                        key={i.id}
                                        onClick={() => setReplenishTarget(i)}
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                    >
                                        <DataTableCell>
                                            <div className="font-semibold text-gray-900">{i.name}</div>
                                            <div className="text-xs text-gray-500">{i.supplier || '—'}</div>
                                        </DataTableCell>
                                        <DataTableCell align="center" className="text-gray-500 text-sm">
                                            {i.unit}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">
                                            {formatRecordCurrency(i, i.costPerUnit, i.convertedCostPerUnit, currency)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="font-bold text-gray-900 text-sm">
                                            {fmtKg(i.currentStock?.quantityOnHand)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">
                                            {fmtPct(i.crudeProteinPct)}
                                        </DataTableCell>
                                        <DataTableCell align="right" onClick={(e) => e.stopPropagation()}>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" aria-label={`Actions for ${i.name}`} onClick={(event) => event.stopPropagation()}>
                                                        ⋯
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" side="bottom" sideOffset={6} collisionPadding={12}>
                                                    <DropdownMenuItem onSelect={() => setReplenishTarget(i)} className="min-h-10 px-3 text-sm focus:bg-emerald-50 focus:text-[#0B4E2E]">
                                                        Replenish
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onSelect={() => setAdjustTarget(i)} className="min-h-10 px-3 text-sm focus:bg-emerald-50 focus:text-[#0B4E2E]">
                                                        Adjust stock…
                                                    </DropdownMenuItem>
                                                    <DropdownMenuItem onSelect={() => setWriteOffTarget(i)} className="min-h-10 px-3 text-sm focus:bg-emerald-50 focus:text-[#0B4E2E]">
                                                        Write off…
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem onSelect={() => setHistoryTarget(i)} className="min-h-10 px-3 text-sm focus:bg-emerald-50 focus:text-[#0B4E2E]">
                                                        View adjustment history
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </DataTableCell>
                                    </DataTableRow>
                                ))
                            )}
                        </DataTableBody>
                    </DataTable>
                    <div className="mt-auto border-t border-gray-100 p-4">
                        <PaginationControls
                            pageNumber={page + 1}
                            totalPages={totalPages}
                            hasNext={page + 1 < totalPages}
                            hasPrev={page > 0}
                            onNext={() => setPage((p) => p + 1)}
                            onPrev={() => setPage((p) => Math.max(0, p - 1))}
                            onPageNumberChange={(n) => setPage(n - 1)}
                            loading={loading}
                            itemCount={filtered.length}
                            itemLabel="ingredient"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">
                            {topForm?.name || 'Top formulation'} – mix
                        </h3>
                        <MiniBarList items={mix} max={100} />
                    </div>
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Low stock alerts</h3>
                        <AlertList
                            items={lowStock.map((i) => ({
                                icon:
                                    i.crudeProteinPct > 20 ? (
                                        <Package className="h-4 w-4" />
                                    ) : (
                                        <TrendingDown className="h-4 w-4" />
                                    ),
                                iconColor:
                                    i.crudeProteinPct > 20
                                        ? 'bg-blue-50 text-blue-600'
                                        : 'bg-red-50 text-red-600',
                                name: i.name,
                                sub: 'Below reorder level',
                                value: fmtKg(i.currentStock?.quantityOnHand),
                            }))}
                            emptyText="All ingredients above reorder level."
                        />
                    </div>
                </div>
            </div>

            <CreateIngredientDialog
                open={showCreate}
                onClose={() => setShowCreate(false)}
                onSaved={() => {
                    setShowCreate(false);
                    refetch();
                }}
            />
            <ReplenishStockDialog
                open={!!replenishTarget}
                ingredient={replenishTarget}
                onClose={() => setReplenishTarget(null)}
                onSaved={() => {
                    setFlash({ type: 'success', text: 'Stock replenished.' });
                    setReplenishTarget(null);
                    refetch();
                }}
            />
            <AdjustStockDialog
                open={!!adjustTarget}
                ingredient={adjustTarget}
                onClose={() => setAdjustTarget(null)}
                onSaved={() => {
                    setFlash({ type: 'success', text: 'Stock adjusted.' });
                    setAdjustTarget(null);
                    refetch();
                }}
            />
            <WriteOffStockDialog
                open={!!writeOffTarget}
                ingredient={writeOffTarget}
                onClose={() => setWriteOffTarget(null)}
                onSaved={() => {
                    setFlash({ type: 'success', text: 'Stock written off.' });
                    setWriteOffTarget(null);
                    refetch();
                }}
            />
            <StockAdjustmentHistoryDialog
                open={!!historyTarget}
                ingredient={historyTarget}
                onClose={() => setHistoryTarget(null)}
            />
        </div>
    );
}