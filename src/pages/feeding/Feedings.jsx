import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useFeedings, usePondOptions, useHouseOptions } from '@/hooks/useFeedings';
import { useFarmStore } from '@/hooks/useProductions';
import { Plus, Utensils, X } from 'lucide-react';

import { Button } from '@/components/ui/button';

import FlashBanner from '@/components/shared/FlashBanner';
import PaginationControls from '@/components/shared/PaginationControls';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import FeedStoreCard from '@/components/feeding/FeedStoreCard';
import FeedingsTable from '@/components/feeding/FeedingsTable';
import ConsumerTypeBadge from '@/components/feeding/ConsumerTypeBadge';

import CreateFeedingDialog from './CreateFeedingDialog';

const PAGE_SIZE = 20;

export default function Feedings() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const fisheryAvailable = isEnabled('fishery');
    const poultryAvailable = isEnabled('poultry');

    const consumptionEnabled = isEnabled('feeding', 'consumption');
    const productionEnabled  = isEnabled('feeding', 'production');

    // Filters live in URL so links from Pond/House detail tabs are shareable
    const [searchParams, setSearchParams] = useSearchParams();
    const filterType = searchParams.get('consumerType');
    const filterId   = searchParams.get('consumerId');

    const [page, setPage] = useState(0);

    // Data
    const {
        data: feedingsRes, loading, error, refetch: refetchFeedings,
    } = useFeedings(
        consumptionEnabled ? page : null,
        PAGE_SIZE,
        filterType,
        filterId
    );

    const {
        data: store, loading: storeLoading, error: storeError,
        refetch: refetchStore,
    } = useFarmStore(productionEnabled);

    const feedings = feedingsRes?.content || [];
    const hasNext  = feedingsRes?.hasNext === true;
    const hasPrev  = feedingsRes?.hasPrevious === true;
    const pageNumber = (feedingsRes?.page ?? page) + 1;

    // Consumer filter options
    const { data: filterPondsRes }  = usePondOptions(filterType === 'FISHERY' && fisheryAvailable);
    const { data: filterHousesRes } = useHouseOptions(filterType === 'POULTRY' && poultryAvailable);

    const consumerOptions = useMemo(() => {
        if (filterType === 'FISHERY') return filterPondsRes?.content || [];
        if (filterType === 'POULTRY') return filterHousesRes?.content || [];
        return [];
    }, [filterType, filterPondsRes, filterHousesRes]);

    const [showCreate, setShowCreate] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    // Reset page when filters change
    useEffect(() => {
        setPage(0);
    }, [filterType, filterId]);

    if (!consumptionEnabled) {
        return (
            <FeatureNotAvailable
                title="Feedings"
                message="Feed consumption is disabled on this server. Contact your farm administrator."
            />
        );
    }

    const goNext = () => { if (hasNext) setPage((p) => p + 1); };
    const goPrev = () => { if (hasPrev) setPage((p) => Math.max(0, p - 1)); };

    const setFilterType = (next) => {
        const params = new URLSearchParams(searchParams);
        if (next) params.set('consumerType', next);
        else params.delete('consumerType');
        params.delete('consumerId');
        setSearchParams(params, { replace: true });
    };

    const setFilterConsumer = (next) => {
        const params = new URLSearchParams(searchParams);
        if (next) params.set('consumerId', next);
        else params.delete('consumerId');
        setSearchParams(params, { replace: true });
    };

    const clearFilters = () => {
        setSearchParams(new URLSearchParams(), { replace: true });
    };

    const hasFilter = !!filterType || !!filterId;

    const handleCreateSaved = (created) => {
        setShowCreate(false);
        setFlash({
            type: 'success',
            text: `Fed ${created?.quantityKg ?? '—'} kg to ${created?.consumerDisplayName ?? ''}.`,
        });
        refetchFeedings();
        if (productionEnabled) refetchStore();
    };

    // Consumer type choices respecting feature flags
    const typeChoices = [];
    if (fisheryAvailable) typeChoices.push('FISHERY');
    if (poultryAvailable) typeChoices.push('POULTRY');

    return (
        <div className="space-y-6 max-w-7xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Feedings</h2>
                    <p className="text-sm text-muted-foreground mt-1">
                        Feed deliveries to ponds and poultry houses. Each feeding decrements the farm store.
                    </p>
                </div>
                {isMaster && (
                    <Button
                        onClick={() => setShowCreate(true)}
                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"
                    >
                        <Plus className="w-4 h-4 mr-2" /> Record Feeding
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {productionEnabled && (
                <FeedStoreCard
                    store={store}
                    loading={storeLoading}
                    error={storeError}
                    onRefresh={refetchStore}
                />
            )}

            {/* Filter bar */}
            <div className="flex flex-wrap items-center gap-3 rounded-lg border bg-white p-3">
                <div className="flex items-center gap-2 text-sm">
                    <span className="font-medium text-muted-foreground">Filter:</span>
                </div>

                <select
                    className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm"
                    value={filterType || ''}
                    onChange={(e) => setFilterType(e.target.value || null)}
                >
                    <option value="">All consumer types</option>
                    {typeChoices.map((t) => (
                        <option key={t} value={t}>{t}</option>
                    ))}
                </select>

                {filterType && (
                    <select
                        className="h-9 rounded-md border border-input bg-background px-3 py-1 text-sm min-w-[200px]"
                        value={filterId || ''}
                        onChange={(e) => setFilterConsumer(e.target.value || null)}
                    >
                        <option value="">All {filterType === 'FISHERY' ? 'ponds' : 'houses'}</option>
                        {consumerOptions.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}{c.location ? ` — ${c.location}` : ''}
                            </option>
                        ))}
                    </select>
                )}

                {hasFilter && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={clearFilters}
                        className="text-muted-foreground"
                    >
                        <X className="h-4 w-4 mr-1" /> Clear
                    </Button>
                )}

                {filterType && filterId && consumerOptions.find((c) => c.id === filterId) && (
                    <span className="ml-auto text-xs text-muted-foreground">
                        Filtered by{' '}
                        <ConsumerTypeBadge type={filterType} />
                        {' '}
                        <strong className="text-foreground">
                            {consumerOptions.find((c) => c.id === filterId)?.name}
                        </strong>
                    </span>
                )}
            </div>

            <FeedingsTable
                feedings={feedings}
                loading={loading}
                error={error}
                showConsumer={true}
                emptyDescription={
                    hasFilter
                        ? 'No feedings match the current filter.'
                        : isMaster
                            ? 'Record your first feeding to start tracking consumption.'
                            : 'No feedings recorded on this farm yet.'
                }
            />

            <PaginationControls
                pageNumber={pageNumber}
                itemCount={feedings.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                loading={loading}
                itemLabel="feeding"
            />

            {showCreate && (
                <CreateFeedingDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={handleCreateSaved}
                />
            )}
        </div>
    );
}