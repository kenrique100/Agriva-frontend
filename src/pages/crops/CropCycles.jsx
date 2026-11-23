import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCropCycles, useCycleStagingStats, useFields } from '@/hooks/useCrops';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Upload, Filter, Sprout, Droplets, FlaskConical, Bug, LayoutGrid } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import DonutChart from '@/components/feeding/DonutChart.jsx';
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import api from '@/services/api';
import { CYCLE_STATUS_COLORS, getDaysLeft, calculateProgress } from '@/utils/cropUtils';
import CropTabs from '@/components/crops/CropTabs';
import CreateCycleDialog from './CreateCycleDialog';

export default function CropCycles() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: cycles, refetch } = useCropCycles();
    const { data: fields } = useFields();
    const { data: stagingStats, refetch: refetchStats } = useCycleStagingStats();

    const [uploading, setUploading] = useState(false);
    const [flash, setFlash] = useState(null);
    const [harvests, setHarvests] = useState([]);
    const [activities, setActivities] = useState([]);
    const [showCreateCycle, setShowCreateCycle] = useState(false);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!cycles || cycles.length === 0) return;

        const activeCycles = cycles.filter(c => c.status !== 'FAILED');

        const harvestPromises = activeCycles.filter(c => c.status === 'HARVESTED').slice(0, 5).map(c =>
            api.get(`/crops/cycles/${c.id}/harvests`).then(res => res.data.map(h => ({ ...h, cropCycleName: `${c.cropName} - ${c.fieldName}` }))).catch(() => [])
        );
        Promise.all(harvestPromises).then(res => setHarvests(res.flat().sort((a,b) => new Date(b.harvestDate) - new Date(a.harvestDate))));

        const actPromises = activeCycles.filter(c => c.status !== 'HARVESTED').slice(0, 5).map(c =>
            api.get(`/crops/cycles/${c.id}/activities`).then(res => res.data.map(a => ({ ...a, cropName: c.cropName, fieldName: c.fieldName }))).catch(() => [])
        );
        Promise.all(actPromises).then(res => setActivities(res.flat().sort((a,b) => new Date(b.activityDate) - new Date(a.activityDate)).slice(0, 5)));

    }, [cycles]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/crops/cycles/bulk', body);
            const { totalRows, queued, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Queued: ${queued}, Failed: ${failed}.` });
            setTimeout(() => { refetch(); refetchStats(); }, 5000);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const activeCycles = useMemo(() => cycles?.filter(c => c.status === 'GROWING' || c.status === 'PLANTED' || c.status === 'PLANNED') || [], [cycles]);
    const totalArea = useMemo(() => fields?.reduce((sum, f) => sum + (Number(f.sizeHectares) || 0), 0) || 0, [fields]);
    const statusCounts = useMemo(() => {
        const counts = { PLANNED: 0, PLANTED: 0, GROWING: 0, HARVESTED: 0, FAILED: 0 };
        cycles?.forEach(c => { if (counts[c.status] !== undefined) counts[c.status]++; });
        return counts;
    }, [cycles]);

    // Renders "Starts in Xd" for PLANNED, else "Xd" / "Xd overdue" / "Due today"
    const renderDaysLeft = (cycle) => {
        const daysLeft = getDaysLeft(cycle.expectedHarvestDate);
        if (cycle.status === 'PLANNED') {
            return <>Starts in {Math.abs(daysLeft)}d</>;
        }
        if (daysLeft > 0) return <>{daysLeft}d</>;
        if (daysLeft === 0) return <>Due today</>;
        return <>{Math.abs(daysLeft)}d overdue</>;
    };

    const totalCycles = cycles?.length || 1;
    const donutData = [
        { name: 'Growing', value: statusCounts.GROWING, color: '#10b981' },
        { name: 'Planted', value: statusCounts.PLANTED, color: '#3b82f6' },
        { name: 'Planned', value: statusCounts.PLANNED, color: '#f59e0b' },
        { name: 'Harvested', value: statusCounts.HARVESTED, color: '#8b5cf6' },
    ].filter(d => d.value > 0).map(d => ({ ...d, value: Math.round((d.value / totalCycles) * 100) }));

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">Crops</h2>
                    <p className="text-sm text-gray-500 mt-1">Fields, crop catalog, growing cycles and harvests.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Input placeholder="Search..." className="pl-9 bg-white" />
                    </div>
                    {isMaster && (
                        <>
                            <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                            <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="bg-white border-gray-200">
                                <Upload className="h-4 w-4 mr-2" /> {uploading ? 'Uploading…' : 'Bulk upload'}
                            </Button>
                            <Button onClick={() => setShowCreateCycle(true)} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                                <Plus className="h-4 w-4 mr-2" /> New crop cycle
                            </Button>
                        </>
                    )}
                </div>
            </div>

            <CropTabs />

            {flash && (
                <div className={`p-3 rounded-lg text-sm border ${flash.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-800 border-red-200'}`}>
                    {flash.text}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Active cycles</p>
                    <h3 className="text-2xl font-bold text-gray-900">{activeCycles.length}</h3>
                    <p className="text-xs text-gray-400 mt-1">{statusCounts.PLANTED} planted <span className="text-gray-300">·</span> {statusCounts.GROWING} growing now</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Fields</p>
                    <h3 className="text-2xl font-bold text-gray-900">{fields?.length || 0}</h3>
                    <p className="text-xs text-gray-400 mt-1">{totalArea.toFixed(1)} ha total area</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Harvested YTD</p>
                    <h3 className="text-2xl font-bold text-gray-900">{statusCounts.HARVESTED}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">↑ 9.6% <span className="text-gray-400 font-normal">vs last year</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Pending uploads</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stagingStats?.PENDING || 0}</h3>
                    <p className="text-xs text-gray-400 mt-1">in staging, bulk import</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Active crop cycles</h2>
                            <button onClick={() => navigate('/crops/cycles')} className="text-sm text-[#0B4E2E] font-medium hover:underline">View all cycles &gt;</button>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {activeCycles.slice(0, 4).map(cycle => {
                                const progress = calculateProgress(cycle.plantingDate, cycle.expectedHarvestDate);
                                const field = fields?.find(f => f.id === cycle.fieldId);

                                return (
                                    <div key={cycle.id} onClick={() => navigate(`/crops/cycles/${cycle.id}`)} className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 cursor-pointer hover:shadow-md transition-shadow">
                                        <div className="flex justify-between items-start mb-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                                                    <Sprout className="h-5 w-5" />
                                                </div>
                                                <div>
                                                    <h4 className="font-bold text-gray-900">{cycle.cropName} - {cycle.fieldName}</h4>
                                                    <p className="text-xs text-gray-500 mt-0.5">Planted {formatDate(cycle.plantingDate)} · Harvest {formatDate(cycle.expectedHarvestDate)}</p>
                                                </div>
                                            </div>
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${CYCLE_STATUS_COLORS[cycle.status] || 'bg-gray-100'}`}>
                                                {cycle.status}
                                            </span>
                                        </div>

                                        <div className="grid grid-cols-3 gap-2 mb-4">
                                            <div>
                                                <p className="text-[10px] text-gray-400 uppercase font-semibold">Field</p>
                                                <p className="text-sm font-medium text-gray-900">{field?.sizeHectares || '—'} ha</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 uppercase font-semibold">Soil</p>
                                                <p className="text-sm font-medium text-gray-900">{field?.soilType?.replace(/_/g, ' ').toLowerCase() || '—'}</p>
                                            </div>
                                            <div>
                                                <p className="text-[10px] text-gray-400 uppercase font-semibold">Days left</p>
                                                <p className="text-sm font-medium text-gray-900">{renderDaysLeft(cycle)}</p>
                                            </div>
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex justify-between text-xs font-medium text-gray-500">
                                                <span>Growth progress</span>
                                                <span>{progress}%</span>
                                            </div>
                                            <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                                <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${progress}%` }} />
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                            <h3 className="font-bold text-gray-900">Recent harvests</h3>
                            <button onClick={() => navigate('/crops/harvests')} className="text-sm text-[#0B4E2E] font-medium hover:underline">View all &gt;</button>
                        </div>
                        <DataTable>
                            <DataTableHeader>
                                <DataTableHead>Crop cycle</DataTableHead>
                                <DataTableHead>Date</DataTableHead>
                                <DataTableHead align="right">Quantity</DataTableHead>
                                <DataTableHead>Grade</DataTableHead>
                                <DataTableHead align="right">Income</DataTableHead>
                            </DataTableHeader>
                            <DataTableBody>
                                {harvests.length === 0 ? (
                                    <DataTableRow><DataTableCell colSpan={5} className="text-center py-6 text-gray-500">No harvests recorded yet.</DataTableCell></DataTableRow>
                                ) : harvests.slice(0, 5).map(h => (
                                    <DataTableRow key={h.id} className="hover:bg-gray-50">
                                        <DataTableCell><div className="font-semibold text-gray-900">{h.cropCycleName}</div></DataTableCell>
                                        <DataTableCell className="text-gray-500 text-sm">{formatDate(h.harvestDate)}</DataTableCell>
                                        <DataTableCell align="right" className="font-medium text-gray-900">{h.quantity} {h.unit}</DataTableCell>
                                        <DataTableCell className="text-gray-500 text-sm">{h.qualityGrade || '—'}</DataTableCell>
                                        <DataTableCell align="right">
                                            {h.linkedIncomeId ? (
                                                <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">Linked</span>
                                            ) : (
                                                <span className="text-xs font-semibold text-gray-400 bg-gray-50 px-2 py-0.5 rounded">Not linked</span>
                                            )}
                                        </DataTableCell>
                                    </DataTableRow>
                                ))}
                            </DataTableBody>
                        </DataTable>
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-4">Cycle status</h2>
                        <div className="h-48 relative">
                            <DonutChart data={donutData} centerValue={cycles?.length || 0} centerLabel="active" />
                        </div>
                        <div className="mt-4 space-y-2">
                            {donutData.map(d => (
                                <div key={d.name} className="flex justify-between items-center text-xs">
                                    <span className="flex items-center gap-2 text-gray-600"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}</span>
                                    <span className="font-bold text-gray-900">{d.value}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Recent activities</h3>
                            <button onClick={() => navigate('/crops/cycles')} className="text-xs text-[#0B4E2E] font-medium hover:underline">All &gt;</button>
                        </div>
                        <div className="space-y-4">
                            {activities.length === 0 ? (
                                <p className="text-xs text-gray-500">No recent activities.</p>
                            ) : activities.map(a => {
                                const Icon = a.activityType === 'IRRIGATION' ? Droplets : a.activityType === 'FERTILIZER' ? FlaskConical : a.activityType === 'PESTICIDE' ? Bug : LayoutGrid;
                                const color = a.activityType === 'IRRIGATION' ? 'blue' : a.activityType === 'FERTILIZER' ? 'emerald' : a.activityType === 'PESTICIDE' ? 'amber' : 'gray';

                                return (
                                    <div key={a.id} className="flex items-center justify-between">
                                        <div className="flex items-center gap-3">
                                            <div className={`w-8 h-8 rounded-full bg-${color}-50 flex items-center justify-center text-${color}-600`}>
                                                <Icon className="h-4 w-4" />
                                            </div>
                                            <div>
                                                <p className="text-xs font-semibold text-gray-900">{a.activityType.replace(/_/g, ' ')}</p>
                                                <p className="text-[10px] text-gray-500">{a.cropName} · {formatDate(a.activityDate)}</p>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-bold text-gray-500 bg-gray-100 px-2 py-0.5 rounded">Done</span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {showCreateCycle && (
                <CreateCycleDialog
                    open={showCreateCycle}
                    onClose={() => setShowCreateCycle(false)}
                    onSaved={() => {
                        refetch();
                        setShowCreateCycle(false);
                    }}
                />
            )}
        </div>
    );
}