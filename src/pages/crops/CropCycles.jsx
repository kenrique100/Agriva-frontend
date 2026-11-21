import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCropCycles, useCycleStagingStats, useFields } from '@/hooks/useCrops';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Upload, Filter, ChevronRight } from 'lucide-react';
import { Button } from "@/components/ui/button";
import StatCard from '@/components/shared/StatCard';
import EntityCard from '@/components/shared/EntityCard';
import DonutChart from '@/components/shared/DonutChart';
import PageHeader from '@/components/shared/PageHeader';
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import api from '@/services/api';

export default function CropCycles() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: cycles, loading, refetch } = useCropCycles();
    const { data: fields } = useFields();
    const { data: stagingStats, refetch: refetchStats } = useCycleStagingStats();

    const [uploading, setUploading] = useState(false);
    const [flash, setFlash] = useState(null);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => {
        if (stagingStats?.PENDING > 0 || stagingStats?.RETRYING > 0) {
            const interval = setInterval(() => { refetch(); refetchStats(); }, 8000);
            return () => clearInterval(interval);
        }
    }, [stagingStats, refetch, refetchStats]);

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/crops/cycles/bulk', body);
            const { totalRows, created, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Queued: ${created}, Failed: ${failed}.` });
            setTimeout(() => { refetch(); refetchStats(); }, 5000);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const tabs = [
        { label: 'Cycles', value: '/crops/cycles' },
        { label: 'Fields', value: '/crops/fields' },
        { label: 'Crop catalog', value: '/crops/catalog' },
    ];

    // --- Derived Data for UI ---
    const activeCycles = useMemo(() => cycles?.filter(c => c.status === 'GROWING' || c.status === 'PLANTED') || [], [cycles]);
    const harvestedCycles = useMemo(() => cycles?.filter(c => c.status === 'HARVESTED') || [], [cycles]);
    const totalArea = useMemo(() => fields?.reduce((sum, f) => sum + (Number(f.sizeHectares) || 0), 0) || 0, [fields]);

    const statusCounts = useMemo(() => {
        const counts = { PLANNED: 0, PLANTED: 0, GROWING: 0, HARVESTED: 0, FAILED: 0 };
        cycles?.forEach(c => { if (counts[c.status] !== undefined) counts[c.status]++; });
        return counts;
    }, [cycles]);

    const totalCycles = cycles?.length || 1; // Prevent division by zero
    const donutData = [
        { name: 'Growing', value: statusCounts.GROWING, color: '#10b981' },
        { name: 'Planted', value: statusCounts.PLANTED, color: '#3b82f6' },
        { name: 'Planned', value: statusCounts.PLANNED, color: '#f59e0b' },
        { name: 'Harvested', value: statusCounts.HARVESTED, color: '#8b5cf6' },
    ].filter(d => d.value > 0).map(d => ({ ...d, value: Math.round((d.value / totalCycles) * 100) }));

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Crops"
                subtitle="Fields, crop catalog, growing cycles and harvests."
                actions={isMaster && (
                    <>
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="bg-white border-gray-200">
                            <Upload className="h-4 w-4 mr-2" /> {uploading ? 'Uploading…' : 'Bulk upload'}
                        </Button>
                        <Button variant="accent" onClick={() => navigate('/crops/cycles/new')}>
                            <Plus className="h-4 w-4 mr-2" /> New crop cycle
                        </Button>
                    </>
                )}
                tabs={tabs}
                activeTab={location.pathname}
                onTabChange={(val) => navigate(val)}
            />

            {flash && (
                <div className={`p-3 rounded-lg text-sm border ${flash.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-red-50 text-red-800 border-red-200'}`}>
                    {flash.text}
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Active cycles" value={activeCycles.length} trend={`${statusCounts.GROWING} growing, ${statusCounts.PLANTED} planted`} />
                <StatCard title="Fields" value={fields?.length || 0} trend={`${totalArea.toFixed(1)} ha total area`} />
                <StatCard title="Harvested YTD" value={statusCounts.HARVESTED} trend="Cycles completed" trendUp={true} />
                <StatCard title="Pending uploads" value={stagingStats?.PENDING || 0} trend="in staging, bulk import" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Active crop cycles</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {activeCycles.slice(0, 4).map(cycle => (
                                <EntityCard
                                    key={cycle.id}
                                    title={`${cycle.cropName} - ${cycle.fieldName}`}
                                    subtitle={`Planted ${formatDate(cycle.plantingDate)}`}
                                    badgeText={cycle.status}
                                    badgeVariant="default"
                                    fields={[
                                        { label: "Expected Harvest", value: formatDate(cycle.expectedHarvestDate) },
                                        { label: "Notes", value: cycle.notes || 'None' }
                                    ]}
                                    progress={50} // Placeholder if backend doesn't send exact progress yet
                                    progressLabel="Season progress"
                                    progressColor="bg-emerald-500"
                                    onClick={() => navigate(`/crops/cycles/${cycle.id}`)}
                                />
                            ))}
                            {activeCycles.length === 0 && <p className="text-sm text-gray-500 col-span-2">No active cycles found.</p>}
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Recent harvests</h2>
                        </div>
                        <DataTable>
                            <DataTableHeader>
                                <DataTableHead>Crop cycle</DataTableHead>
                                <DataTableHead>Harvest Date</DataTableHead>
                                <DataTableHead align="right">Status</DataTableHead>
                            </DataTableHeader>
                            <DataTableBody>
                                {harvestedCycles.length === 0 ? (
                                    <DataTableRow><DataTableCell colSpan={3} className="text-center py-6 text-gray-500">No harvests recorded yet.</DataTableCell></DataTableRow>
                                ) : harvestedCycles.slice(0, 5).map(c => (
                                    <DataTableRow key={c.id}>
                                        <DataTableCell className="font-medium text-gray-900">{c.cropName} - {c.fieldName}</DataTableCell>
                                        <DataTableCell className="text-gray-500">{formatDate(c.actualHarvestDate || c.expectedHarvestDate)}</DataTableCell>
                                        <DataTableCell align="right">
                                            <span className="px-2 py-1 bg-emerald-50 text-emerald-700 rounded text-xs font-bold">Completed</span>
                                        </DataTableCell>
                                    </DataTableRow>
                                ))}
                            </DataTableBody>
                        </DataTable>
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-2">Cycle status</h2>
                        <DonutChart data={donutData} centerValue={cycles?.length || 0} centerLabel="total" />
                        <div className="mt-4 space-y-2">
                            {donutData.map(d => (
                                <div key={d.name} className="flex justify-between items-center text-xs">
                                    <span className="flex items-center gap-2 text-gray-600"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}</span>
                                    <span className="font-bold text-gray-900">{d.value}%</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}