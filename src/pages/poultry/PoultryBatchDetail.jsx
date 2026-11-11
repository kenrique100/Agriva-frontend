import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePoultryBatch } from '@/hooks/usePoultry';
import { formatDate, formatDateTime } from '@/utils/formatters';
import {
    ArrowLeft, Egg, AlertTriangle, Activity, TrendingUp, Scale,
    Shell, Percent, RefreshCw,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import FlashBanner from '@/components/shared/FlashBanner';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import PoultrySpeciesBadge from '@/components/poultry/PoultrySpeciesBadge';
import BatchStatusBadge from '@/components/poultry/BatchStatusBadge';
import ChangeBatchStatusDialog from './ChangeBatchStatusDialog';

import PoultryMortalityTab from './PoultryMortalityTab';
import PoultryWeightsTab from './PoultryWeightsTab';
import PoultryEggsTab from './PoultryEggsTab';
import PoultryFcrTab from './PoultryFcrTab';

const fmtNum = (v) => (v == null ? '—' : Number(v).toLocaleString());
const fmtWeight = (v) =>
    v == null ? '—' : `${Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 })} g`;

const EGG_SPECIES = new Set(['LAYER', 'DUCK']);

export default function PoultryBatchDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: batch, loading, error, refetch } = usePoultryBatch(id);

    const [showChangeStatus, setShowChangeStatus] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    /** Called by tabs after a write that mutates the batch row (count / avg). */
    const handleBatchChanged = () => {
        refetch();
    };

    if (!isEnabled('poultry')) {
        return (
            <FeatureNotAvailable
                title="Poultry"
                message="The Poultry module is disabled on this server."
            />
        );
    }

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading batch…</div>;
    }

    if (error || !batch) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Batch not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'This batch may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/poultry/houses" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Houses
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    const eggsSupported = EGG_SPECIES.has(batch.species);
    const showEggsTab = isEnabled('poultry', 'eggRecords') && eggsSupported;

    const showMortalityTab = isEnabled('poultry', 'mortality');
    const showWeightsTab   = isEnabled('poultry', 'weightSamples');
    const showFcrTab       = isEnabled('poultry', 'fcr');

    // Pick the first enabled tab
    const defaultTab = showMortalityTab
        ? 'mortality'
        : showWeightsTab
            ? 'weights'
            : showEggsTab
                ? 'eggs'
                : showFcrTab
                    ? 'fcr'
                    : 'mortality';

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex items-center justify-between">
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => navigate(`/poultry/houses/${batch.houseId}`)}
                    className="-ml-2"
                >
                    <ArrowLeft className="h-4 w-4 mr-1" /> Back to House
                </Button>
                {isMaster && (
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowChangeStatus(true)}
                    >
                        <RefreshCw className="h-4 w-4 mr-1" /> Change Status
                    </Button>
                )}
            </div>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            {/* Header */}
            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                    <Egg className="h-6 w-6 text-orange-600" />
                    <h1 className="text-2xl font-bold tracking-tight">
                        {batch.batchCode || `Batch ${batch.id.slice(0, 8)}`}
                    </h1>
                    <PoultrySpeciesBadge species={batch.species} />
                    <BatchStatusBadge status={batch.status} />
                </div>
                <p className="text-sm text-muted-foreground">
                    In{' '}
                    <Link
                        to={`/poultry/houses/${batch.houseId}`}
                        className="text-primary-700 hover:underline font-medium"
                    >
                        {batch.houseName}
                    </Link>
                    {' '}· Arrived {formatDate(batch.arrivalDate)}
                    {batch.stage && <> · Stage <strong>{batch.stage}</strong></>}
                </p>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Current Count
                        </p>
                        <p className="text-xl font-extrabold tracking-tight mt-0.5">
                            {fmtNum(batch.currentCount)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            of {fmtNum(batch.initialCount)} initial
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Avg Weight
                        </p>
                        <p className="text-sm font-semibold mt-0.5">
                            {fmtWeight(batch.averageWeightG)}
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Species
                        </p>
                        <p className="text-sm font-semibold mt-0.5">{batch.species}</p>
                    </div>
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Last Updated
                        </p>
                        <p className="text-sm font-medium mt-0.5">
                            {batch.updatedAt ? formatDateTime(batch.updatedAt) : '—'}
                        </p>
                    </div>
                </div>

                {!eggsSupported && (
                    <div className="mt-4 pt-4 border-t text-xs text-muted-foreground flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0 text-amber-500" />
                        <span>
                            Egg production is only valid for <strong>LAYER</strong> and <strong>DUCK</strong> batches.
                            This batch will not have an Eggs tab.
                        </span>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <Tabs defaultValue={defaultTab}>
                    <div className="px-6 pt-4 border-b bg-muted/30">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6">
                            {showMortalityTab && (
                                <TabsTrigger
                                    value="mortality"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Activity className="h-4 w-4 mr-2" /> Mortality
                                </TabsTrigger>
                            )}
                            {showWeightsTab && (
                                <TabsTrigger
                                    value="weights"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Scale className="h-4 w-4 mr-2" /> Weights
                                </TabsTrigger>
                            )}
                            {showEggsTab && (
                                <TabsTrigger
                                    value="eggs"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Shell className="h-4 w-4 mr-2" /> Eggs
                                </TabsTrigger>
                            )}
                            {showFcrTab && (
                                <TabsTrigger
                                    value="fcr"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Percent className="h-4 w-4 mr-2" /> FCR
                                </TabsTrigger>
                            )}
                        </TabsList>
                    </div>

                    {showMortalityTab && (
                        <TabsContent value="mortality" className="m-0 p-6">
                            <PoultryMortalityTab
                                batch={batch}
                                isMaster={isMaster}
                                onBatchChanged={handleBatchChanged}
                            />
                        </TabsContent>
                    )}

                    {showWeightsTab && (
                        <TabsContent value="weights" className="m-0 p-6">
                            <PoultryWeightsTab
                                batch={batch}
                                isMaster={isMaster}
                                onBatchChanged={handleBatchChanged}
                            />
                        </TabsContent>
                    )}

                    {showEggsTab && (
                        <TabsContent value="eggs" className="m-0 p-6">
                            <PoultryEggsTab
                                batch={batch}
                                isMaster={isMaster}
                            />
                        </TabsContent>
                    )}

                    {showFcrTab && (
                        <TabsContent value="fcr" className="m-0 p-6">
                            <PoultryFcrTab batch={batch} />
                        </TabsContent>
                    )}
                </Tabs>
            </div>

            {showChangeStatus && (
                <ChangeBatchStatusDialog
                    open={showChangeStatus}
                    batch={batch}
                    onClose={() => setShowChangeStatus(false)}
                    onSaved={() => {
                        setShowChangeStatus(false);
                        setFlash({ type: 'success', text: 'Batch status updated.' });
                        refetch();
                    }}
                />
            )}
        </div>
    );
}