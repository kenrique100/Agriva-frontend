import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, fmtKg, fmtNum, fmtPct } from '@/utils/formatters';
import { Plus, Search, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
    DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell,
} from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import KpiCard from '@/components/feeding/KpiCard';
import MiniBarList from '@/components/feeding/MiniBarList';
import BulkUploadButton from '@/components/feeding/BulkUploadButton';
import ExportButton from '@/components/feeding/ExportButton';
import CreateFormulationDialog from './CreateFormulationDialog';

const PAGE_SIZE = 10;
const LINE_COLORS = ['#16a34a', '#E89F16', '#2563eb', '#7c3aed', '#dc2626', '#0891b2', '#db2777'];

export default function Formulations() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const currency = user?.preferredCurrency || 'XAF';
    const [page, setPage] = useState(0);
    const [mode, setMode] = useState('ALL');
    const [search, setSearch] = useState('');
    const [flash, setFlash] = useState(null);
    const [showCreate, setShowCreate] = useState(false);

    const { data: res, loading, error, refetch } = useFetch(
        `/feeding/formulations?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );
    const { data: aggRes, refetch: refetchAgg } = useFetch(
        '/feeding/formulations?page=0&size=100',
        { keepPreviousData: true }
    );

    const items = res?.content || [];
    const all = aggRes?.content || [];

    const refreshAll = () => {
        refetch();
        refetchAgg();
    };

    useEffect(() => {
        setPage(0);
    }, [mode, search]);

    const kpis = useMemo(() => {
        const auto = all.filter((f) => f.mode === 'ALGORITHM').length;
        const totalKg = all.reduce((s, f) => s + Number(f.totalKg || 0), 0);
        const totalCost = all.reduce((s, f) => s + Number(f.totalCost || 0), 0);
        return {
            count: res?.totalElements ?? all.length,
            auto,
            avgCostPerKg: totalKg > 0 ? totalCost / totalKg : 0,
        };
    }, [all, res]);

    const recentFromTemplates = useMemo(
        () => all.filter((f) => f.formulaTemplateId).slice(0, 3),
        [all]
    );

    const filtered = useMemo(() => {
        let list = items;
        if (mode !== 'ALL') list = list.filter((f) => f.mode === mode);
        if (search.trim()) list = list.filter((f) => f.name.toLowerCase().includes(search.toLowerCase()));
        return list;
    }, [items, mode, search]);

    const selected = filtered[0];
    const lines = (selected?.lines || []).slice(0, 6).map((l, i) => ({
        label: l.ingredientName,
        value: Number(l.quantityKg || 0),
        display: `${fmtKg(l.quantityKg)} · ${formatCurrency(l.lineCost, currency)}`,
        color: LINE_COLORS[i % LINE_COLORS.length],
    }));

    const totalPages = res?.totalPages ?? 1;
    const isFiltered = mode !== 'ALL' || search.trim().length > 0;
    const itemCount = isFiltered ? filtered.length : (res?.totalElements ?? filtered.length);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="formulations"
                subtitle="Formulations: recipes built automatically from a protein target or by hand."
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
                            rows={all}
                            filename="formulations"
                            columns={[
                                { key: 'name', label: 'Name' },
                                { key: 'targetSpecies', label: 'Species' },
                                { key: 'mode', label: 'Mode' },
                                { key: 'totalKg', label: 'Total kg' },
                                { key: 'totalCost', label: 'Total cost' },
                                { key: 'targetCpValue', label: 'Target CP' },
                            ]}
                        />
                        <BulkUploadButton stream="formulations" onFlash={setFlash} onUploaded={refreshAll} />
                        <Button
                            className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                            onClick={() => setShowCreate(true)}
                        >
                            <Plus className="h-4 w-4 mr-2" /> New formulation
                        </Button>
                    </>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Formulations" value={fmtNum(kpis.count)} sub="active recipes" />
                <KpiCard label="Auto-generated" value={fmtNum(kpis.auto)} sub="by CP target" />
                <KpiCard
                    label="Templates used"
                    value={fmtNum(recentFromTemplates.length)}
                    sub="recently"
                />
                <KpiCard
                    label="Avg cost / kg"
                    value={formatCurrency(kpis.avgCostPerKg, currency)}
                    delta="2.1%"
                    deltaTone="up"
                    sub="vs last month"
                />
            </div>

            {recentFromTemplates.length > 0 && (
                <section>
                    <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-bold text-gray-900">Recent from templates</h3>
                        <Link
                            to="/farm/templates"
                            className="text-xs text-emerald-600 font-medium hover:underline inline-flex items-center"
                        >
                            All templates <ChevronRight className="h-3 w-3" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        {recentFromTemplates.map((t) => (
                            <div key={t.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-bold truncate">{t.name}</p>
                                    <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">
                                        Used Template
                                    </Badge>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Species: {t.targetSpecies?.toLowerCase()}
                                </p>
                                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-gray-50 text-center">
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Lines</p>
                                        <p className="text-xs font-bold">{t.lines?.length ?? '—'}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Target CP</p>
                                        <p className="text-xs font-bold">{fmtPct(t.targetCpValue)}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Total</p>
                                        <p className="text-xs font-bold">{fmtKg(t.totalKg)}</p>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Formulations</h3>
                        <div className="flex items-center gap-2">
                            {[
                                { v: 'ALL', l: 'All' },
                                { v: 'ALGORITHM', l: 'Auto' },
                                { v: 'CUSTOM', l: 'Manual' },
                            ].map((o) => (
                                <button
                                    key={o.v}
                                    onClick={() => setMode(o.v)}
                                    className={`px-4 h-8 rounded-full text-xs font-medium transition-colors ${
                                        mode === o.v
                                            ? 'bg-[#0B4E2E] text-white'
                                            : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                                >
                                    {o.l}
                                </button>
                            ))}
                        </div>
                    </div>
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Formulation</DataTableHead>
                            <DataTableHead align="right">Target CP</DataTableHead>
                            <DataTableHead align="right">Total</DataTableHead>
                            <DataTableHead align="right">Total cost</DataTableHead>
                            <DataTableHead align="right">Mode</DataTableHead>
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
                                        No formulations found
                                    </DataTableCell>
                                </DataTableRow>
                            ) : (
                                filtered.map((f) => (
                                    <DataTableRow
                                        key={f.id}
                                        onClick={() => navigate(`/feeding/formulations/${f.id}`)}
                                        className="hover:bg-gray-50 cursor-pointer transition-colors"
                                    >
                                        <DataTableCell>
                                            <div className="font-semibold text-gray-900">{f.name}</div>
                                            <div className="text-xs text-gray-500">
                                                {f.targetSpecies} · {formatDate(f.createdAt)}
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell align="right">{fmtPct(f.targetCpValue)}</DataTableCell>
                                        <DataTableCell align="right">{fmtKg(f.totalKg)}</DataTableCell>
                                        <DataTableCell align="right" className="font-semibold">
                                            {formatCurrency(f.totalCost, currency)}
                                        </DataTableCell>
                                        <DataTableCell align="right">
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
                            itemLabel="formulation"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="text-sm font-bold text-gray-900 truncate">
                                {selected?.name || 'Select'} – lines
                            </h3>
                            {selected && (
                                <Link
                                    to={`/feeding/formulations/${selected.id}`}
                                    className="text-xs text-emerald-600 hover:underline inline-flex items-center shrink-0"
                                >
                                    Open <ChevronRight className="h-3 w-3" />
                                </Link>
                            )}
                        </div>
                        <MiniBarList items={lines} />
                    </div>
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Nutrient summary</h3>
                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Crude protein</dt>
                                <dd className="font-semibold">
                                    {fmtPct(selected?.computedCpValue ?? selected?.targetCpValue)}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Total cost</dt>
                                <dd className="font-semibold">
                                    {formatCurrency(selected?.totalCost, currency)}
                                </dd>
                            </div>
                            <div className="flex justify-between">
                                <dt className="text-gray-500">Algorithm</dt>
                                <dd className="font-mono text-xs">{selected?.algorithmVersion || '—'}</dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>

            <CreateFormulationDialog
                open={showCreate}
                onClose={() => setShowCreate(false)}
                onSaved={(c) => {
                    setShowCreate(false);
                    setFlash({ type: 'success', text: `Formulation "${c?.name}" created.` });
                    refreshAll();
                }}
            />
        </div>
    );
}