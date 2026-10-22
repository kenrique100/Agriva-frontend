import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useCropCycles, useCycleStagingStats } from '@/hooks/useCrops';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Calendar, ChevronRight, Upload } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CreateCycleDialog from './CreateCycleDialog';
import api from '@/services/api';

const CYCLE_STATUS_COLORS = {
    PLANNED: 'bg-gray-100 text-gray-700',
    PLANTED: 'bg-blue-100 text-blue-700',
    GROWING: 'bg-emerald-100 text-emerald-700',
    HARVESTED: 'bg-purple-100 text-purple-700',
    FAILED: 'bg-red-100 text-red-700',
};

export default function CropCycles() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: cycles, loading, refetch } = useCropCycles();
    const { data: stagingStats, refetch: refetchStats } = useCycleStagingStats();

    const [showCreate, setShowCreate] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [flash, setFlash] = useState(null);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => {
        if (stagingStats?.PENDING > 0 || stagingStats?.RETRYING > 0) {
            const interval = setInterval(() => {
                refetch();
                refetchStats();
            }, 8000);
            return () => clearInterval(interval);
        }
    }, [stagingStats, refetch, refetchStats]);

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const body = new FormData();
        body.append('file', file);

        try {
            const res = await api.post('/crops/cycles/bulk', body);
            const { totalRows, created, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Queued: ${created}, Failed: ${failed}. Processing in background...` });
            setTimeout(() => { refetch(); refetchStats(); }, 5000);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Active Cycles</h2>
                    <p className="text-sm text-gray-500 mt-1">Track your farm's ongoing crop seasons.</p>
                </div>
                {isMaster && (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="flex-1 sm:flex-none">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                            <Plus className="w-4 h-4 mr-2" /> Start New Cycle
                        </Button>
                    </div>
                )}
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                </div>
            )}

            {stagingStats?.PENDING > 0 && (
                <div className="bg-amber-50 border border-amber-200 text-amber-800 p-3 rounded-md text-sm flex items-center gap-2">
                    <span className="animate-pulse h-2 w-2 bg-amber-500 rounded-full"></span>
                    Processing {stagingStats.PENDING} uploaded cycle(s) in background...
                </div>
            )}

            <div className="rounded-md border bg-white dark:bg-gray-950 shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Field</TableHead>
                            <TableHead>Crop</TableHead>
                            <TableHead>Planting Date</TableHead>
                            <TableHead>Expected Harvest</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !cycles || cycles.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No crop cycles found</TableCell></TableRow>
                        ) : cycles.map(c => (
                            <TableRow key={c.id}>
                                <TableCell className="font-medium">{c.fieldName}</TableCell>
                                <TableCell>{c.cropName}</TableCell>
                                <TableCell>{formatDate(c.plantingDate)}</TableCell>
                                <TableCell>{formatDate(c.expectedHarvestDate)}</TableCell>
                                <TableCell>
                                    <Badge className={CYCLE_STATUS_COLORS[c.status] || 'bg-gray-100'}>
                                        {c.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <Link to={`/crops/cycles/${c.id}`}>
                                        <Button variant="ghost" size="sm">
                                            View <ChevronRight className="h-4 w-4 ml-1" />
                                        </Button>
                                    </Link>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {showCreate && <CreateCycleDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
        </div>
    );
}