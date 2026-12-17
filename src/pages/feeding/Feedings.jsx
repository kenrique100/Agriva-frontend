import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { useFeedings, usePondOptions, useHouseOptions } from '@/hooks/useFeedings';
import { useFarmStore } from '@/hooks/useProductions';
import { uploadBulkFile } from '@/hooks/useFeedBulk';
import { extractErrorMessage } from '@/utils/formatters';
import { Plus, X, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FlashBanner from '@/components/shared/FlashBanner';
import PaginationControls from '@/components/shared/PaginationControls';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import FeedStoreCard from '@/components/feeding/FeedStoreCard';
import FeedingsTable from '@/components/feeding/FeedingsTable';
import ConsumerTypeBadge from '@/components/feeding/ConsumerTypeBadge';
import CreateFeedingDialog from './CreateFeedingDialog';
import FeedingHeader from '@/components/feeding/FeedingHeader';
import ExportButton from '@/components/feeding/ExportButton';

const PAGE_SIZE = 10;

export default function Feedings() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const consumptionEnabled = isEnabled('feeding', 'consumption');
    const productionEnabled = isEnabled('feeding', 'production');

    const [searchParams, setSearchParams] = useSearchParams();
    const filterType = searchParams.get('consumerType');
    const filterId = searchParams.get('consumerId');
    const [page, setPage] = useState(0);
    const {
        data: feedingsRes,
        loading,
        error,
        refetch,
    } = useFeedings(page, PAGE_SIZE, filterType, filterId, consumptionEnabled);

    const { data: store, loading: storeLoading, error: storeError, refetch: refetchStore } =
        useFarmStore(productionEnabled);

    const { data: pondsRes } = usePondOptions(filterType === 'FISHERY');
    const { data: housesRes } = useHouseOptions(filterType === 'POULTRY');

    const feedings = feedingsRes?.content || [];
    const hasNext = feedingsRes?.hasNext === true;
    const hasPrev = feedingsRes?.hasPrevious === true;
    const totalPages = feedingsRes?.totalPages ?? 1;

    const [showCreate, setShowCreate] = useState(false);
    const [flash, setFlash] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => { setPage(0); }, [filterType, filterId]);

    if (!consumptionEnabled) {
        return (
            <FeatureNotAvailable
                title="Feedings"
                message="Feed consumption is disabled on this server."
            />
        );
    }

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        try {
            const res = await uploadBulkFile('feedings', file);
            const { totalRows, queued, failed } = res || {};
            setFlash({
                type: (failed ?? 0) > 0 ? 'error' : 'success',
                text: `Uploaded ${totalRows ?? 0} rows. Queued ${queued ?? 0}, failed ${failed ?? 0}.`,
            });
            setPage(0);
            refetch();
            if (productionEnabled) refetchStore();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed.') });
        } finally {
            setIsUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const setFilterType = (next) => {
        const p = new URLSearchParams(searchParams);
        next ? p.set('consumerType', next) : p.delete('consumerType');
        p.delete('consumerId');
        setSearchParams(p, { replace: true });
    };

    const setFilterConsumer = (next) => {
        const p = new URLSearchParams(searchParams);
        next ? p.set('consumerId', next) : p.delete('consumerId');
        setSearchParams(p, { replace: true });
    };

    const options = filterType === 'FISHERY' ? pondsRes?.content : housesRes?.content;

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <FeedingHeader
                active="feedings"
                showTabs
                subtitle="Feed deliveries to ponds and poultry houses. Each feeding decrements the farm store."
                actions={
                    isMaster && (
                        <>
                            <input
                                type="file"
                                accept=".xlsx,.xls"
                                className="hidden"
                                ref={bulkInputRef}
                                onChange={handleBulkUpload}
                            />
                            <ExportButton
                                rows={feedings}
                                filename={`feedings_${new Date().toISOString().split('T')[0]}.csv`}
                                columns={[
                                    { key: 'fedAt', label: 'Date' },
                                    { key: 'consumerType', label: 'Type' },
                                    { key: 'consumerDisplayName', label: 'Consumer' },
                                    { key: 'quantityKg', label: 'Qty kg' },
                                    { key: 'notes', label: 'Notes' },
                                ]}
                            />
                            <Button
                                variant="outline"
                                className="bg-white"
                                onClick={() => bulkInputRef.current?.click()}
                                disabled={isUploading}
                            >
                                <Upload className="h-4 w-4 mr-2" />
                                {isUploading ? 'Uploading…' : 'Bulk upload'}
                            </Button>
                            <Button
                                className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                                onClick={() => setShowCreate(true)}
                            >
                                <Plus className="h-4 w-4 mr-2" /> Record Feeding
                            </Button>
                        </>
                    )
                }
            />

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {productionEnabled && (
                <FeedStoreCard
                    store={store}
                    loading={storeLoading}
                    error={storeError}
                    onRefresh={refetchStore}
                />
            )}

            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-gray-100 bg-white p-3 shadow-sm">
                <span className="font-medium text-sm text-gray-500">Filter:</span>
                <select
                    className="h-9 rounded-md border border-gray-200 px-3 text-sm bg-gray-50 focus:bg-white outline-none"
                    value={filterType || ''}
                    onChange={(e) => setFilterType(e.target.value || null)}
                >
                    <option value="">All consumer types</option>
                    <option value="FISHERY">FISHERY</option>
                    <option value="POULTRY">POULTRY</option>
                </select>
                {filterType && (
                    <select
                        className="h-9 rounded-md border border-gray-200 px-3 text-sm min-w-[200px] bg-gray-50 focus:bg-white outline-none"
                        value={filterId || ''}
                        onChange={(e) => setFilterConsumer(e.target.value || null)}
                    >
                        <option value="">
                            All {filterType === 'FISHERY' ? 'ponds' : 'houses'}
                        </option>
                        {options?.map((opt) => (
                            <option key={opt.id} value={opt.id}>
                                {opt.name}
                            </option>
                        ))}
                    </select>
                )}
                {(filterType || filterId) && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}
                    >
                        <X className="h-4 w-4 mr-1" /> Clear
                    </Button>
                )}
                {filterType && (
                    <span className="ml-auto text-xs text-gray-500 inline-flex items-center gap-1">
                        Filtered by <ConsumerTypeBadge type={filterType} />
                    </span>
                )}
            </div>

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <FeedingsTable feedings={feedings} loading={loading} error={error} showConsumer />
            </div>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => setPage((p) => p + 1)}
                onPrev={() => setPage((p) => Math.max(0, p - 1))}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={feedingsRes?.totalElements ?? feedings.length}
                itemLabel="feeding"
            />

            {showCreate && (
                <CreateFeedingDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={(c) => {
                        setShowCreate(false);
                        setFlash({
                            type: 'success',
                            text: `Fed ${c?.quantityKg} kg to ${c?.consumerDisplayName}.`,
                        });
                        refetch();
                        if (productionEnabled) refetchStore();
                    }}
                />
            )}
        </div>
    );
}