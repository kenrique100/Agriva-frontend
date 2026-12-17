import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useForecasts, useDeleteForecast } from '@/hooks/useForecasts';
import { useFetch } from '@/hooks/useFetch';
import { extractErrorMessage, fmtKg, fmtTonne, fmtNum, fmtPct } from '@/utils/formatters';
import {
    Plus, Search, ChevronRight, Fish, Bird, Tags, Droplets, Target, Cpu,
    Package, Pencil, Trash2,
} from 'lucide-react';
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
import ExportButton from '@/components/feeding/ExportButton';
import CreateForecastDialog from '@/components/feeding/CreateForecastDialog';
import CreateProductionDialog from '@/components/feeding/CreateProductionDialog';
import EditForecastDialog from '@/components/feeding/EditForecastDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';

const PAGE_SIZE = 10;
const SPECIES_COLOR = { TILAPIA: '#16a34a', CATFISH: '#2563eb', BROILER: '#E89F16', LAYER: '#7c3aed' };

export default function Forecasts() {
    const [page, setPage] = useState(0);
    const [search, setSearch] = useState('');
    const [flash, setFlash] = useState(null);
    const [showCreate, setShowCreate] = useState(false);
    const [producingForecast, setProducingForecast] = useState(null);
    const [editingForecast, setEditingForecast] = useState(null);
    const [deletingForecast, setDeletingForecast] = useState(null);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        setPage(0);
    }, [search]);

    const { data: res, loading, error, refetch } = useForecasts(page, PAGE_SIZE);
    const { data: aggRes, refetch: refetchAgg } = useFetch(
        '/feeding/forecasts?page=0&size=100',
        { keepPreviousData: true }
    );
    const { remove: deleteForecast } = useDeleteForecast();

    const items = res?.content || [];
    const all = aggRes?.content || [];

    const refreshAll = () => {
        refetch();
        refetchAgg();
    };

    const kpis = useMemo(() => {
        const feed = all.reduce((s, f) => s + Number(f.totalFeedKg || 0), 0);
        const head = all.reduce((s, f) => s + Number(f.numberOfHead || 0), 0);
        const days = all.reduce((s, f) => s + Number(f.totalDays || 0), 0);
        return {
            count: res?.totalElements ?? all.length,
            feedNeeded: feed,
            headCovered: head,
            avgDaily: days > 0 ? feed / days : 0,
        };
    }, [all, res]);

    const filtered = useMemo(
        () => search.trim()
            ? items.filter((f) => f.species?.toLowerCase().includes(search.toLowerCase()))
            : items,
        [items, search]
    );
    const selected = filtered[0];
    const stages = selected?.stages || [];

    const feedByGroup = useMemo(() => {
        const map = {};
        all.forEach((f) => { map[f.species] = (map[f.species] || 0) + Number(f.totalFeedKg || 0); });
        return Object.entries(map).map(([label, value]) => ({
            label,
            value,
            color: SPECIES_COLOR[(label || '').toUpperCase()] || '#64748b',
            icon: label?.toUpperCase() === 'TILAPIA' || label?.toUpperCase() === 'CATFISH'
                ? <Fish className="h-3 w-3" />
                : label?.toUpperCase() === 'BROILER' || label?.toUpperCase() === 'LAYER'
                    ? <Bird className="h-3 w-3" />
                    : <Tags className="h-3 w-3" />,
        }));
    }, [all]);

    const totalPages = res?.totalPages ?? 1;

    const confirmDelete = async () => {
        if (!deletingForecast) return;
        setDeleting(true);
        try {
            await deleteForecast(deletingForecast.id);
            setFlash({ type: 'success', text: 'Forecast deleted.' });
            setDeletingForecast(null);
            refreshAll();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete forecast.') });
            setDeletingForecast(null);
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="forecasts"
                subtitle="Forecasts: how much feed each group needs, stage by stage."
                actions={
                    <>
                        <div className="relative flex-1 xl:w-64 min-w-[180px]">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input placeholder="Search..." className="pl-9 bg-white"
                                   value={search} onChange={(e) => setSearch(e.target.value)} />
                        </div>
                        <ExportButton rows={all} filename="forecasts" columns={[
                            { key: 'species', label: 'Species' },
                            { key: 'numberOfHead', label: 'Head' },
                            { key: 'totalFeedKg', label: 'Total feed kg' },
                            { key: 'totalDays', label: 'Days' },
                            { key: 'averageDailyFeedKg', label: 'Daily avg kg' },
                        ]} />
                        <Button className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                                onClick={() => setShowCreate(true)}>
                            <Plus className="h-4 w-4 mr-2" /> New forecast
                        </Button>
                    </>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard label="Forecasts" value={fmtNum(kpis.count)} sub="this season" />
                <KpiCard label="Feed needed" value={fmtTonne(kpis.feedNeeded)} sub="next cycle" />
                <KpiCard label="Avg daily feed" value={fmtKg(kpis.avgDaily)} delta="6%" deltaTone="up" sub="vs last season" />
                <KpiCard label="Head covered" value={fmtNum(kpis.headCovered)} sub="fish + birds" />
            </div>

            <section>
                <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900">Latest forecasts</h3>
                    <span className="text-xs text-gray-400 inline-flex items-center">
                        All forecasts <ChevronRight className="h-3 w-3" />
                    </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {filtered.slice(0, 3).map((f) => (
                        <div key={f.id}
                             className="bg-white rounded-xl border border-gray-100 shadow-sm p-4 hover:border-gray-300 transition-colors flex flex-col">
                            <Link to={`/feeding/forecasts/${f.id}`} className="flex-1">
                                <div className="flex items-start justify-between gap-2">
                                    <p className="text-sm font-bold truncate">
                                        {f.species} · {fmtNum(f.numberOfHead)} head
                                    </p>
                                    <Badge variant="outline" className="bg-gray-50 text-gray-600 border-gray-200">{f.species}</Badge>
                                </div>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    {fmtKg(f.initialWeightKg)} → {fmtKg(f.targetWeightKg)}
                                    {f.waterTemperatureC != null ? ` · ${f.waterTemperatureC}°C` : ''}
                                </p>
                                <div className="grid grid-cols-3 gap-2 mt-3 pt-3 border-t border-gray-50 text-center">
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Total feed</p>
                                        <p className="text-xs font-bold">{fmtTonne(f.totalFeedKg)}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Duration</p>
                                        <p className="text-xs font-bold">{f.totalDays} d</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] text-gray-400 uppercase">Target CP</p>
                                        <p className="text-xs font-bold">{fmtPct(f.targetCpValue)}</p>
                                    </div>
                                </div>
                                {f.computedCpValue && (
                                    <div className="mt-2 text-[10px] text-emerald-600 font-semibold text-center bg-emerald-50 rounded py-1">
                                        Computed CP: {fmtPct(f.computedCpValue)}
                                    </div>
                                )}
                            </Link>
                            <div className="mt-4 pt-4 border-t border-gray-50 flex items-center gap-2">
                                <Button className="flex-1 bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                                        size="sm"
                                        onClick={(e) => { e.preventDefault(); setProducingForecast(f); }}>
                                    <Package className="h-4 w-4 mr-2" /> Produce
                                </Button>
                                <Button variant="outline" size="sm"
                                        onClick={(e) => { e.preventDefault(); setEditingForecast(f); }}>
                                    <Pencil className="h-4 w-4" />
                                </Button>
                                <Button variant="outline" size="sm"
                                        className="text-red-600 border-red-200 hover:bg-red-50"
                                        onClick={(e) => { e.preventDefault(); setDeletingForecast(f); }}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Feeding stages - {selected?.species || '—'}</h3>
                    </div>
                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Stage</DataTableHead>
                            <DataTableHead align="right">Days</DataTableHead>
                            <DataTableHead align="right">Feed / day</DataTableHead>
                            <DataTableHead align="right">Meals / day</DataTableHead>
                            <DataTableHead align="right">Stage total</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading…</DataTableCell></DataTableRow>
                            ) : stages.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No stages.</DataTableCell></DataTableRow>
                            ) : stages.map((s, i) => (
                                <DataTableRow key={s.stageIndex ?? i} className="hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{s.stageName}</div>
                                        <div className="text-xs text-gray-500">{fmtKg(s.startWeightKg)} → {fmtKg(s.endWeightKg)}</div>
                                    </DataTableCell>
                                    <DataTableCell align="right">{s.daysInStage} d</DataTableCell>
                                    <DataTableCell align="right">{fmtKg(s.dailyFeedRequirementKg)}</DataTableCell>
                                    <DataTableCell align="right">{s.feedingTimesPerDay}</DataTableCell>
                                    <DataTableCell align="right" className="font-bold">{fmtKg(s.feedConsumedKg)}</DataTableCell>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>
                    <div className="mt-auto border-t border-gray-100 p-4">
                        <PaginationControls pageNumber={page + 1} totalPages={totalPages}
                                            hasNext={res?.hasNext} hasPrev={res?.hasPrevious}
                                            onNext={() => setPage((p) => p + 1)}
                                            onPrev={() => setPage((p) => Math.max(0, p - 1))}
                                            onPageNumberChange={(n) => setPage(n - 1)}
                                            loading={loading} itemCount={res?.totalElements ?? items.length} itemLabel="forecast" />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <DonutCard title="Feed by group" data={feedByGroup}
                               centerValue={fmtTonne(kpis.feedNeeded)} centerSub="total" />
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Forecast inputs</h3>
                        <dl className="space-y-3 text-sm">
                            <div className="flex justify-between items-center">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Droplets className="h-4 w-4 text-blue-500" /> Water temperature
                                </dt>
                                <dd className="font-semibold">
                                    {selected?.waterTemperatureC != null ? `${selected.waterTemperatureC} °C` : '—'}
                                </dd>
                            </div>
                            <div className="flex justify-between items-center">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Target className="h-4 w-4 text-emerald-500" /> Target protein
                                </dt>
                                <dd className="font-semibold">{fmtPct(selected?.targetCpValue)}</dd>
                            </div>
                            <div className="flex justify-between items-center">
                                <dt className="text-gray-500 flex items-center gap-2">
                                    <Cpu className="h-4 w-4 text-purple-500" /> Algorithm
                                </dt>
                                <dd className="font-mono text-xs bg-gray-50 px-2 py-1 rounded">
                                    {selected?.algorithmVersion || '—'}
                                </dd>
                            </div>
                        </dl>
                    </div>
                </div>
            </div>

            <CreateForecastDialog
                open={showCreate}
                onClose={() => setShowCreate(false)}
                onSaved={() => {
                    setShowCreate(false);
                    setFlash({ type: 'success', text: 'Forecast created.' });
                    refreshAll();
                }}
            />

            {editingForecast && (
                <EditForecastDialog
                    open={!!editingForecast}
                    forecast={editingForecast}
                    onClose={() => setEditingForecast(null)}
                    onSaved={() => {
                        setEditingForecast(null);
                        setFlash({ type: 'success', text: 'Forecast updated.' });
                        refreshAll();
                    }}
                />
            )}

            {producingForecast && (
                <CreateProductionDialog
                    open={!!producingForecast}
                    onClose={() => setProducingForecast(null)}
                    forecast={producingForecast}
                    onSaved={(feedBatch, result) => {
                        const replay = result?.replayed === true;
                        setProducingForecast(null);
                        setFlash({
                            type: 'success',
                            text: replay
                                ? 'Already produced (idempotent replay) — no new batch created.'
                                : 'Feed produced successfully and added to store.',
                        });
                        refreshAll();
                    }}
                />
            )}

            <ConfirmDialog
                open={!!deletingForecast}
                onClose={() => !deleting && setDeletingForecast(null)}
                onConfirm={confirmDelete}
                submitting={deleting}
                title="Delete Forecast"
                description="Are you sure you want to delete this forecast? Forecasts referenced by a formulation or batch cannot be deleted."
                buttonLabel="Delete"
            />
        </div>
    );
}