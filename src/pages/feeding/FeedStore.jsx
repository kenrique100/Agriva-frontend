import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useIngredients } from '@/hooks/useIngredients';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatRecordCurrency, fmtKg, fmtNum, isLowStock, DEFAULT_REORDER_KG } from '@/utils/formatters';
import { Plus, Search, ChevronRight, Warehouse, Package, TrendingDown, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody,
    DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import KpiCard from '@/components/feeding/KpiCard';
import DonutCard from '@/components/feeding/DonutChart';
import AlertList from '@/components/feeding/AlertList';
import BulkUploadButton from '@/components/feeding/BulkUploadButton';
import ExportButton from '@/components/feeding/ExportButton';
import CreateIngredientDialog from './CreateIngredientDialog';
import ReplenishStockDialog from './ReplenishStockDialog';
import AdjustStoreDialog from '@/components/feeding/AdjustStoreDialog';

const PAGE_SIZE = 10;
const FINISHED_COLOR = ['bg-emerald-500', 'bg-amber-500', 'bg-blue-500'];
const TYPE_COLOR = { Proteins: '#16a34a', 'Energy grains': '#E89F16', Minerals: '#2563eb', Additives: '#7c3aed' };

export default function FeedStore() {
    const { user } = useAuth();
    const currency = user?.preferredCurrency || 'XAF';
    const [page, setPage] = useState(0);
    const [filter, setFilter] = useState('ALL');
    const [search, setSearch] = useState('');
    const [flash, setFlash] = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [replenishTarget, setReplenishTarget] = useState(null);
    const [showAdjustStore, setShowAdjustStore] = useState(false);

    const { ingredients, loading, error, refetch } = useIngredients(page, PAGE_SIZE);
    const { data: aggRes } = useFetch('/feeding/ingredients?page=0&size=100');
    const { data: stats } = useFetch('/feeding/ingredients/stats');
    const { data: prodRes } = useFetch('/feeding/productions?page=0&size=100');
    const { data: store, refetch: refetchStore } = useFetch('/feeding/store');

    const all = aggRes?.content || [];

    useEffect(() => {
        setPage(0);
    }, [filter, search]);

    const finished = useMemo(() => {
        const map = {};
        (prodRes?.content || []).forEach((b) => {
            map[b.formulationName] = (map[b.formulationName] || 0) + Number(b.producedKg || 0);
        });
        return Object.entries(map).map(([name, kg]) => ({ name, kg }));
    }, [prodRes]);

    const stockByType = useMemo(() => {
        const map = {};
        all.forEach((i) => {
            const q = Number(i.currentStock?.quantityOnHand) || 0;
            if (q <= 0) return;
            const type = i.crudeProteinPct > 20 ? 'Proteins' : 'Energy grains';
            map[type] = (map[type] || 0) + q;
        });
        return Object.entries(map).map(([label, value]) => ({
            label, value, color: TYPE_COLOR[label] || '#64748b',
        }));
    }, [all]);

    const exportRows = useMemo(
        () =>
            all.map((i) => ({
                name: i.name,
                stock: i.currentStock?.quantityOnHand ?? '',
                costPerUnit: i.conversionAvailable === true && i.convertedCostPerUnit != null ? i.convertedCostPerUnit : i.costPerUnit,
                cp: i.crudeProteinPct,
            })),
        [all]
    );

    const lowStock = all.filter((i) => isLowStock(i.currentStock?.quantityOnHand));

    const filtered = useMemo(() => {
        let list = ingredients;
        if (filter === 'LOW') list = list.filter((i) => isLowStock(i.currentStock?.quantityOnHand));
        if (filter === 'IN') list = list.filter((i) => !isLowStock(i.currentStock?.quantityOnHand));
        if (search.trim()) list = list.filter((i) => i.name.toLowerCase().includes(search.toLowerCase()));
        return list;
    }, [ingredients, filter, search]);

    const totalPages = Math.max(1, Math.ceil((stats?.totalIngredients ?? all.length) / PAGE_SIZE));

    const refreshAll = () => { refetch(); refetchStore(); };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="feedstore"
                subtitle="Feed store: finished feed and ingredient stock on hand."
                actions={
                    <>
                        <div className="relative flex-1 xl:w-64 min-w-[180px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input placeholder="Search..." className="pl-9 bg-white"
                                   value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>
                        <ExportButton rows={exportRows} filename="feed_store" columns={[
                            { key: 'name', label: 'Ingredient' },
                            { key: 'stock', label: 'On hand' },
                            { key: 'costPerUnit', label: 'Unit cost' },
                            { key: 'cp', label: 'Protein %' },
                        ]} />
                        <Button variant="outline" className="bg-white" onClick={() => setShowAdjustStore(true)}>
                            <SlidersHorizontal className="h-4 w-4 mr-2" /> Adjust store
                        </Button>
                        <BulkUploadButton stream="ingredients" onFlash={setFlash} onUploaded={refreshAll} />
                        <Button className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                                onClick={() => setShowCreate(true)}>
                            <Plus className="h-4 w-4 mr-2" /> Add stock
                        </Button>
                    </>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Finished feed" value={fmtKg(store?.quantityOnHandKg)}
                         sub={`${store?.fullBags ?? 0} bags · ${Number(store?.bagSizeKg ?? 50)} kg`} />
                <KpiCard label="Ingredient stock" value={fmtKg(stats?.totalStockKg)}
                         sub={`${fmtNum(stats?.totalIngredients)} items`} />
                <KpiCard label="Low stock" value={fmtNum(lowStock.length)} sub="reorder now" tone="text-red-500" />
                <KpiCard label="Stock value" value={stats?.conversionAvailable === false ? '—' : formatCurrency(stats?.convertedCurrentStockValue ?? stats?.currentStockValue, stats?.displayCurrency || currency)}
                         delta="3%" deltaTone="up" sub="vs last month" />
            </div>

            <section>
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900">Finished feed in store</h3>
                    <Link to="/feeding/productions"
                          className="text-xs text-emerald-600 font-medium hover:underline inline-flex items-center">
                        Production <ChevronRight className="h-3 w-3" />
                    </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {finished.slice(0, 3).map((f, i) => {
                        const target = 1000;
                        const pct = Math.min(100, (f.kg / target) * 100);
                        return (
                            <div key={f.name} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2 min-w-0">
                                        <span className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-700 grid place-items-center shrink-0">
                                            <Warehouse className="h-4 w-4" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-sm font-bold truncate">{f.name}</p>
                                            <p className="text-xs text-gray-500">{fmtKg(f.kg)}</p>
                                        </div>
                                    </div>
                                    <Badge variant="outline"
                                           className={pct < 40
                                               ? 'bg-amber-50 text-amber-700 border-amber-200'
                                               : 'bg-emerald-50 text-emerald-700 border-emerald-200'}>
                                        {pct < 40 ? 'Low' : 'In stock'}
                                    </Badge>
                                </div>
                                <div className="mt-3">
                                    <div className="flex justify-between text-[10px] text-gray-500 mb-1">
                                        <span>Of storage target</span>
                                        <span className="font-bold text-gray-700">{Math.round(pct)}%</span>
                                    </div>
                                    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                        <div className={`h-full rounded-full ${FINISHED_COLOR[i % FINISHED_COLOR.length]}`}
                                             style={{ width: `${pct}%` }} />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                    {!finished.length && (
                        <p className="text-sm text-gray-500">
                            No finished feed yet — run a production batch.
                        </p>
                    )}
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Ingredient stock</h3>
                        <div className="flex items-center gap-2">
                            {[{ v: 'ALL', l: 'All' }, { v: 'LOW', l: 'Low stock' }, { v: 'IN', l: 'In stock' }].map((o) => (
                                <button key={o.v} onClick={() => setFilter(o.v)}
                                        className={`px-4 h-8 rounded-full text-xs font-medium transition-colors ${filter === o.v
                                            ? 'bg-[#0B4E2E] text-white'
                                            : 'text-gray-600 hover:bg-gray-100'}`}>
                                    {o.l}
                                </button>
                            ))}
                        </div>
                    </div>
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Ingredient</DataTableHead>
                            <DataTableHead align="right">On hand</DataTableHead>
                            <DataTableHead align="right">Reorder at</DataTableHead>
                            <DataTableHead align="right">Unit cost</DataTableHead>
                            <DataTableHead align="right">Status</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && ingredients.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading…</DataTableCell></DataTableRow>
                            ) : error ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-red-500">{error}</DataTableCell></DataTableRow>
                            ) : filtered.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No stock found</DataTableCell></DataTableRow>
                            ) : filtered.map((i) => {
                                const low = isLowStock(i.currentStock?.quantityOnHand);
                                return (
                                    <DataTableRow key={i.id} onClick={() => setReplenishTarget(i)}
                                                  className="hover:bg-gray-50 transition-colors cursor-pointer">
                                        <DataTableCell>
                                            <div className="font-semibold text-gray-900">{i.name}</div>
                                            <div className="text-xs text-gray-500">
                                                Restocked {i.currentStock?.lastReplenishedAt
                                                ? new Date(i.currentStock.lastReplenishedAt).toLocaleDateString()
                                                : '—'}
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell align="right" className="font-bold">
                                            {fmtKg(i.currentStock?.quantityOnHand)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-gray-500 text-sm">
                                            {DEFAULT_REORDER_KG} kg
                                        </DataTableCell>
                                        <DataTableCell align="right" className="text-sm">
                                            {formatRecordCurrency(i, i.costPerUnit, i.convertedCostPerUnit, currency)}
                                        </DataTableCell>
                                        <DataTableCell align="right">
                                            <Badge variant="outline"
                                                   className={low
                                                       ? 'bg-red-50 text-red-700 border-red-200'
                                                       : 'bg-emerald-50 text-emerald-700 border-emerald-200'}>
                                                {low ? 'Low' : 'In stock'}
                                            </Badge>
                                        </DataTableCell>
                                    </DataTableRow>
                                );
                            })}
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
                            itemLabel="item"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <DonutCard title="Stock by type" data={stockByType}
                               centerValue={fmtKg(stats?.totalStockKg)} centerSub="on hand" />
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Restock reminders</h3>
                        <AlertList
                            items={lowStock.slice(0, 4).map((i) => ({
                                icon: i.crudeProteinPct > 20
                                    ? <Package className="h-4 w-4" />
                                    : <TrendingDown className="h-4 w-4" />,
                                iconColor: i.crudeProteinPct > 20
                                    ? 'bg-blue-50 text-blue-600'
                                    : 'bg-red-50 text-red-600',
                                name: i.name,
                                sub: `Order ${DEFAULT_REORDER_KG} kg`,
                                value: 'Now',
                            }))}
                            emptyText="Nothing to reorder."
                        />
                    </div>
                </div>
            </div>

            <CreateIngredientDialog
                open={showCreate}
                onClose={() => setShowCreate(false)}
                onSaved={() => { setShowCreate(false); refreshAll(); }}
            />
            <ReplenishStockDialog
                open={!!replenishTarget}
                ingredient={replenishTarget}
                onClose={() => setReplenishTarget(null)}
                onSaved={() => {
                    setFlash({ type: 'success', text: 'Stock replenished.' });
                    setReplenishTarget(null); refreshAll();
                }}
            />
            <AdjustStoreDialog
                open={showAdjustStore}
                store={store}
                onClose={() => setShowAdjustStore(false)}
                onSaved={() => {
                    setFlash({ type: 'success', text: 'Store adjusted.' });
                    setShowAdjustStore(false); refetchStore();
                }}
            />
        </div>
    );
}