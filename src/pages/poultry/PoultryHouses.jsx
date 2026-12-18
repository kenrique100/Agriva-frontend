import { useEffect, useState, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePoultryHouses } from '@/hooks/usePoultry';
import api from '@/services/api';
import { Plus, Filter, Egg } from 'lucide-react';
import { Button } from "@/components/ui/button";
import StatCard from '@/components/feeding/StatCard.jsx';
import EntityCard from '@/components/shared/EntityCard';
import DonutChart from '@/components/feeding/DonutChart.jsx';
import PageHeader from '@/components/shared/PageHeader';
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PaginationControls from '@/components/shared/PaginationControls';

export default function PoultryHouses() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const [page, setPage] = useState(0);

    const tabs = [
        { label: 'Houses', value: '/poultry/houses' },
        { label: 'Eggs', value: '/poultry/eggs' },
        { label: 'FCR', value: '/poultry/fcr' },
    ];

    const { data: response, loading } = usePoultryHouses(isEnabled('poultry') ? page : null, 20);
    const houses = response?.content || [];

    // N+1 Batch Summary Fetch (from your original code)
    const [summaryById, setSummaryById] = useState({});
    useEffect(() => {
        if (!houses.length) { setSummaryById({}); return; }
        let cancelled = false;
        Promise.all(
            houses.map((h) =>
                api.get(`/poultry/houses/${h.id}`)
                    .then((r) => [h.id, r.data?.batches || null])
                    .catch(() => [h.id, null])
            )
        ).then((entries) => {
            if (!cancelled) setSummaryById(Object.fromEntries(entries));
        });
        return () => { cancelled = true; };
    }, [houses]);

    if (!isEnabled('poultry')) return <FeatureNotAvailable title="Poultry" message="Module disabled." />;

    // Derived stats
    const totalBirds = Object.values(summaryById).reduce((sum, s) => sum + (s?.totalCurrentCount || 0), 0);

    // Derive species distribution for Donut
    const speciesCounts = {};
    Object.values(summaryById).forEach(s => {
        (s?.species || []).forEach(sp => {
            speciesCounts[sp] = (speciesCounts[sp] || 0) + 1; // Just counting occurrences for the chart
        });
    });

    const colors = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6'];
    const birdDonut = Object.keys(speciesCounts).map((sp, i) => ({
        name: sp,
        value: speciesCounts[sp],
        color: colors[i % colors.length]
    }));

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Poultry"
                subtitle="Houses, flocks, egg production, mortality and feed conversion."
                actions={isMaster && (
                    <Button variant="accent" onClick={() => navigate('/poultry/houses/new')}>
                        <Plus className="h-4 w-4 mr-2" /> Add house
                    </Button>
                )}
                tabs={tabs}
                activeTab={location.pathname}
                onTabChange={(val) => navigate(val)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Live birds" value={totalBirds.toLocaleString()} trend={`${houses.length} houses`} />
                <StatCard title="Egg rate" value="—" trend="Requires egg records" />
                <StatCard title="Mortality (7 d)" value="—" trend="Requires mortality data" />
                <StatCard title="Average FCR" value="—" trend="Requires FCR compute" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Houses</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {loading ? (
                                <p className="text-sm text-gray-500 col-span-2">Loading houses...</p>
                            ) : houses.length === 0 ? (
                                <p className="text-sm text-gray-500 col-span-2">No houses found.</p>
                            ) : houses.map(house => {
                                const summary = summaryById[house.id];
                                return (
                                    <EntityCard
                                        key={house.id}
                                        title={house.name}
                                        subtitle={`${house.location || 'Farm block'} · capacity ${house.capacity || 0}`}
                                        badgeText="Active"
                                        badgeVariant="default"
                                        fields={[
                                            { label: "Birds", value: summary?.totalCurrentCount?.toLocaleString() || '0' },
                                            { label: "Species", value: summary?.species?.join(', ') || '—' },
                                        ]}
                                        progress={summary?.totalCurrentCount > 0 ? 100 : 0}
                                        progressLabel="Occupancy"
                                        progressColor="bg-[#E89F16]"
                                        onClick={() => navigate(`/poultry/houses/${house.id}`)}
                                    />
                                );
                            })}
                        </div>
                        <PaginationControls
                            pageNumber={(response?.page ?? page) + 1}
                            totalPages={Math.max(1, response?.totalPages || 1)}
                            hasPrev={response?.hasPrevious ?? page > 0}
                            hasNext={response?.hasNext ?? false}
                            onPrev={() => setPage(p => Math.max(0, p - 1))}
                            onNext={() => setPage(p => p + 1)}
                            onPageNumberChange={n => setPage(n - 1)}
                            loading={loading}
                            itemCount={response?.totalElements ?? houses.length}
                            itemLabel="house"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-2">Birds by species</h2>
                        {birdDonut.length > 0 ? (
                            <>
                                <DonutChart data={birdDonut} centerValue={totalBirds.toLocaleString()} centerLabel="birds" />
                                <div className="mt-4 space-y-2">
                                    {birdDonut.map(d => (
                                        <div key={d.name} className="flex justify-between items-center text-xs">
                                            <span className="flex items-center gap-2 text-gray-600"><span className="h-2 w-2 rounded-full" style={{ backgroundColor: d.color }}></span> {d.name}</span>
                                            <span className="font-bold text-gray-900">{d.value} house(s)</span>
                                        </div>
                                    ))}
                                </div>
                            </>
                        ) : (
                            <p className="text-xs text-gray-500 text-center py-4">No species data available.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}