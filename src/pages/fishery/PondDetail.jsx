import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
    ArrowLeft, Fish, Activity, Stethoscope, TrendingUp, Utensils,
    Package, ArrowRightLeft, Droplet, FlaskConical, Wrench, Plus, BarChart3,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePond, usePondStock } from '@/hooks/usePonds';
import { useWithdrawal } from '@/hooks/useWithdrawal';
import { useBatches } from '@/hooks/useBatches';
import { useCapability } from '@/hooks/useCapability';
import { useFisheryEquipment } from '@/hooks/useFisheryEquipment';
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
import EquipmentTable from '@/components/fishery/EquipmentTable';
import EquipmentDialog from '@/components/fishery/EquipmentDialog';
import EquipmentDetails from '@/components/fishery/EquipmentDetails';
import PondEconomicsTab from '@/components/fishery/PondEconomicsTab';
import FisheryExportButton from '@/components/fishery/FisheryExportButton';

import CreatePondDialog from './CreatePondDialog';
import AddPondStockDialog from './AddPondStockDialog';
import MortalityTab from './MortalityTab';
import GrowthSamplesTab from './GrowthSamplesTab';
import TreatmentsTab from './TreatmentsTab';
import FeedingsTab from './FeedingsTab';
import WaterReadingsTab from './WaterReadingsTab';
import WaterTreatmentsTab from './WaterTreatmentsTab';

const TAB_KEYS = [
    'growth', 'stock', 'feedings', 'mortality', 'treatments',
    'water-readings', 'water-treatments', 'equipment',
    'economics',
    'harvests', 'movements',
];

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
    const waterCap = useCapability(id ? `/fishery/ponds/${id}/water/readings?page=0&size=1` : null);
    const equipmentCap = useCapability(id ? `/fishery/equipment?page=0&size=1` : null);

    const waterEnabled = isEnabled('fishery', 'water') && waterCap.supported === true;
    const equipmentEnabled = equipmentCap.supported === true;

    const {
        data: allEquipRes,
        loading: equipLoading,
        error: equipError,
        refetch: refetchEquip,
    } = useFisheryEquipment(equipmentEnabled ? { page: 0, size: 100 } : { page: null });

    const pondEquipment = useMemo(() => {
        if (!allEquipRes?.content) return [];
        return allEquipRes.content.filter((e) => e.pondId === id);
    }, [allEquipRes, id]);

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

    const [equipDialogOpen, setEquipDialogOpen] = useState(false);
    const [equipEditing, setEquipEditing] = useState(null);
    const [equipViewing, setEquipViewing] = useState(null);
    const [equipDeleting, setEquipDeleting] = useState(null);
    const [equipDeleteBusy, setEquipDeleteBusy] = useState(false);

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
        if (key === 'add-stock') setShowAddStock(true);
        else if (key === 'feed') setShowFeed(true);
        else if (key === 'mortality') setShowMortality(true);
        else if (key === 'sample') setShowSample(true);
        else if (key === 'harvest') setShowHarvest(true);
        else if (key === 'treatment') setSearchParams({ tab: 'treatments' }, { replace: true });
        else if (key === 'water-reading') setSearchParams({ tab: 'water-readings' }, { replace: true });
        else if (key === 'water-treatment') setSearchParams({ tab: 'water-treatments' }, { replace: true });
        else if (key === 'equipment') setSearchParams({ tab: 'equipment' }, { replace: true });
        else if (key === 'transfer') setFlash({ type: 'info', text: 'Choose a row in the Stock tab to transfer.' });
        else if (key === 'adjust') setFlash({ type: 'info', text: 'Choose a row in the Stock tab to adjust.' });
    };

    const setTab = (value) => setSearchParams({ tab: value }, { replace: true });

    const handleEquipSaved = () => {
        const wasEditing = !!equipEditing;
        setEquipDialogOpen(false);
        setEquipEditing(null);
        refetchEquip?.();
        setFlash({ type: 'success', text: wasEditing ? 'Equipment updated.' : 'Equipment added.' });
    };

    const handleEquipDelete = async () => {
        if (!equipDeleting) return;
        setEquipDeleteBusy(true);
        try {
            await api.delete(`/fishery/equipment/${equipDeleting.id}`);
            setEquipDeleting(null);
            refetchEquip?.();
            setFlash({ type: 'success', text: 'Equipment deleted.' });
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete equipment.') });
        } finally {
            setEquipDeleteBusy(false);
        }
    };

    if (!isEnabled('fishery')) {
        return <FeatureNotAvailable title="Fishery" message="The Fishery module is disabled." backTo="/dashboard" />;
    }
    if (loading) return (
        <main className="mx-auto w-full max-w-[1440px] space-y-5 px-3 py-5 sm:px-6 lg:px-8" aria-busy="true">
            <div className="h-8 w-28 animate-pulse rounded-lg bg-slate-100" />
            <div className="h-56 animate-pulse rounded-2xl bg-slate-100" />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[1,2,3,4].map((n) => <div key={n} className="h-20 animate-pulse rounded-xl bg-slate-100" />)}</div>
            <div className="h-96 animate-pulse rounded-2xl bg-slate-100" />
        </main>
    );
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
        ...(waterEnabled ? [
            { key: 'water-readings',   label: 'Water readings',   Icon: Droplet },
            { key: 'water-treatments', label: 'Water treatments', Icon: FlaskConical },
        ] : []),
        ...(equipmentEnabled ? [{ key: 'equipment', label: 'Equipment', Icon: Wrench }] : []),
        { key: 'economics',   label: 'Economics',  Icon: BarChart3 },
        { key: 'harvests',    label: 'Harvests',   Icon: Package },
        ...(movementsCap.supported ? [{ key: 'movements', label: 'Movements', Icon: ArrowRightLeft }] : []),
    ];
    const activeTab = tabs.some(({ key }) => key === tab) ? tab : 'growth';

    return (
        <main className="mx-auto w-full max-w-[1440px] space-y-5 px-3 py-4 sm:px-6 sm:py-6 xl:px-8">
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
                showWater={waterEnabled}
                showEquipment={equipmentEnabled}
            />

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <Tabs value={activeTab} onValueChange={setTab} orientation="vertical" className="flex flex-col gap-0 lg:flex-row">
                    <div className="border-b border-slate-200 bg-slate-50/80 p-3 lg:w-60 lg:shrink-0 lg:border-b-0 lg:border-r lg:p-3 xl:w-64">
                        <div className="mb-3 hidden px-3 pt-2 lg:block">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-500">Pond workspace</p>
                            <p className="mt-1 text-sm font-semibold text-slate-800">Manage pond</p>
                        </div>
                        <label htmlFor="pond-section-select" className="mb-1.5 block text-xs font-semibold text-slate-600 lg:hidden">Go to section</label>
                        <select id="pond-section-select" value={activeTab} onChange={(event) => setTab(event.target.value)} className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 shadow-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15 lg:hidden">
                            {tabs.map(({ key, label }) => <option key={key} value={key}>{label}</option>)}
                        </select>
                        <TabsList variant="line" className="hidden h-auto w-full flex-col items-stretch gap-1 rounded-none bg-transparent p-0 lg:flex">
                            {tabs.map(({ key, label, Icon }) => (
                                <TabsTrigger key={key} value={key} className="h-10 w-full justify-start rounded-lg border-0 px-3 py-2 text-left text-sm text-slate-600 hover:bg-white hover:text-slate-900 data-active:bg-white data-active:text-emerald-900 data-active:shadow-sm">
                                    <Icon className="mr-2.5 h-4 w-4 shrink-0" /><span className="truncate">{label}</span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                    </div>

                    <TabsContent value="growth" className="m-0 min-w-0 flex-1 p-4 sm:p-6">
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

                    {waterEnabled && (
                        <TabsContent value="water-readings" className="m-0 p-4 sm:p-6">
                            <WaterReadingsTab
                                pondId={id}
                                pondName={pond.name}
                                isMaster={isMaster}
                            />
                        </TabsContent>
                    )}

                    {waterEnabled && (
                        <TabsContent value="water-treatments" className="m-0 p-4 sm:p-6">
                            <WaterTreatmentsTab
                                pondId={id}
                                pondName={pond.name}
                                isMaster={isMaster}
                            />
                        </TabsContent>
                    )}

                    {equipmentEnabled && (
                        <TabsContent value="equipment" className="m-0 p-4 sm:p-6 space-y-4">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0">
                                    <h3 className="text-base font-semibold flex items-center gap-2">
                                        <Wrench className="h-5 w-5 text-emerald-600 shrink-0" /> Equipment
                                    </h3>
                                    <p className="text-sm text-muted-foreground mt-0.5">
                                        Equipment associated with this pond.
                                    </p>
                                </div>
                                {isMaster && (
                                    <Button
                                        size="sm"
                                        onClick={() => { setEquipEditing(null); setEquipDialogOpen(true); }}
                                        className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto shrink-0"
                                    >
                                        <Plus className="h-4 w-4 mr-1" /> Add Equipment
                                    </Button>
                                )}
                            </div>

                            <EquipmentTable
                                equipment={pondEquipment}
                                loading={equipLoading}
                                error={equipError}
                                pondsMap={new Map([[id, pond.name]])}
                                isMaster={isMaster}
                                onView={(e) => setEquipViewing(e)}
                                onEdit={(e) => { setEquipEditing(e); setEquipDialogOpen(true); }}
                                onDelete={(e) => setEquipDeleting(e)}
                            />
                        </TabsContent>
                    )}

                    <TabsContent value="economics" className="m-0 p-4 sm:p-6">
                        <PondEconomicsTab pondId={id} pondName={pond.name} />
                    </TabsContent>

                    <TabsContent value="harvests" className="m-0 p-4 sm:p-6 space-y-4">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="min-w-0">
                                <h3 className="text-base font-semibold flex items-center gap-2">
                                    <Package className="h-5 w-5 text-emerald-600 shrink-0" /> Harvests
                                </h3>
                                <p className="text-sm text-muted-foreground mt-0.5">
                                    Harvest records for this pond.
                                </p>
                            </div>
                            <FisheryExportButton
                                endpoint="harvests"
                                label="Export CSV"
                                title="Export harvests"
                                description="Downloads harvests for the whole farm in the selected range. Backend export is farm-wide, not per-pond."
                                variant="outline"
                                size="sm"
                                className="w-full sm:w-auto shrink-0 bg-white"
                            />
                        </div>
                        <HarvestsTab pondId={id} />
                    </TabsContent>

                    {movementsCap.supported && (
                        <TabsContent value="movements" className="m-0 p-4 sm:p-6">
                            <MovementsTab pondId={id} />
                        </TabsContent>
                    )}
                </Tabs>
            </section>

            {showEdit && (
                <CreatePondDialog
                    open={showEdit}
                    pond={pond}
                    onClose={() => setShowEdit(false)}
                    onSaved={() => { setShowEdit(false); setFlash({ type: 'success', text: 'Pond updated.' }); refreshAll(); }}
                />
            )}

            {showAddStock && (
                <AddPondStockDialog
                    open={showAddStock}
                    pond={pond}
                    onClose={() => setShowAddStock(false)}
                    onSaved={() => { setShowAddStock(false); setFlash({ type: 'success', text: 'Stock updated.' }); refreshAll(); }}
                />
            )}

            {showFeed && (
                <FeedForm
                    open={showFeed}
                    onClose={() => setShowFeed(false)}
                    pondId={id}
                    pondName={pond.name}
                    onSaved={() => { setShowFeed(false); setFlash({ type: 'success', text: 'Feeding recorded.' }); refreshAll(); }}
                />
            )}

            {showMortality && (
                <MortalityForm
                    open={showMortality}
                    onClose={() => setShowMortality(false)}
                    pondId={id}
                    pondName={pond.name}
                    stockRows={stockRows || []}
                    onSaved={() => { setShowMortality(false); setFlash({ type: 'success', text: 'Mortality recorded.' }); refreshAll(); }}
                />
            )}

            {showSample && (
                <SampleForm
                    open={showSample}
                    onClose={() => setShowSample(false)}
                    pondId={id}
                    pondName={pond.name}
                    stockRows={stockRows || []}
                    onSaved={() => { setShowSample(false); setFlash({ type: 'success', text: 'Sample recorded.' }); refreshAll(); }}
                />
            )}

            {showHarvest && (
                <HarvestDialog
                    open={showHarvest}
                    onClose={() => setShowHarvest(false)}
                    pondId={id}
                    pondName={pond.name}
                    stockRows={stockRows || []}
                    onSaved={() => { setShowHarvest(false); setFlash({ type: 'success', text: 'Harvest recorded.' }); refreshAll(); }}
                />
            )}

            {transferTarget && (
                <TransferDialog
                    open={!!transferTarget}
                    stockRow={transferTarget}
                    pondId={id}
                    onClose={() => setTransferTarget(null)}
                    onSaved={() => { setTransferTarget(null); setFlash({ type: 'success', text: 'Stock transferred.' }); refreshAll(); }}
                />
            )}

            {adjustTarget && (
                <AdjustStockDialog
                    open={!!adjustTarget}
                    stockRow={adjustTarget}
                    pondId={id}
                    onClose={() => setAdjustTarget(null)}
                    onSaved={() => { setAdjustTarget(null); setFlash({ type: 'success', text: 'Stock adjusted.' }); refreshAll(); }}
                />
            )}

            {equipDialogOpen && (
                <EquipmentDialog
                    open={equipDialogOpen}
                    onClose={() => { setEquipDialogOpen(false); setEquipEditing(null); }}
                    onSaved={handleEquipSaved}
                    equipment={equipEditing}
                    ponds={[{ id, name: pond.name }]}
                />
            )}

            {equipViewing && (
                <EquipmentDetails
                    open={!!equipViewing}
                    onClose={() => setEquipViewing(null)}
                    equipment={equipViewing}
                    pondName={pond.name}
                />
            )}

            <ConfirmDialog
                open={!!equipDeleting}
                onClose={() => !equipDeleteBusy && setEquipDeleting(null)}
                onConfirm={handleEquipDelete}
                submitting={equipDeleteBusy}
                title="Delete equipment"
                description={`Delete "${equipDeleting?.name || ''}"? Historical records remain for audit.`}
                buttonLabel="Delete"
            />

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
        </main>
    );
}