import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCycleDetails, useCycleActivities } from '@/hooks/useCrops';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { ArrowLeft, ClipboardList, CheckCircle2, Sprout } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import LogActivityDialog from './LogActivityDialog';
import LogHarvestDialog from './LogHarvestDialog';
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

    const [showLogActivity, setShowLogActivity] = useState(false);
    const [showLogHarvest, setShowLogHarvest] = useState(false);
    const [error, setError] = useState('');

    if (loading) return <div className="p-8 text-center text-muted-foreground">Loading cycle details…</div>;
    if (!cycle) return <div className="p-8 text-center text-red-500">Cycle not found</div>;

    const canHarvest = cycle.status !== 'HARVESTED' && cycle.status !== 'FAILED';
    const canLogActivity = cycle.status !== 'HARVESTED' && cycle.status !== 'FAILED';

    const markAsGrowing = async () => {
        try {
            // Backend now expects { "status": "GROWING" } as the request body.
            await api.patch(`/crops/cycles/${id}/status`, { status: 'GROWING' });
            refetchCycle();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to update status'));
        }
    };

    return (
        <div className="space-y-6 max-w-5xl mx-auto">
            <Button variant="ghost" size="sm" onClick={() => navigate('/crops/cycles')} className="-ml-2">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back to Crop Management
            </Button>

            {error && <div className="text-red-600 bg-red-50 p-3 rounded">{error}</div>}

            {/* Header Card */}
            <div className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm p-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                            <Sprout className="h-6 w-6 text-primary-600" /> {cycle.cropName}
                        </h1>
                        <p className="text-gray-500 dark:text-gray-400 mt-1">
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

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6 pt-6 border-t border-gray-100 dark:border-gray-800">
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Expected Harvest</p>
                        <p className="text-sm font-medium mt-1">{formatDate(cycle.expectedHarvestDate)}</p>
                    </div>
                    <div>
                        <p className="text-xs text-gray-500 uppercase font-semibold">Actual Harvest</p>
                        <p className="text-sm font-medium mt-1">{cycle.actualHarvestDate ? formatDate(cycle.actualHarvestDate) : '—'}</p>
                    </div>
                    <div className="col-span-2">
                        <p className="text-xs text-gray-500 uppercase font-semibold">Notes</p>
                        <p className="text-sm font-medium mt-1">{cycle.notes || 'No notes provided.'}</p>
                    </div>
                </div>
            </div>

            {/* Activities Section */}
            <div className="bg-white dark:bg-gray-950 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm overflow-hidden">
                <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-gray-50/50 dark:bg-gray-900/20">
                    <h3 className="font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
                        <ClipboardList className="h-5 w-5 text-gray-400" /> Activity Log
                    </h3>
                    <div className="flex gap-2">
                        {canHarvest && isMaster && (
                            <Button size="sm" onClick={() => setShowLogHarvest(true)} className="bg-purple-600 hover:bg-purple-700">
                                <CheckCircle2 className="h-4 w-4 mr-1" /> Log Harvest
                            </Button>
                        )}
                        {canLogActivity && (
                            <Button size="sm" onClick={() => setShowLogActivity(true)} className="bg-primary-600 hover:bg-primary-700">
                                + Log Activity
                            </Button>
                        )}
                    </div>
                </div>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Activity Type</TableHead>
                            <TableHead>Notes</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loadingActivities ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-8">Loading activities...</TableCell></TableRow>
                        ) : !activities || activities.length === 0 ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-12 text-muted-foreground">No activities logged yet.</TableCell></TableRow>
                        ) : activities.map(a => (
                            <TableRow key={a.id}>
                                <TableCell className="text-sm">{formatDate(a.activityDate)}</TableCell>
                                <TableCell>
                                    <Badge variant="outline">{a.activityType.replace(/_/g, ' ')}</Badge>
                                </TableCell>
                                <TableCell className="text-sm text-gray-600 dark:text-gray-300">{a.notes || '—'}</TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {showLogActivity && (
                <LogActivityDialog open={showLogActivity} onClose={() => setShowLogActivity(false)} cycleId={id}
                                   onSaved={() => { refetchActivities(); setShowLogActivity(false); }} />
            )}
            {showLogHarvest && (
                <LogHarvestDialog open={showLogHarvest} onClose={() => setShowLogHarvest(false)} cycleId={id}
                                  onSaved={() => { refetchCycle(); setShowLogHarvest(false); }} />
            )}
        </div>
    );
}