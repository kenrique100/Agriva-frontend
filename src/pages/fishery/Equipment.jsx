import { useEffect, useMemo, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePonds } from '@/hooks/usePonds';
import { useCapability } from '@/hooks/useCapability';
import { useFisheryEquipment } from '@/hooks/useFisheryEquipment';
import api from '@/services/api';
import { extractErrorMessage, formatNumber } from '@/utils/formatters';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import PageHeader from '@/components/shared/PageHeader';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PaginationControls from '@/components/shared/PaginationControls';
import FlashBanner from '@/components/shared/FlashBanner';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import StatCard from '@/components/feeding/StatCard';

import EquipmentTable from '@/components/fishery/EquipmentTable';
import EquipmentDialog from '@/components/fishery/EquipmentDialog';
import EquipmentDetails from '@/components/fishery/EquipmentDetails';
import { getServiceState } from '@/components/fishery/EquipmentStatusBadge';

const PAGE_SIZE = 20;

const FILTERS = [
    { key: 'all',       label: 'All' },
    { key: 'attention', label: 'Due for service' },
    { key: 'pond',      label: 'Pond-linked' },
    { key: 'farm-wide', label: 'Farm-wide' },
];

export default function Equipment() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const fisheryEnabled = isEnabled('fishery');
    const cap = useCapability(fisheryEnabled ? '/fishery/equipment?page=0&size=1' : null);
    const equipmentEnabled = fisheryEnabled && cap.supported === true;

    const [page, setPage] = useState(0);
    const [filter, setFilter] = useState('all');
    const [search, setSearch] = useState('');

    const { data: res, loading, error, refetch } = useFisheryEquipment(
        equipmentEnabled ? { page, size: PAGE_SIZE } : { page: null }
    );

    const { data: pondsRes } = usePonds({ page: 0, size: 200, includeStock: false });
    const ponds = pondsRes?.content ?? [];
    const pondsMap = useMemo(() => {
        const map = new Map();
        ponds.forEach((p) => map.set(p.id, p.name));
        return map;
    }, [ponds]);

    const equipment = res?.content ?? [];
    const hasNext = res?.hasNext ?? false;
    const hasPrev = res?.hasPrevious ?? false;
    const totalPages = res?.totalPages ?? 1;
    const totalElements = res?.totalElements ?? equipment.length;

    const [showDialog, setShowDialog] = useState(false);
    const [editing, setEditing] = useState(null);
    const [viewing, setViewing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => { setPage(0); }, [filter, search]);

    useEffect(() => {
        if (res && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [res, page, totalPages]);

    const filtered = useMemo(() => {
        const q = search.trim().toLowerCase();
        return equipment.filter((e) => {
            if (q && !`${e.name} ${e.equipmentType}`.toLowerCase().includes(q)) return false;
            if (filter === 'attention') {
                const s = getServiceState(e.nextServiceOn);
                if (s !== 'OVERDUE' && s !== 'DUE_SOON') return false;
            }
            if (filter === 'farm-wide' && e.pondId) return false;
            if (filter === 'pond' && !e.pondId) return false;
            return true;
        });
    }, [equipment, filter, search]);

    const stats = useMemo(() => {
        const dueSoon = equipment.filter((e) => {
            const s = getServiceState(e.nextServiceOn);
            return s === 'OVERDUE' || s === 'DUE_SOON';
        }).length;
        const farmWide = equipment.filter((e) => !e.pondId).length;
        const pondLinked = equipment.filter((e) => !!e.pondId).length;
        const totalPower = equipment.reduce((sum, e) => sum + (Number(e.powerKw) || 0), 0);
        return { total: totalElements, dueSoon, farmWide, pondLinked, totalPower };
    }, [equipment, totalElements]);

    const handleSaved = () => {
        const wasEditing = !!editing;
        setShowDialog(false);
        setEditing(null);
        setFlash({ type: 'success', text: wasEditing ? 'Equipment updated.' : 'Equipment added.' });
        if (page !== 0 && !wasEditing) setPage(0);
        else refetch?.();
    };

    const handleDelete = async () => {
        if (!deleting) return;
        setDeleteBusy(true);
        try {
            await api.delete(`/fishery/equipment/${deleting.id}`);
            setFlash({ type: 'success', text: 'Equipment deleted.' });
            setDeleting(null);
            if (equipment.length === 1 && page > 0) setPage((p) => p - 1);
            else refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete equipment.') });
        } finally {
            setDeleteBusy(false);
        }
    };

    if (!fisheryEnabled) {
        return <FeatureNotAvailable title="Fishery" message="The Fishery module is disabled." />;
    }
    if (!cap.loading && cap.supported === false) {
        return <FeatureNotAvailable title="Equipment" message="Equipment management is not available on this farm." backTo="/fishery/ponds" />;
    }

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Fishery Equipment"
                subtitle="Register and monitor equipment across your ponds and farm."
                actions={isMaster && (
                    <Button variant="accent" onClick={() => { setEditing(null); setShowDialog(true); }}>
                        <Plus className="h-4 w-4 mr-2" /> Add equipment
                    </Button>
                )}
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                    title="Total equipment"
                    value={loading ? '…' : formatNumber(stats.total)}
                    trend="Registered"
                />
                <StatCard
                    title="Due for service"
                    value={loading ? '…' : formatNumber(stats.dueSoon)}
                    trend="Within 30 days or overdue"
                    trendUp={false}
                />
                <StatCard
                    title="Pond-linked"
                    value={loading ? '…' : formatNumber(stats.pondLinked)}
                    trend={`${formatNumber(stats.farmWide)} farm-wide`}
                />
                <StatCard
                    title="Total power"
                    value={loading ? '…' : `${formatNumber(stats.totalPower, { maximumFractionDigits: 1 })} kW`}
                    trend="Sum on current page"
                />
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        className="pl-9"
                        placeholder="Search by name or type…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        aria-label="Search equipment"
                    />
                </div>
                <div className="flex gap-2 flex-wrap" role="group" aria-label="Filter equipment">
                    {FILTERS.map(({ key, label }) => (
                        <button
                            key={key}
                            type="button"
                            aria-pressed={filter === key}
                            onClick={() => setFilter(key)}
                            className={`px-3 h-9 rounded-full border text-xs font-medium transition ${
                                filter === key
                                    ? 'bg-primary-600 text-white border-primary-600'
                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                            }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            <EquipmentTable
                equipment={filtered}
                loading={loading}
                error={error}
                pondsMap={pondsMap}
                isMaster={isMaster}
                onView={(e) => setViewing(e)}
                onEdit={(e) => { setEditing(e); setShowDialog(true); }}
                onDelete={(e) => setDeleting(e)}
            />

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                itemCount={totalElements}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => hasNext && setPage((p) => p + 1)}
                onPrev={() => hasPrev && setPage((p) => Math.max(0, p - 1))}
                onPageNumberChange={(n) => setPage(Math.max(0, n - 1))}
                loading={loading}
                itemLabel="equipment"
            />

            {isMaster && (
                <button
                    type="button"
                    onClick={() => { setEditing(null); setShowDialog(true); }}
                    aria-label="Add equipment"
                    className="fixed bottom-20 right-5 md:hidden h-14 w-14 rounded-full bg-primary-600 text-white shadow-lg flex items-center justify-center hover:bg-primary-700 active:scale-95 transition z-30"
                >
                    <Plus className="h-6 w-6" />
                </button>
            )}

            {showDialog && (
                <EquipmentDialog
                    open={showDialog}
                    onClose={() => { setShowDialog(false); setEditing(null); }}
                    onSaved={handleSaved}
                    equipment={editing}
                    ponds={ponds}
                />
            )}

            {viewing && (
                <EquipmentDetails
                    open={!!viewing}
                    onClose={() => setViewing(null)}
                    equipment={viewing}
                    pondName={viewing.pondId ? pondsMap.get(viewing.pondId) : null}
                />
            )}

            <ConfirmDialog
                open={!!deleting}
                onClose={() => !deleteBusy && setDeleting(null)}
                onConfirm={handleDelete}
                submitting={deleteBusy}
                title="Delete equipment"
                description={`Delete "${deleting?.name || ''}"? Historical records remain for audit.`}
                buttonLabel="Delete"
            />
        </div>
    );
}