import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCycleDetails, useCycleActivities } from '@/hooks/useCrops';
import { useFetch } from '@/hooks/useFetch';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { CYCLE_STATUS_COLORS } from '@/utils/cropUtils';
import { ArrowLeft, ClipboardList, CheckCircle2, Sprout, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LogActivityDialog from './LogActivityDialog';
import LogHarvestDialog from './LogHarvestDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import PaginationControls from '@/components/shared/PaginationControls';
import api from '@/services/api';

const PAGE_SIZE = 10;

export default function CropCycleDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: cycle, loading, refetch: refetchCycle } = useCycleDetails(id);
    const { data: activities, loading: loadingActivities, refetch: refetchActivities } = useCycleActivities(id);
    const { data: harvests, loading: loadingHarvests, refetch: refetchHarvests } = useFetch(`/crops/cycles/${id}/harvests`);

    const [showLogActivity, setShowLogActivity] = useState(false);
    const [editingActivity, setEditingActivity] = useState(null);
    const [deletingActivityId, setDeletingActivityId] = useState(null);
    const [activityPage, setActivityPage] = useState(0);

    const [showLogHarvest, setShowLogHarvest] = useState(false);
    const [editingHarvest, setEditingHarvest] = useState(null);
    const [deletingHarvestId, setDeletingHarvestId] = useState(null);
    const [harvestPage, setHarvestPage] = useState(0);

    const [error, setError] = useState('');

    const activitiesTotalPages = Math.max(1, Math.ceil((activities?.length || 0) / PAGE_SIZE));
    const paginatedActivities = useMemo(
        () => (activities || []).slice(activityPage * PAGE_SIZE, (activityPage + 1) * PAGE_SIZE),
        [activities, activityPage]
    );

    const harvestsTotalPages = Math.max(1, Math.ceil((harvests?.length || 0) / PAGE_SIZE));
    const paginatedHarvests = useMemo(
        () => (harvests || []).slice(harvestPage * PAGE_SIZE, (harvestPage + 1) * PAGE_SIZE),
        [harvests, harvestPage]
    );

    useEffect(() => {
        if (activityPage > 0 && activityPage >= activitiesTotalPages) setActivityPage(activitiesTotalPages - 1);
    }, [activitiesTotalPages, activityPage]);

    useEffect(() => {
        if (harvestPage > 0 && harvestPage >= harvestsTotalPages) setHarvestPage(harvestsTotalPages - 1);
    }, [harvestsTotalPages, harvestPage]);

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading cycle details…</div>;
    if (!cycle) return <div className="p-8 text-center text-red-500">Cycle not found</div>;

    const canHarvest = cycle.status !== 'HARVESTED' && cycle.status !== 'FAILED';
    const canLogActivity = cycle.status !== 'HARVESTED' && cycle.status !== 'FAILED';

    const markAsGrowing = async () => {
        try {
            await api.patch(`/crops/cycles/${id}/status`, { status: 'GROWING' });
            refetchCycle();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to update status'));
        }
    };

    const handleDeleteActivity = async () => {
        try {
            await api.delete(`/crops/cycles/${id}/activities/${deletingActivityId}`);
            setDeletingActivityId(null);
            refetchActivities();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to delete activity'));
            setDeletingActivityId(null);
        }
    };

    const handleDeleteHarvest = async () => {
        try {
            await api.delete(`/crops/cycles/${id}/harvests/${deletingHarvestId}`);
            setDeletingHarvestId(null);
            refetchHarvests();
            refetchCycle();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to delete harvest'));
            setDeletingHarvestId(null);
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto p-4 md:p-0">
            <Button variant="ghost" size="sm" onClick={() => navigate('/crops/cycles')} className="-ml-2">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Crop Management
            </Button>

            {error && <div className="text-red-600 bg-red-50 p-3 rounded">{error}</div>}

            <div className="bg-card rounded-2xl border shadow-sm p-4 md:p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold flex items-center gap-2">
                            <Sprout className="h-6 w-6 text-primary-800" /> {cycle.cropName}
                        </h1>
                        <p className="text-muted-foreground mt-1">
                            {cycle.fieldName} • Planted on {formatDate(cycle.plantingDate)}
                        </p>
                    </div>
                    <div className="flex items-center gap-3">
                        <Badge className={`px-3 py-1 text-sm ${CYCLE_STATUS_COLORS[cycle.status]}`}>
                            {cycle.status}
                        </Badge>
                        {isMaster && cycle.status === 'PLANTED' && (
                            <Button size="sm" variant="outline" onClick={markAsGrowing}>
                                Mark as Growing
                            </Button>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t">
                    <div>
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Expected Harvest</p>
                        <p className="text-sm font-medium mt-1">{formatDate(cycle.expectedHarvestDate)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Actual Harvest</p>
                        <p className="text-sm font-medium mt-1">{cycle.actualHarvestDate ? formatDate(cycle.actualHarvestDate) : '—'}</p>
                    </div>
                    <div className="col-span-2">
                        <p className="text-xs text-muted-foreground uppercase font-semibold">Notes</p>
                        <p className="text-sm font-medium mt-1">{cycle.notes || 'No notes provided.'}</p>
                    </div>
                </div>
            </div>

            {/* Activity Log */}
            <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
                <div className="px-4 md:px-6 py-4 border-b bg-muted/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="font-bold flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-muted-foreground" /> Activity Log
                    </h3>
                    {canLogActivity && (
                        <Button size="sm" onClick={() => setShowLogActivity(true)} className="bg-primary-800 hover:bg-primary-900 w-full sm:w-auto">
                            + Log Activity
                        </Button>
                    )}
                </div>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Activity Type</TableHead>
                            <TableHead>Notes</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loadingActivities ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8">Loading activities...</TableCell></TableRow>
                        ) : !activities || activities.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No activities logged yet.</TableCell></TableRow>
                        ) : paginatedActivities.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No activities on this page.</TableCell></TableRow>
                        ) : paginatedActivities.map(a => (
                            <TableRow key={a.id}>
                                <TableCell className="text-sm">{formatDate(a.activityDate)}</TableCell>
                                <TableCell><Badge variant="outline">{a.activityType.replace(/_/g, ' ')}</Badge></TableCell>
                                <TableCell className="text-sm text-muted-foreground">{a.notes || '—'}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => setEditingActivity(a)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingActivityId(a.id)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <div className="px-4 md:px-6">
                    <PaginationControls
                        pageNumber={activityPage + 1}
                        totalPages={activitiesTotalPages}
                        hasNext={activityPage + 1 < activitiesTotalPages}
                        hasPrev={activityPage > 0}
                        onNext={() => setActivityPage(p => p + 1)}
                        onPrev={() => setActivityPage(p => p - 1)}
                        onPageNumberChange={(n) => setActivityPage(n - 1)}
                        loading={loadingActivities}
                        itemCount={activities?.length || 0}
                        itemLabel="activity"
                    />
                </div>
            </div>

            {/* Harvests */}
            <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
                <div className="px-4 md:px-6 py-4 border-b bg-muted/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="font-bold flex items-center gap-2">
                        <CheckCircle2 className="h-5 w-5 text-muted-foreground" /> Harvests
                    </h3>
                    {canHarvest && isMaster && (
                        <Button size="sm" onClick={() => setShowLogHarvest(true)} className="bg-purple-600 hover:bg-purple-700 w-full sm:w-auto">
                            + Log Harvest
                        </Button>
                    )}
                </div>

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Quantity</TableHead>
                            <TableHead>Quality</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loadingHarvests ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-8">Loading harvests...</TableCell></TableRow>
                        ) : !harvests || harvests.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No harvests recorded yet.</TableCell></TableRow>
                        ) : paginatedHarvests.length === 0 ? (
                            <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No harvests on this page.</TableCell></TableRow>
                        ) : paginatedHarvests.map(h => (
                            <TableRow key={h.id}>
                                <TableCell className="text-sm">{formatDate(h.harvestDate)}</TableCell>
                                <TableCell className="text-sm">{h.quantity} {h.unit}</TableCell>
                                <TableCell className="text-sm">{h.qualityGrade || '—'}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon" onClick={() => setEditingHarvest(h)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingHarvestId(h.id)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>

                <div className="px-4 md:px-6">
                    <PaginationControls
                        pageNumber={harvestPage + 1}
                        totalPages={harvestsTotalPages}
                        hasNext={harvestPage + 1 < harvestsTotalPages}
                        hasPrev={harvestPage > 0}
                        onNext={() => setHarvestPage(p => p + 1)}
                        onPrev={() => setHarvestPage(p => p - 1)}
                        onPageNumberChange={(n) => setHarvestPage(n - 1)}
                        loading={loadingHarvests}
                        itemCount={harvests?.length || 0}
                        itemLabel="harvest"
                    />
                </div>
            </div>

            {showLogActivity && <LogActivityDialog open={showLogActivity} onClose={() => setShowLogActivity(false)} cycleId={id} onSaved={() => { refetchActivities(); setShowLogActivity(false); }} />}
            {editingActivity && <LogActivityDialog open={!!editingActivity} activity={editingActivity} onClose={() => setEditingActivity(null)} cycleId={id} onSaved={() => { refetchActivities(); setEditingActivity(null); }} />}

            {showLogHarvest && <LogHarvestDialog open={showLogHarvest} onClose={() => setShowLogHarvest(false)} cycleId={id} onSaved={() => { refetchCycle(); refetchHarvests(); setShowLogHarvest(false); }} />}
            {editingHarvest && <LogHarvestDialog open={!!editingHarvest} harvest={editingHarvest} onClose={() => setEditingHarvest(null)} cycleId={id} onSaved={() => { refetchCycle(); refetchHarvests(); setEditingHarvest(null); }} />}

            <ConfirmDialog open={!!deletingActivityId} onClose={() => setDeletingActivityId(null)} onConfirm={handleDeleteActivity} title="Delete Activity" description="Are you sure you want to delete this activity? This action cannot be undone." buttonLabel="Delete" />
            <ConfirmDialog open={!!deletingHarvestId} onClose={() => setDeletingHarvestId(null)} onConfirm={handleDeleteHarvest} title="Delete Harvest" description="Are you sure you want to delete this harvest record? This action cannot be undone." buttonLabel="Delete" />
        </div>
    );
}