import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCycleDetails, useCycleActivities } from '@/hooks/useCrops';
import { useFetch } from '@/hooks/useFetch';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { ArrowLeft, ClipboardList, CheckCircle2, Sprout, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LogActivityDialog from './LogActivityDialog';
import LogHarvestDialog from './LogHarvestDialog';
import ConfirmDialog from '@/components/ui/Confirm-Dialog';
import api from '@/services/api';

const CYCLE_STATUS_COLORS = {
    PLANNED: 'bg-gray-100 text-gray-700',
    PLANTED: 'bg-blue-100 text-blue-700',
    GROWING: 'bg-emerald-100 text-emerald-700',
    HARVESTED: 'bg-purple-100 text-purple-700',
    FAILED: 'bg-red-100 text-red-700',
};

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

    const [showLogHarvest, setShowLogHarvest] = useState(false);
    const [editingHarvest, setEditingHarvest] = useState(null);
    const [deletingHarvestId, setDeletingHarvestId] = useState(null);

    const [error, setError] = useState('');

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
                            <Sprout className="h-6 w-6 text-primary-600" /> {cycle.cropName}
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

            <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
                <div className="px-4 md:px-6 py-4 border-b bg-muted/50 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <h3 className="font-bold flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-muted-foreground" /> Activity Log
                    </h3>
                    {canLogActivity && (
                        <Button size="sm" onClick={() => setShowLogActivity(true)} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto">
                            + Log Activity
                        </Button>
                    )}
                </div>

                <div className="hidden md:block">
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
                            ) : activities.map(a => (
                                <TableRow key={a.id}>
                                    <TableCell className="text-sm">{formatDate(a.activityDate)}</TableCell>
                                    <TableCell><Badge variant="outline">{a.activityType.replace(/_/g, ' ')}</Badge></TableCell>
                                    <TableCell className="text-sm text-muted-foreground">{a.notes || '—'}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => setEditingActivity(a)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingActivityId(a.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <div className="md:hidden space-y-4 p-4">
                    {loadingActivities ? (
                        <p className="text-center py-4 text-muted-foreground">Loading...</p>
                    ) : !activities || activities.length === 0 ? (
                        <p className="text-center py-4 text-muted-foreground">No activities logged yet.</p>
                    ) : activities.map(a => (
                        <Card key={a.id}>
                            <CardContent className="p-4 flex justify-between items-start">
                                <div>
                                    <Badge variant="outline" className="mb-2">{a.activityType.replace(/_/g, ' ')}</Badge>
                                    <p className="text-sm">{formatDate(a.activityDate)}</p>
                                    <p className="text-sm text-muted-foreground mt-1">{a.notes || 'No notes'}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => setEditingActivity(a)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setDeletingActivityId(a.id)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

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

                <div className="hidden md:block">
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
                            ) : harvests.map(h => (
                                <TableRow key={h.id}>
                                    <TableCell className="text-sm">{formatDate(h.harvestDate)}</TableCell>
                                    <TableCell className="text-sm">{h.quantity} {h.unit}</TableCell>
                                    <TableCell className="text-sm">{h.qualityGrade || '—'}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => setEditingHarvest(h)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingHarvestId(h.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </div>

                <div className="md:hidden space-y-4 p-4">
                    {loadingHarvests ? (
                        <p className="text-center py-4 text-muted-foreground">Loading...</p>
                    ) : !harvests || harvests.length === 0 ? (
                        <p className="text-center py-4 text-muted-foreground">No harvests recorded yet.</p>
                    ) : harvests.map(h => (
                        <Card key={h.id}>
                            <CardContent className="p-4 flex justify-between items-start">
                                <div>
                                    <p className="font-semibold text-sm">{formatDate(h.harvestDate)}</p>
                                    <p className="text-sm mt-1">{h.quantity} {h.unit}</p>
                                    <p className="text-sm text-muted-foreground mt-1">{h.qualityGrade || 'No grade'}</p>
                                </div>
                                <div className="flex flex-col gap-1">
                                    <Button variant="ghost" size="icon" onClick={() => setEditingHarvest(h)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setDeletingHarvestId(h.id)}>
                                        <Trash2 className="h-4 w-4" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>

            {showLogActivity && (
                <LogActivityDialog open={showLogActivity} onClose={() => setShowLogActivity(false)} cycleId={id}
                                   onSaved={() => { refetchActivities(); setShowLogActivity(false); }} />
            )}

            {editingActivity && (
                <LogActivityDialog open={!!editingActivity} activity={editingActivity} onClose={() => setEditingActivity(null)} cycleId={id}
                                   onSaved={() => { refetchActivities(); setEditingActivity(null); }} />
            )}

            {showLogHarvest && (
                <LogHarvestDialog open={showLogHarvest} onClose={() => setShowLogHarvest(false)} cycleId={id}
                                  onSaved={() => { refetchCycle(); refetchHarvests(); setShowLogHarvest(false); }} />
            )}

            {editingHarvest && (
                <LogHarvestDialog open={!!editingHarvest} harvest={editingHarvest} onClose={() => setEditingHarvest(null)} cycleId={id}
                                  onSaved={() => { refetchCycle(); refetchHarvests(); setEditingHarvest(null); }} />
            )}

            <ConfirmDialog
                open={!!deletingActivityId}
                onClose={() => setDeletingActivityId(null)}
                onConfirm={handleDeleteActivity}
                title="Delete Activity"
                description="Are you sure you want to delete this activity? This action cannot be undone."
                buttonLabel="Delete"
            />

            <ConfirmDialog
                open={!!deletingHarvestId}
                onClose={() => setDeletingHarvestId(null)}
                onConfirm={handleDeleteHarvest}
                title="Delete Harvest"
                description="Are you sure you want to delete this harvest record? This action cannot be undone."
                buttonLabel="Delete"
            />
        </div>
    );
}