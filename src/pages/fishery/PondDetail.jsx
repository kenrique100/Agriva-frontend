import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Fish, Activity, Stethoscope, TrendingUp, Utensils, Package, ArrowRightLeft } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePond, usePondStock } from '@/hooks/usePonds';
import { useWithdrawal } from '@/hooks/useWithdrawal';
import { useBatches } from '@/hooks/useBatches';
import { useCapability } from '@/hooks/useCapability';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';

import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import FlashBanner from '@/components/shared/FlashBanner';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import ConfirmDialog from '@/components/ui/confirm-dialog';

import PondHero from '@/components/fishery/PondHero';
import QuickActionBar from '@/components/fishery/QuickActionBar';
import StockTable from '@/components/fishery/StockTable';
import BatchesList from '@/components/fishery/BatchesList';
import MovementsTab from '@/components/fishery/MovementsTab';
import HarvestsTab from '@/components/fishery/HarvestsTab';
import MortalityForm from '@/components/fishery/MortalityForm';
import SampleForm from '@/components/fishery/SampleForm';
import FeedForm from '@/components/fishery/FeedForm';
import TransferDialog from '@/components/fishery/TransferDialog';
import AdjustStockDialog from '@/components/fishery/AdjustStockDialog';
import HarvestDialog from '@/components/fishery/HarvestDialog';

import CreatePondDialog from './CreatePondDialog';
import AddPondStockDialog from './AddPondStockDialog';
import MortalityTab from './MortalityTab';
import GrowthSamplesTab from './GrowthSamplesTab';
import TreatmentsTab from './TreatmentsTab';
import FeedingsTab from './FeedingsTab';

const TAB_KEYS = ['growth', 'stock', 'feedings', 'mortality', 'treatments', 'harvests', 'movements'];

export default function PondDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [searchParams, setSearchParams] = useSearchParams();
    const requestedTab = searchParams.get('tab') || 'growth';
    const tab = TAB_KEYS.includes(requestedTab) ? requestedTab : 'growth';

    const { data: pond, loading, error, refetch: refetchPond } = usePond(id);
    const { data: stockRows, loading: stockLoading, error: stockError, refetch: refetchStock } = usePondStock(id);
    const { data: withdrawal, refetch: refetchWithdrawal } = useWithdrawal(id);
    const { data: batchesRes, loading: batchesLoading, refetch: refetchBatches } = useBatches(id, 0, 50);
    const batches = batchesRes?.content ?? [];

    const movementsCap = useCapability(id ? `/fishery/ponds/${id}/stock/movements?page=0&size=1` : null);

    const [showEdit, setShowEdit] = useState(false);
    const [showAddStock, setShowAddStock] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [showFeed, setShowFeed] = useState(false);
    const [showMortality, setShowMortality] = useState(false);
    const [showSample, setShowSample] = useState(false);
    const [showHarvest, setShowHarvest] = useState(false);
    const [transferTarget, setTransferTarget] = useState(null);
    const [adjustTarget, setAdjustTarget] = useState(null);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const refreshAll = () => {
        refetchPond();
        refetchStock();
        refetchWithdrawal?.();
        refetchBatches?.();
    };

    const handleDelete = async () => {
        setDeletingBusy(true);
        try {
            await api.delete(`/fishery/ponds/${id}`);
            navigate('/fishery/ponds', { replace: true });
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete pond.') });
            setShowDelete(false);
        } finally {
            setDeletingBusy(false);
        }
    };

    const handleToggleActive = async () => {
        try {
            await api.patch(`/fishery/ponds/${id}/status`, { active: !pond.active });
            setFlash({ type: 'success', text: pond.active ? 'Pond deactivated.' : 'Pond activated.' });
            refetchPond();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to toggle status.') });
        }
    };

    const handleAction = (key) => {
        if (key === 'feed') setShowFeed(true);
        else if (key === 'mortality') setShowMortality(true);
        else if (key === 'sample') setShowSample(true);
        else if (key === 'harvest') setShowHarvest(true);
        else if (key === 'treatment') setSearchParams({ tab: 'treatments' }, { replace: true });
        else if (key === 'transfer') setFlash({ type: 'info', text: 'Choose a row in the Stock tab to transfer.' });
        else if (key === 'adjust') setFlash({ type: 'info', text: 'Choose a row in the Stock tab to adjust.' });
    };

    const setTab = (value) => setSearchParams({ tab: value }, { replace: true });

    if (!isEnabled('fishery')) {
        return <FeatureNotAvailable title="Fishery" message="The Fishery module is disabled." backTo="/dashboard" />;
    }
    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading pond…</div>;
    if (error || !pond) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <Activity className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Pond not found</h2>
                        <p className="text-sm text-red-800 mt-1">{error || 'This pond may have been deleted.'}</p>
                        <Link to="/fishery/ponds" className="inline-block mt-4">
                            <Button variant="outline" size="sm"><ArrowLeft className="h-4 w-4 mr-1" /> Back to Ponds</Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const tabs = [
        { key: 'growth',      label: 'Growth',     Icon: TrendingUp },
        { key: 'stock',       label: 'Stock',      Icon: Fish },
        { key: 'feedings',    label: 'Feedings',   Icon: Utensils },
        ...(isEnabled('fishery', 'mortality')  ? [{ key: 'mortality',  label: 'Mortality',  Icon: Activity }] : []),
        ...(isEnabled('fishery', 'treatments') ? [{ key: 'treatments', label: 'Treatments', Icon: Stethoscope }] : []),
        { key: 'harvests',    label: 'Harvests',   Icon: Package },
        ...(movementsCap.supported ? [{ key: 'movements', label: 'Movements', Icon: ArrowRightLeft }] : []),
    ];

    return (
        <div className="max-w-6xl mx-auto px-4 py-4 sm:px-6 sm:py-6 space-y-4">
            <Button variant="ghost" size="sm" onClick={() => navigate('/fishery/ponds')} className="-ml-2">
                <ArrowLeft className="h-4 w-4 mr-1" /> All ponds
            </Button>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <PondHero
                pond={pond}
                isMaster={isMaster}
                withdrawal={withdrawal}
                onEdit={() => setShowEdit(true)}
                onDelete={() => setShowDelete(true)}
                onToggleActive={handleToggleActive}
            />

            <QuickActionBar
                isMaster={isMaster}
                disabled={false}
                onAction={handleAction}
                showTransfer={false}
                showAdjust={false}
            />

            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <Tabs value={tab} onValueChange={setTab}>
                    <div className="border-b bg-muted/30">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-1 overflow-x-auto flex-nowrap">
                            {tabs.map(({ key, label, Icon }) => (
                                <TabsTrigger
                                    key={key} value={key}
                                    className="shrink-0 rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-3 pb-3 pt-3 text-sm font-medium"
                                >
                                    <Icon className="h-4 w-4 mr-1.5" /> {label}
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    <TabsContent value="growth" className="m-0 p-4 sm:p-6">
                        <GrowthSamplesTab pondId={id} isMaster={isMaster} onRecord={() => setShowSample(true)} />
                    </TabsContent>

                    <TabsContent value="stock" className="m-0 p-4 sm:p-6 space-y-4">
                        <StockTable
                            rows={stockRows}
                            loading={stockLoading}
                            error={stockError}
                            isMaster={isMaster}
                            canTransfer
                            onAddStock={() => setShowAddStock(true)}
                            onHarvest={() => setShowHarvest(true)}
                            onAdjust={(row) => setAdjustTarget(row)}
                            onTransfer={(row) => setTransferTarget(row)}
                        />
                        <div className="pt-2 border-t">
                            <BatchesList batches={batches} loading={batchesLoading} />
                        </div>
                    </TabsContent>

                    <TabsContent value="feedings" className="m-0 p-4 sm:p-6">
                        <FeedingsTab pondId={id} isMaster={isMaster} onRecord={() => setShowFeed(true)} />
                    </TabsContent>

                    {isEnabled('fishery', 'mortality') && (
                        <TabsContent value="mortality" className="m-0 p-4 sm:p-6">
                            <MortalityTab
                                pondId={id}
                                isMaster={isMaster}
                                onRecord={() => setShowMortality(true)}
                            />
                        </TabsContent>
                    )}

                    {isEnabled('fishery', 'treatments') && (
                        <TabsContent value="treatments" className="m-0 p-4 sm:p-6">
                            <TreatmentsTab pondId={id} pondName={pond.name} isMaster={isMaster} />
                        </TabsContent>
                    )}

                    <TabsContent value="harvests" className="m-0 p-4 sm:p-6">
                        <HarvestsTab pondId={id} />
                    </TabsContent>

                    {movementsCap.supported && (
                        <TabsContent value="movements" className="m-0 p-4 sm:p-6">
                            <MovementsTab pondId={id} />
                        </TabsContent>
                    )}
                </Tabs>
            </div>

            {showEdit && (
                <CreatePondDialog
                    open={showEdit} pond={pond}
                    onClose={() => setShowEdit(false)}
                    onSaved={() => { setShowEdit(false); setFlash({ type: 'success', text: 'Pond updated.' }); refreshAll(); }}
                />
            )}

            {showAddStock && (
                <AddPondStockDialog
                    open={showAddStock} pond={pond}
                    onClose={() => setShowAddStock(false)}
                    onSaved={() => { setShowAddStock(false); setFlash({ type: 'success', text: 'Stock updated.' }); refreshAll(); }}
                />
            )}

            {showFeed && (
                <FeedForm
                    open={showFeed} onClose={() => setShowFeed(false)}
                    pondId={id} pondName={pond.name}
                    onSaved={() => { setShowFeed(false); setFlash({ type: 'success', text: 'Feeding recorded.' }); refreshAll(); }}
                />
            )}

            {showMortality && (
                <MortalityForm
                    open={showMortality} onClose={() => setShowMortality(false)}
                    pondId={id} pondName={pond.name} stockRows={stockRows || []}
                    onSaved={() => { setShowMortality(false); setFlash({ type: 'success', text: 'Mortality recorded.' }); refreshAll(); }}
                />
            )}

            {showSample && (
                <SampleForm
                    open={showSample} onClose={() => setShowSample(false)}
                    pondId={id} pondName={pond.name} stockRows={stockRows || []}
                    onSaved={() => { setShowSample(false); setFlash({ type: 'success', text: 'Sample recorded.' }); refreshAll(); }}
                />
            )}

            {showHarvest && (
                <HarvestDialog
                    open={showHarvest} onClose={() => setShowHarvest(false)}
                    pondId={id} pondName={pond.name} stockRows={stockRows || []}
                    onSaved={() => { setShowHarvest(false); setFlash({ type: 'success', text: 'Harvest recorded.' }); refreshAll(); }}
                />
            )}

            {transferTarget && (
                <TransferDialog
                    open={!!transferTarget} stockRow={transferTarget}
                    pondId={id}
                    onClose={() => setTransferTarget(null)}
                    onSaved={() => { setTransferTarget(null); setFlash({ type: 'success', text: 'Stock transferred.' }); refreshAll(); }}
                />
            )}

            {adjustTarget && (
                <AdjustStockDialog
                    open={!!adjustTarget} stockRow={adjustTarget}
                    pondId={id}
                    onClose={() => setAdjustTarget(null)}
                    onSaved={() => { setAdjustTarget(null); setFlash({ type: 'success', text: 'Stock adjusted.' }); refreshAll(); }}
                />
            )}

            <ConfirmDialog
                open={showDelete}
                onClose={() => !deletingBusy && setShowDelete(false)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete pond"
                description={
                    Number(pond.stock?.totalQuantity || 0) > 0
                        ? `"${pond.name}" still has ${Number(pond.stock.totalQuantity).toLocaleString()} fish. The server will reject deletion. Harvest or transfer first.`
                        : `Delete "${pond.name}"? Historical records remain for audit.`
                }
                buttonLabel="Delete"
            />
        </div>
    );
}