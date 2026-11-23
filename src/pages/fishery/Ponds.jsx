import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePonds } from '@/hooks/usePonds';
import api from '@/services/api';
import { Plus, Filter, Waves } from 'lucide-react';
import { Button } from "@/components/ui/button";
import StatCard from '@/components/feeding/StatCard.jsx';
import EntityCard from '@/components/shared/EntityCard';
import PageHeader from '@/components/shared/PageHeader';
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';

export default function Ponds() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const tabs = [
        { label: 'Ponds', value: '/fishery/ponds' },
        { label: 'Stock', value: '/fishery/stock' },
        { label: 'Mortality', value: '/fishery/mortality' },
    ];

    const { data: response, loading } = usePonds(isEnabled('fishery') ? 0 : null, 20);
    const ponds = response?.content || [];

    // N+1 Stock Summary Fetch
    const [stockByPondId, setStockByPondId] = useState({});
    useEffect(() => {
        if (!ponds.length) { setStockByPondId({}); return; }
        let cancelled = false;
        Promise.all(
            ponds.map((p) =>
                api.get(`/fishery/ponds/${p.id}`)
                    .then((r) => [p.id, r.data?.stock || null])
                    .catch(() => [p.id, null])
            )
        ).then((entries) => {
            if (!cancelled) setStockByPondId(Object.fromEntries(entries));
        });
        return () => { cancelled = true; };
    }, [ponds]);

    if (!isEnabled('fishery')) return <FeatureNotAvailable title="Fishery" message="Module disabled." />;

    // Derived stats
    const totalStock = Object.values(stockByPondId).reduce((sum, s) => sum + (s?.totalQuantity || 0), 0);

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Fishery"
                subtitle="Ponds, stock, mortality, growth samples and treatments."
                actions={isMaster && (
                    <Button variant="accent" onClick={() => navigate('/fishery/ponds/new')}>
                        <Plus className="h-4 w-4 mr-2" /> Add pond
                    </Button>
                )}
                tabs={tabs}
                activeTab={location.pathname}
                onTabChange={(val) => navigate(val)}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Active ponds" value={ponds.length} trend="Currently managed" />
                <StatCard title="Fish in stock" value={totalStock.toLocaleString()} trend="Across all ponds" trendUp={true} />
                <StatCard title="Mortality (30 d)" value="—" trend="Requires mortality data" />
                <StatCard title="Avg weight" value="—" trend="Requires sample data" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <div>
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-lg font-bold text-gray-900">Ponds</h2>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {loading ? (
                                <p className="text-sm text-gray-500 col-span-2">Loading ponds...</p>
                            ) : ponds.length === 0 ? (
                                <p className="text-sm text-gray-500 col-span-2">No ponds found.</p>
                            ) : ponds.slice(0, 4).map(pond => {
                                const stock = stockByPondId[pond.id];
                                return (
                                    <EntityCard
                                        key={pond.id}
                                        title={pond.name}
                                        subtitle={`${pond.surfaceAreaM2 || 0}m² · ${pond.depthM || 0}m deep`}
                                        badgeText="Active"
                                        badgeVariant="default"
                                        fields={[
                                            { label: "Stock", value: stock?.totalQuantity ? stock.totalQuantity.toLocaleString() : '0' },
                                            { label: "Species", value: stock?.species?.join(', ') || '—' },
                                        ]}
                                        progress={stock?.totalQuantity > 0 ? 100 : 0}
                                        progressLabel="Stocked"
                                        progressColor="bg-blue-500"
                                        onClick={() => navigate(`/fishery/ponds/${pond.id}`)}
                                    />
                                );
                            })}
                        </div>
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h2 className="text-sm font-bold text-gray-900 mb-4">Pond locations</h2>
                        <div className="space-y-3">
                            {ponds.map(p => (
                                <div key={p.id} className="flex justify-between items-center text-xs border-b border-gray-50 pb-2">
                                    <span className="font-medium text-gray-700">{p.name}</span>
                                    <span className="text-gray-500">{p.location || 'No location'}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}