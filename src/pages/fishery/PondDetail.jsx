import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import { usePond, usePondStock } from '@/hooks/usePonds';
import { useFeedings } from '@/hooks/useFeedings';
import api from '@/services/api';
import {
    ArrowLeft, Waves, MapPin, Ruler, Layers3, Fish,
    Activity, Stethoscope, TrendingUp, Utensils, Plus, Edit, Trash2,
    AlertTriangle, ExternalLink,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

import FlashBanner from '@/components/shared/FlashBanner';
import FeatureNotAvailable from '@/components/shared/FeatureNotAvailable';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import PondStockSummaryCard from '@/components/fishery/PondStockSummaryCard';
import PondStockTable from '@/components/fishery/PondStockTable';
import FeedingsTable from '@/components/feeding/FeedingsTable';

import CreatePondDialog from './CreatePondDialog';
import AddPondStockDialog from './AddPondStockDialog';
import MortalityTab from './MortalityTab';
import GrowthSamplesTab from './GrowthSamplesTab';
import TreatmentsTab from './TreatmentsTab';

const fmtNum = (v) =>
    v == null ? '—' : Number(v).toLocaleString(undefined, { maximumFractionDigits: 2 });

export default function PondDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: pond, loading, error, refetch: refetchPond } = usePond(id);
    const {
        data: stockRows, loading: stockLoading, error: stockError,
        refetch: refetchStock,
    } = usePondStock(id);

    const {
        data: feedingsRes, loading: feedingsLoading, error: feedingsError,
    } = useFeedings(0, 10, 'FISHERY', id);
    const recentFeedings = feedingsRes?.content || [];

    const [showEdit, setShowEdit] = useState(false);
    const [showAddStock, setShowAddStock] = useState(false);
    const [showDelete, setShowDelete] = useState(false);
    const [deletingBusy, setDeletingBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleDelete = async () => {
        setDeletingBusy(true);
        try {
            await api.delete(`/fishery/ponds/${id}`);
            navigate('/fishery/ponds', { replace: true });
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to delete pond.' });
            setShowDelete(false);
        } finally {
            setDeletingBusy(false);
        }
    };

    /** Called by mortality / growth tabs after a write to refresh the top summary. */
    const handlePondChanged = () => {
        refetchPond();
        refetchStock();
    };

    if (!isEnabled('fishery')) {
        return (
            <FeatureNotAvailable
                title="Fishery"
                message="The Fishery module is disabled on this server."
                backTo="/dashboard"
            />
        );
    }

    if (loading) {
        return <div className="p-8 text-center text-muted-foreground">Loading pond…</div>;
    }

    if (error || !pond) {
        return (
            <div className="max-w-xl mx-auto mt-8 rounded-xl border border-red-200 bg-red-50 p-6">
                <div className="flex items-start gap-3">
                    <AlertTriangle className="h-6 w-6 mt-0.5 text-red-600 shrink-0" />
                    <div>
                        <h2 className="font-bold text-red-900">Pond not found</h2>
                        <p className="text-sm text-red-800 mt-1">
                            {error || 'This pond may have been deleted or belongs to another farm.'}
                        </p>
                        <Link to="/fishery/ponds" className="inline-block mt-4">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Ponds
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/fishery/ponds')}
                className="-ml-2"
            >
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Ponds
            </Button>

            <FlashBanner flash={flash} onClose={() => setFlash(null)} />

            <div className="bg-white rounded-2xl border shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-start gap-4">
                    <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                            <Waves className="h-6 w-6 text-blue-600" />
                            <h1 className="text-2xl font-bold tracking-tight">{pond.name}</h1>
                        </div>
                        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground mt-2">
                            <span className="inline-flex items-center gap-1">
                                <MapPin className="h-4 w-4" />
                                {pond.location || 'No location set'}
                            </span>

                            <span className="inline-flex items-center gap-1">
                                <Waves className="h-4 w-4" />
                                {pond.pondTypeInfo?.displayName
                                    || pond.pondType
                                    || <span className="italic">Pond type not set</span>}
                            </span>

                            {pond.surfaceAreaM2 != null && (
                                <span className="inline-flex items-center gap-1">
                                    <Layers3 className="h-4 w-4" />
                                    {fmtNum(pond.surfaceAreaM2)} m²
                                </span>
                            )}
                            {pond.depthM != null && (
                                <span className="inline-flex items-center gap-1">
                                    <Ruler className="h-4 w-4" />
                                    {fmtNum(pond.depthM)} m deep
                                </span>
                            )}
                        </div>
                    </div>
                    {isMaster && (
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" onClick={() => setShowEdit(true)}>
                                <Edit className="h-4 w-4 mr-1" /> Edit
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                className="text-red-600 border-red-200 hover:bg-red-50"
                                onClick={() => setShowDelete(true)}
                            >
                                <Trash2 className="h-4 w-4 mr-1" /> Delete
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <PondStockSummaryCard stock={pond.stock} />

            <div className="bg-white rounded-2xl border shadow-sm overflow-hidden">
                <Tabs defaultValue="stock">
                    <div className="px-6 pt-4 border-b bg-muted/30">
                        <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6">
                            <TabsTrigger
                                value="stock"
                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                            >
                                <Fish className="h-4 w-4 mr-2" /> Stock
                            </TabsTrigger>
                            <TabsTrigger
                                value="feedings"
                                className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                            >
                                <Utensils className="h-4 w-4 mr-2" /> Feedings
                            </TabsTrigger>
                            {isEnabled('fishery', 'mortality') && (
                                <TabsTrigger
                                    value="mortality"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Activity className="h-4 w-4 mr-2" /> Mortality
                                </TabsTrigger>
                            )}
                            {isEnabled('fishery', 'growthSamples') && (
                                <TabsTrigger
                                    value="growth"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <TrendingUp className="h-4 w-4 mr-2" /> Growth
                                </TabsTrigger>
                            )}
                            {isEnabled('fishery', 'treatments') && (
                                <TabsTrigger
                                    value="treatments"
                                    className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 pt-2 text-sm font-medium"
                                >
                                    <Stethoscope className="h-4 w-4 mr-2" /> Treatments
                                </TabsTrigger>
                            )}
                        </TabsList>
                    </div>

                    <TabsContent value="stock" className="m-0 p-6">
                        {isMaster && (
                            <div className="flex justify-end mb-4">
                                <Button
                                    size="sm"
                                    onClick={() => setShowAddStock(true)}
                                    className="bg-primary-600 hover:bg-primary-700"
                                >
                                    <Plus className="h-4 w-4 mr-1" /> Add Stock
                                </Button>
                            </div>
                        )}
                        <PondStockTable
                            rows={stockRows}
                            loading={stockLoading}
                            error={stockError}
                        />
                    </TabsContent>

                    <TabsContent value="feedings" className="m-0 p-6">
                        <div className="flex justify-end mb-4">
                            <Link to={`/feeding/feedings?consumerType=FISHERY&consumerId=${id}`}>
                                <Button variant="outline" size="sm">
                                    View all feedings <ExternalLink className="h-3 w-3 ml-1" />
                                </Button>
                            </Link>
                        </div>
                        <FeedingsTable
                            feedings={recentFeedings}
                            loading={feedingsLoading}
                            error={feedingsError}
                            showConsumer={false}
                            emptyDescription="No feedings recorded for this pond yet."
                        />
                        {recentFeedings.length >= 10 && (
                            <p className="text-xs text-muted-foreground text-center mt-3">
                                Showing the 10 most recent. Click "View all feedings" for the full history.
                            </p>
                        )}
                    </TabsContent>

                    {isEnabled('fishery', 'mortality') && (
                        <TabsContent value="mortality" className="m-0 p-6">
                            <MortalityTab
                                pondId={id}
                                pondName={pond.name}
                                stockRows={stockRows}
                                isMaster={isMaster}
                                onPondChanged={handlePondChanged}
                            />
                        </TabsContent>
                    )}

                    {isEnabled('fishery', 'growthSamples') && (
                        <TabsContent value="growth" className="m-0 p-6">
                            <GrowthSamplesTab
                                pondId={id}
                                pondName={pond.name}
                                stockRows={stockRows}
                                isMaster={isMaster}
                                onPondChanged={handlePondChanged}
                            />
                        </TabsContent>
                    )}

                    {isEnabled('fishery', 'treatments') && (
                        <TabsContent value="treatments" className="m-0 p-6">
                            <TreatmentsTab
                                pondId={id}
                                pondName={pond.name}
                                isMaster={isMaster}
                            />
                        </TabsContent>
                    )}
                </Tabs>
            </div>

            {showEdit && (
                <CreatePondDialog
                    open={showEdit}
                    pond={pond}
                    onClose={() => setShowEdit(false)}
                    onSaved={() => {
                        setShowEdit(false);
                        setFlash({ type: 'success', text: 'Pond updated.' });
                        refetchPond();
                    }}
                />
            )}

            {showAddStock && (
                <AddPondStockDialog
                    open={showAddStock}
                    pond={pond}
                    onClose={() => setShowAddStock(false)}
                    onSaved={() => {
                        setShowAddStock(false);
                        setFlash({ type: 'success', text: 'Stock added.' });
                        refetchPond();
                        refetchStock();
                    }}
                />
            )}

            <ConfirmDialog
                open={showDelete}
                onClose={() => !deletingBusy && setShowDelete(false)}
                onConfirm={handleDelete}
                submitting={deletingBusy}
                title="Delete Pond"
                description={`Delete "${pond.name}"? This soft-deletes the pond and hides it from all lists. Historical records remain for audit but the pond can no longer be fed to.`}
                buttonLabel="Delete Pond"
            />
        </div>
    );
}