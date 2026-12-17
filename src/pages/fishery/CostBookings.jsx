import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Loader2, RefreshCw } from 'lucide-react';
import api from '@/services/api';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePonds } from '@/hooks/usePonds';
import { useFisheryCostBookings } from '@/hooks/useFisheryCostBookings';
import { extractErrorMessage, formatCurrency, formatNumber } from '@/utils/formatters';

import { Button } from '@/components/ui/button';
import PageHeader from '@/components/shared/PageHeader';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import FlashBanner from '@/components/shared/FlashBanner';
import StatCard from '@/components/feeding/StatCard';

import CostBookingTable from '@/components/fishery/CostBookingTable';

const STATUS_FILTERS = [
    { key: null,       label: 'All' },
    { key: 'UNBOOKED', label: 'Unbooked' },
    { key: 'BOOKED',   label: 'Booked' },
    { key: 'FAILED',   label: 'Failed' },
];

export default function CostBookings() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [statusFilter, setStatusFilter] = useState(null);

    // Backend returns a plain list; we fetch all and filter client-side.
    const { data: bookingsRes, loading, error, refetch } =
        useFisheryCostBookings({ skip: !isMaster });

    const allBookings = Array.isArray(bookingsRes) ? bookingsRes : [];

    const filteredBookings = useMemo(() => {
        if (!statusFilter) return allBookings;
        return allBookings.filter((b) => b.status === statusFilter);
    }, [allBookings, statusFilter]);

    const { data: pondsRes } = usePonds({ page: 0, size: 200, includeStock: false });
    const pondsMap = useMemo(() => {
        const map = new Map();
        (pondsRes?.content ?? []).forEach((p) => map.set(p.id, p.name));
        return map;
    }, [pondsRes]);

    const [busyId, setBusyId] = useState(null);
    const [busyBookAll, setBusyBookAll] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const stats = useMemo(() => {
        const total = allBookings.length;
        const unbooked = allBookings.filter((b) => b.status === 'UNBOOKED').length;
        const booked = allBookings.filter((b) => b.status === 'BOOKED').length;
        const failed = allBookings.filter((b) => b.status === 'FAILED').length;
        return { total, unbooked, booked, failed };
    }, [allBookings]);

    const handleBookOne = async (b) => {
        if (busyBookAll || busyId) return;
        setBusyId(b.id);
        try {
            await api.post(
                `/fishery/cost-bookings/${encodeURIComponent(b.sourceType)}/${b.sourceId}/book`
            );
            // Fetch the fresh list to read the outcome — the POST returns 200 either
            // way; the request succeeds but the actual booking may still FAIL in finance.
            const res = await api.get('/fishery/cost-bookings');
            const list = Array.isArray(res.data) ? res.data : [];
            const updated = list.find((x) => x.id === b.id);
            if (updated?.status === 'BOOKED') {
                setFlash({
                    type: 'success',
                    text: `Booking completed — ${formatCurrency(updated.amount, updated.currency)} posted to expenses.`,
                });
            } else if (updated?.status === 'FAILED') {
                setFlash({
                    type: 'error',
                    text: `Booking failed: ${updated.errorMessage || 'Finance refused the posting.'}`,
                });
            } else {
                setFlash({
                    type: 'info',
                    text: 'Booking request processed. Check the row status for the result.',
                });
            }
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to request booking.') });
        } finally {
            setBusyId(null);
        }
    };

    const handleBookAll = async () => {
        if (busyBookAll || busyId) return;
        setBusyBookAll(true);
        try {
            await api.post('/fishery/cost-bookings/book-all');
            const res = await api.get('/fishery/cost-bookings');
            const list = Array.isArray(res.data) ? res.data : [];
            const booked = list.filter((b) => b.status === 'BOOKED').length;
            const failed = list.filter((b) => b.status === 'FAILED').length;
            const unbooked = list.filter((b) => b.status === 'UNBOOKED').length;

            if (failed > 0 && unbooked === 0) {
                setFlash({
                    type: 'error',
                    text: `Book-all completed. ${booked} booked, ${failed} failed. See failed rows for details.`,
                });
            } else if (failed > 0) {
                setFlash({
                    type: 'info',
                    text: `Book-all processed. ${booked} booked, ${failed} failed, ${unbooked} still unbooked.`,
                });
            } else if (booked === 0 && unbooked === 0) {
                setFlash({ type: 'info', text: 'No eligible bookings to process.' });
            } else {
                setFlash({ type: 'success', text: `Book-all completed. ${booked} booking(s) posted.` });
            }
            refetch?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to request bulk booking.') });
        } finally {
            setBusyBookAll(false);
        }
    };

    if (!isEnabled('fishery')) {
        return <FeatureNotAvailable title="Fishery" message="The Fishery module is disabled." />;
    }
    if (!isMaster) {
        return (
            <FeatureNotAvailable
                title="Cost Bookings"
                message="Cost booking management is restricted to administrators."
                backTo="/fishery/ponds"
            />
        );
    }

    const bookAllDisabled = busyBookAll || busyId != null || stats.unbooked === 0 || loading;

    return (
        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Fishery Cost Bookings"
                subtitle="Post fishery operation costs into farm expenses."
                actions={
                    <div className="flex items-center gap-2 w-full sm:w-auto">
                        <Button
                            variant="outline"
                            onClick={() => refetch?.()}
                            disabled={loading || busyBookAll}
                            className="flex-1 sm:flex-none bg-white"
                        >
                            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                            Refresh
                        </Button>
                        <Button
                            variant="accent"
                            onClick={handleBookAll}
                            disabled={bookAllDisabled}
                            className="flex-1 sm:flex-none"
                        >
                            {busyBookAll
                                ? <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                : <BookOpen className="h-4 w-4 mr-2" />}
                            {busyBookAll ? 'Booking…' : `Book all (${stats.unbooked})`}
                        </Button>
                    </div>
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                    title="Total bookings"
                    value={loading ? '…' : formatNumber(stats.total)}
                    trend="All statuses"
                />
                <StatCard
                    title="Unbooked"
                    value={loading ? '…' : formatNumber(stats.unbooked)}
                    trend="Awaiting posting"
                    trendUp={false}
                />
                <StatCard
                    title="Booked"
                    value={loading ? '…' : formatNumber(stats.booked)}
                    trend="Posted to finance"
                />
                <StatCard
                    title="Failed"
                    value={loading ? '…' : formatNumber(stats.failed)}
                    trend="Need attention"
                    trendUp={false}
                />
            </div>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by status">
                {STATUS_FILTERS.map(({ key, label }) => (
                    <button
                        key={String(key)}
                        type="button"
                        aria-pressed={statusFilter === key}
                        onClick={() => setStatusFilter(key)}
                        className={`px-3 h-9 rounded-full border text-xs font-medium transition ${
                            statusFilter === key
                                ? 'bg-primary-600 text-white border-primary-600'
                                : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                        }`}
                    >
                        {label}
                    </button>
                ))}
            </div>

            <CostBookingTable
                bookings={filteredBookings}
                loading={loading}
                error={error}
                pondsMap={pondsMap}
                isMaster={isMaster}
                onBook={handleBookOne}
                busyId={busyId}
                busyBookAll={busyBookAll}
            />
        </div>
    );
}