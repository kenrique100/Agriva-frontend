import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Fish, BookOpen } from 'lucide-react';

import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePonds } from '@/hooks/usePonds';
import { useFisherySummary } from '@/hooks/useFisherySummary';
import { deriveFisheryStatus } from '@/utils/fisheryStatus';
import api from '@/services/api';

import { Button } from '@/components/ui/button';
import PageHeader from '@/components/shared/PageHeader';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PaginationControls from '@/components/shared/PaginationControls';

import FisheryStatCards from '@/components/fishery/FisheryStatCards';
import AttentionBar from '@/components/fishery/AttentionBar';
import PondFilters from '@/components/fishery/PondFilters';
import PondCard from '@/components/fishery/PondCard';
import PondCardSkeleton from '@/components/fishery/PondCardSkeleton';

import CreatePondDialog from './CreatePondDialog';
import RecordMortalityDialog from './RecordMortalityDialog';
import RecordGrowthSampleDialog from './RecordGrowthSampleDialog';

const PAGE_SIZE = 12;
const EMPTY = [];

export default function Ponds() {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('filter') || 'all';
    const q = searchParams.get('q') || '';
    const page = Number(searchParams.get('page') || 0);

    // Local echo for the search input, debounced into the URL.
    const [searchLocal, setSearchLocal] = useState(q);
    const prevQRef = useRef(q);
    const searchTimeoutRef = useRef(null);
    useEffect(() => {
        if (q !== prevQRef.current) {
            setSearchLocal(q);
            prevQRef.current = q;
        }
    }, [q]);
    useEffect(() => () => clearTimeout(searchTimeoutRef.current), []);

    const { data: response, loading, refetch } = usePonds({
        page: isEnabled('fishery') ? page : null,
        size: PAGE_SIZE,
        includeStock: true,
        search: q,
    });

    const { data: summary } = useFisherySummary();

    const [showCreate, setShowCreate] = useState(false);
    const [activeDialog, setActiveDialog] = useState(null); // 'mortality' | 'sample'
    const [activePond, setActivePond] = useState(null);

    const ponds = response?.content ?? EMPTY;
    const hasNext = response?.hasNext ?? false;
    const hasPrev = response?.hasPrev ?? false;

    const visiblePonds = useMemo(() => {
        return ponds.filter((p) => {
            const status = deriveFisheryStatus(p);
            if (filter === 'attn')     return status === 'withdrawal' || status === 'needsSampling';
            if (filter === 'active')   return p.active !== false;
            if (filter === 'inactive') return p.active === false;
            return true;
        });
    }, [ponds, filter]);

    if (!isEnabled('fishery')) {
        return <FeatureNotAvailable title="Fishery" message="Module disabled." />;
    }

    const updateParams = (patch) => {
        const next = new URLSearchParams(searchParams);
        for (const [k, v] of Object.entries(patch)) {
            if (v == null || v === '') next.delete(k);
            else next.set(k, String(v));
        }
        setSearchParams(next, { replace: true });
    };

    const handleFilterChange = (nextFilter) => updateParams({ filter: nextFilter, page: 0 });
    const handleSearchChange = (value) => {
        setSearchLocal(value);
        clearTimeout(searchTimeoutRef.current);
        searchTimeoutRef.current = setTimeout(() => {
            prevQRef.current = value;
            updateParams({ q: value, page: 0 });
        }, 300);
    };
    const handleClearFilters = () => {
        clearTimeout(searchTimeoutRef.current);
        setSearchLocal('');
        prevQRef.current = '';
        updateParams({ filter: 'all', q: '', page: 0 });
    };
    const handleAttentionClick = () => updateParams({ filter: 'attn', page: 0 });

    const handleQuickAction = async (action, pond) => {
        if (action === 'feed') {
            navigate(`/feeding/feedings?consumerType=FISHERY&consumerId=${pond.id}`);
            return;
        }
        let stockRows = [];
        try {
            const { data } = await api.get(`/fishery/ponds/${pond.id}/stock`);
            stockRows = Array.isArray(data) ? data : (data?.content || []);
        } catch {
            // Dialog will show "no live stock" gracefully
        }
        setActivePond({ ...pond, stockRows });
        setActiveDialog(action);
    };

    const isFirstRunEmpty = !loading && ponds.length === 0 && !q && filter === 'all';
    const isFilterEmpty   = !loading && visiblePonds.length === 0 && !isFirstRunEmpty;

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <PageHeader
                title="Fishery"
                subtitle={
                    summary
                        ? `${summary.activePondCount ?? 0} active ponds · ${summary.totalFish ?? 0} fish`
                        : 'Ponds, stock, mortality, growth samples and treatments.'
                }
                actions={isMaster && (
                    <>
                        <Link to="/fishery/cost-bookings">
                            <Button variant="outline" className="bg-white">
                                <BookOpen className="h-4 w-4 mr-2" /> Cost bookings
                            </Button>
                        </Link>
                        <Button variant="accent" onClick={() => setShowCreate(true)}>
                            <Plus className="h-4 w-4 mr-2" /> Add pond
                        </Button>
                    </>
                )}
            />

            <FisheryStatCards summary={summary} loading={loading && !summary} />

            <AttentionBar summary={summary} onFilterAttention={handleAttentionClick} />

            <PondFilters
                filter={filter}
                search={searchLocal}
                onFilterChange={handleFilterChange}
                onSearchChange={handleSearchChange}
            />

            {loading && !response ? (
                <div
                    className="grid gap-4"
                    style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))' }}
                >
                    {Array.from({ length: 6 }).map((_, i) => <PondCardSkeleton key={i} />)}
                </div>
            ) : isFirstRunEmpty ? (
                <div className="text-center py-16 border border-dashed rounded-xl bg-muted/30">
                    <Fish className="h-10 w-10 mx-auto text-muted-foreground opacity-40" />
                    <h3 className="mt-3 font-semibold text-gray-900">Add your first pond</h3>
                    <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
                        Ponds are where fish live. Create one to start tracking stock, feed and health.
                    </p>
                    {isMaster && (
                        <Button variant="accent" className="mt-4" onClick={() => setShowCreate(true)}>
                            <Plus className="h-4 w-4 mr-2" /> Add pond
                        </Button>
                    )}
                </div>
            ) : isFilterEmpty ? (
                <div className="text-center py-16">
                    <Fish className="h-10 w-10 mx-auto text-muted-foreground opacity-40" />
                    <p className="mt-3 text-sm text-muted-foreground">No ponds match your filters.</p>
                    <Button variant="outline" className="mt-4" onClick={handleClearFilters}>
                        Clear filters
                    </Button>
                </div>
            ) : (
                <div
                    className="grid gap-4"
                    style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))' }}
                >
                    {visiblePonds.map((pond) => (
                        <PondCard
                            key={pond.id}
                            pond={pond}
                            onQuickAction={handleQuickAction}
                            sparklineData={pond.sampleHistory}
                        />
                    ))}
                </div>
            )}

            <PaginationControls
                pageNumber={page + 1}
                itemCount={visiblePonds.length}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => hasNext && updateParams({ page: page + 1 })}
                onPrev={() => hasPrev && updateParams({ page: Math.max(0, page - 1) })}
                loading={loading}
                itemLabel="pond"
            />

            {isMaster && (
                <button
                    type="button"
                    onClick={() => setShowCreate(true)}
                    aria-label="Add pond"
                    className="fixed bottom-20 right-5 md:hidden h-14 w-14 rounded-full bg-primary-600 text-white shadow-lg flex items-center justify-center hover:bg-primary-700 active:scale-95 transition z-30"
                >
                    <Plus className="h-6 w-6" />
                </button>
            )}

            {showCreate && (
                <CreatePondDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={() => { setShowCreate(false); refetch?.(); }}
                />
            )}

            {activeDialog === 'mortality' && activePond && (
                <RecordMortalityDialog
                    open
                    pondId={activePond.id}
                    pondName={activePond.name}
                    stockRows={activePond.stockRows || []}
                    onClose={() => { setActivePond(null); setActiveDialog(null); }}
                    onSaved={() => {
                        setActivePond(null); setActiveDialog(null);
                        refetch?.();
                    }}
                />
            )}

            {activeDialog === 'sample' && activePond && (
                <RecordGrowthSampleDialog
                    open
                    pondId={activePond.id}
                    pondName={activePond.name}
                    stockRows={activePond.stockRows || []}
                    onClose={() => { setActivePond(null); setActiveDialog(null); }}
                    onSaved={() => {
                        setActivePond(null); setActiveDialog(null);
                        refetch?.();
                    }}
                />
            )}
        </div>
    );
}