import { useEffect, useMemo, useState } from 'react';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, fmtKg, fmtNum } from '@/utils/formatters';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import KpiCard from '@/components/feeding/KpiCard';
import MiniBarList from '@/components/feeding/MiniBarList';
import BulkUploadQueue from '@/components/feeding/BulkUploadQueue';
import BulkUploadButton from '@/components/feeding/BulkUploadButton';
import ExportButton from '@/components/feeding/ExportButton';
import CreateProductionDialog from '../../components/feeding/CreateProductionDialog.jsx';

const PAGE_SIZE = 10;
const BAR_COLORS = ['#2563eb', '#E89F16', '#16a34a', '#7c3aed'];

export default function Productions() {
    const { user } = useAuth();
    const currency = user?.preferredCurrency || 'XAF';
    const [page, setPage] = useState(0);
    const [species, setSpecies] = useState('ALL');
    const [search, setSearch] = useState('');
    const [flash, setFlash] = useState(null);
    const [showCreate, setShowCreate] = useState(false);

    const { data: res, loading, error, refetch } = useFetch(
        `/feeding/productions?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );
    const { data: aggRes, refetch: refetchAgg } = useFetch(
        '/feeding/productions?page=0&size=100',
        { keepPreviousData: true }
    );
    const { data: store, refetch: refetchStore } = useFetch('/feeding/store');

    const items = res?.content || [];
    const all = aggRes?.content || [];

    const refreshAll = () => {
        refetch();
        refetchAgg();
        refetchStore();
    };

    useEffect(() => {
        setPage(0);
    }, [species, search]);

    const kpis = useMemo(() => {
        const now = Date.now();
        const last30 = all.filter(
            (b) => now - new Date(b.productionDate).getTime() <= 30 * 864e5
        );
        const produced = last30.reduce((s, b) => s + Number(b.producedKg || 0), 0);
        const cost = last30.reduce((s, b) => s + Number(b.costTotal || 0), 0);
        const byForm = {};
        last30.forEach((b) => {
            byForm[b.formulationName] = (byForm[b.formulationName] || 0) + Number(b.producedKg || 0);
        });
        return {
            produced30: produced,
            batches: last30.length,
            totalCost: cost,
            costPerKg: produced > 0 ? cost / produced : 0,
            outputByForm: Object.entries(byForm).map(([label, value]) => ({ label, value })),
        };
    }, [all]);

    const filtered = useMemo(() => {
        let list = items;
        if (species !== 'ALL')
            list = list.filter((b) =>
                (b.formulationName || '').toLowerCase().includes(species.toLowerCase())
            );
        if (search.trim())
            list = list.filter((b) =>
                b.formulationName?.toLowerCase().includes(search.toLowerCase())
            );
        return list;
    }, [items, species, search]);

    const output = kpis.outputByForm.map((o, i) => ({
        ...o,
        display: fmtKg(o.value),
        color: BAR_COLORS[i % BAR_COLORS.length],
    }));
    const totalPages = res?.totalPages ?? 1;
    const isFiltered = species !== 'ALL' || search.trim().length > 0;
    const itemCount = isFiltered ? filtered.length : (res?.totalElements ?? filtered.length);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="productions"
                subtitle="Production: batches of feed made from a formulation, bagged and costed."
                actions={
                    <>
                        <div className="relative flex-1 xl:w-64 min-w-[180px]">
                            <Search
                                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400"
                            />
                            <Input
                                placeholder="Search..."
                                className="pl-9 bg-white"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                            />
                        </div>
                        <ExportButton
                            rows={all}
                            filename="productions"
                            columns={[
                                { key: 'formulationName', label: 'Batch' },
                                { key: 'productionDate', label: 'Date' },
                                { key: 'producedKg', label: 'Produced kg' },
                                { key: 'numberOfBags', label: 'Bags' },
                                { key: 'costTotal', label: 'Cost' },
                            ]}
                        />
                        <BulkUploadButton stream="productions" onFlash={setFlash} onUploaded={refreshAll} />
                        <Button
                            className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                            onClick={() => setShowCreate(true)}
                        >
                            <Plus className="h-4 w-4 mr-2" /> Record production
                        </Button>
                    </>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                    label="Produced (30 d)"
                    value={fmtKg(kpis.produced30)}
                    delta="12%"
                    deltaTone="up"
                    sub="vs previous 30 d"
                />
                <KpiCard label="Batches" value={fmtNum(kpis.batches)} sub="this month" />
                <KpiCard
                    label="Total cost"
                    value={formatCurrency(kpis.totalCost, currency)}
                    delta="5%"
                    deltaTone="up"
                    sub="vs last month"
                />
                <KpiCard
                    label="Cost / kg"
                    value={formatCurrency(kpis.costPerKg, currency)}
                    delta="1.8%"
                    deltaTone="down"
                    sub="average"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Production batches</h3>
                        <div className="flex items-center gap-2">
                            {['ALL', 'Tilapia', 'Broiler', 'Layer'].map((s) => (
                                <button
                                    key={s}
                                    onClick={() => setSpecies(s)}
                                    className={`px-4 h-8 rounded-full text-xs font-medium transition-colors ${
                                        species === s
                                            ? 'bg-[#0B4E2E] text-white'
                                            : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {s === 'ALL' ? 'All' : s}
                                </button>
                            ))}
                        </div>
                    </div>
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Batch</DataTableHead>
                            <DataTableHead align="right">Produced</DataTableHead>
                            <DataTableHead align="right">Bags</DataTableHead>
                            <DataTableHead align="right">Remainder</DataTableHead>
                            <DataTableHead align="right">Cost</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && items.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={5} className="text-center py-8">
                                        Loading…
                                    </DataTableCell>
                                </DataTableRow>
                            ) : error ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={5} className="text-center py-8 text-red-500">
                                        {error}
                                    </DataTableCell>
                                </DataTableRow>
                            ) : filtered.length === 0 ? (
                                <DataTableRow>
                                    <DataTableCell colSpan={5} className="text-center py-8 text-gray-500">
                                        No batches found
                                    </DataTableCell>
                                </DataTableRow>
                            ) : (
                                filtered.map((b) => (
                                    <DataTableRow key={b.id} className="hover:bg-gray-50 transition-colors">
                                        <DataTableCell>
                                            <div className="font-semibold text-gray-900">
                                                {b.formulationName}
                                            </div>
                                            <div className="text-xs text-gray-500">
                                                {formatDate(b.productionDate)}
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell align="right" className="font-bold">
                                            {fmtKg(b.producedKg)}
                                        </DataTableCell>
                                        <DataTableCell align="right">
                                            {b.numberOfBags} × {Number(b.bagSizeKg)} kg
                                        </DataTableCell>
                                        <DataTableCell align="right">
                                            {fmtKg(b.bulkRemainderKg)}
                                        </DataTableCell>
                                        <DataTableCell align="right" className="font-semibold">
                                            {formatCurrency(b.costTotal, currency)}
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
                            hasNext={res?.hasNext}
                            hasPrev={res?.hasPrevious}
                            onNext={() => setPage((p) => p + 1)}
                            onPrev={() => setPage((p) => Math.max(0, p - 1))}
                            onPageNumberChange={(n) => setPage(n - 1)}
                            loading={loading}
                            itemCount={itemCount}
                            itemLabel="batch"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">
                            Output by formulation (30 d)
                        </h3>
                        <MiniBarList items={output} />
                    </div>
                    <BulkUploadQueue stream="productions" />
                </div>
            </div>

            <CreateProductionDialog
                open={showCreate}
                onClose={() => setShowCreate(false)}
                onSaved={(c) => {
                    setShowCreate(false);
                    setFlash({ type: 'success', text: `Produced ${c?.producedKg} kg.` });
                    refreshAll();
                }}
                bagSizeKg={Number(store?.bagSizeKg ?? 50)}
            />
        </div>
    );
}