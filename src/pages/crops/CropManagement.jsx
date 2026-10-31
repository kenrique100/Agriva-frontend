import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFields, useCropCatalog, useCropCycles, useCycleStagingStats } from '@/hooks/useCrops';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import { soilTypeLabel } from '@/utils/soilTypes';
import { Plus, Map, Sprout, Calendar, ChevronRight, Upload } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import CreateFieldDialog from './CreateFieldDialog';
import CreateCropDialog from './CreateCropDialog';
import CreateCycleDialog from './CreateCycleDialog';
import api from '@/services/api';

const CYCLE_STATUS_COLORS = {
    PLANNED: 'bg-gray-100 text-gray-700',
    PLANTED: 'bg-blue-100 text-blue-700',
    GROWING: 'bg-emerald-100 text-emerald-700',
    HARVESTED: 'bg-purple-100 text-purple-700',
    FAILED: 'bg-red-100 text-red-700',
};

export default function CropManagement() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: fields, loading: loadingFields, refetch: refetchFields } = useFields();
    const { data: crops, loading: loadingCrops, refetch: refetchCrops } = useCropCatalog();
    const { data: cycles, loading: loadingCycles, refetch: refetchCycles } = useCropCycles();
    const { data: stagingStats, refetch: refetchStats } = useCycleStagingStats();

    const [showFieldDialog, setShowFieldDialog] = useState(false);
    const [showCropDialog, setShowCropDialog] = useState(false);
    const [showCycleDialog, setShowCycleDialog] = useState(false);
    const [flash, setFlash] = useState(null);

    const [uploadingField, setUploadingField] = useState(false);
    const [uploadingCrop, setUploadingCrop] = useState(false);
    const [uploadingCycle, setUploadingCycle] = useState(false);

    const fieldBulkRef = useRef(null);
    const cropBulkRef = useRef(null);
    const cycleBulkRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => {
        if (stagingStats?.PENDING > 0 || stagingStats?.RETRYING > 0) {
            const interval = setInterval(() => {
                refetchCycles();
                refetchStats();
            }, 8000);
            return () => clearInterval(interval);
        }
    }, [stagingStats, refetchCycles, refetchStats]);

    const handleBulkUpload = async (e, type) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const setUploading = type === 'field' ? setUploadingField
            : type === 'crop' ? setUploadingCrop
                : setUploadingCycle;
        setUploading(true);

        const body = new FormData();
        body.append('file', file);

        try {
            const res = await api.post(`/crops/${type}s/bulk`, body);
            const { totalRows, created, failed } = res.data;

            if (type === 'cycle') {
                setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Queued: ${created}, Failed: ${failed}. Processing in background...` });
                setTimeout(() => { refetchCycles(); refetchStats(); }, 5000);
            } else {
                setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Created: ${created}, Failed: ${failed}` });
                type === 'field' ? await refetchFields() : await refetchCrops();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (type === 'field' && fieldBulkRef.current) fieldBulkRef.current.value = '';
            if (type === 'crop' && cropBulkRef.current) cropBulkRef.current.value = '';
            if (type === 'cycle' && cycleBulkRef.current) cycleBulkRef.current.value = '';
        }
    };

    return (
        <div className="space-y-6 max-w-6xl mx-auto">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Crop Management</h2>
                    <p className="text-sm text-gray-500 mt-1">Track your farm's operational lifecycle.</p>
                </div>
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                </div>
            )}

            <Tabs defaultValue="cycles">
                <TabsList className="w-full justify-start bg-transparent p-0 h-auto gap-6 border-b border-gray-200 dark:border-gray-800 mb-6">
                    <TabsTrigger value="cycles" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 text-sm font-medium">
                        <Calendar className="h-4 w-4 mr-2" /> Active Cycles
                        {stagingStats?.PENDING > 0 && (
                            <Badge className="ml-2 bg-amber-100 text-amber-700 hover:bg-amber-100">Processing ({stagingStats.PENDING})</Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="fields" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 text-sm font-medium">
                        <Map className="h-4 w-4 mr-2" /> Fields
                    </TabsTrigger>
                    <TabsTrigger value="catalog" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary-600 data-[state=active]:bg-transparent px-2 pb-3 text-sm font-medium">
                        <Sprout className="h-4 w-4 mr-2" /> Crop Catalog
                    </TabsTrigger>
                </TabsList>

                {/* CYCLES TAB */}
                <TabsContent value="cycles" className="m-0">
                    <div className="flex justify-end mb-4 gap-2">
                        {isMaster && (
                            <>
                                <input type="file" accept=".xlsx,.xls" hidden ref={cycleBulkRef} onChange={(e) => handleBulkUpload(e, 'cycle')} />
                                <Button onClick={() => cycleBulkRef.current?.click()} disabled={uploadingCycle} variant="outline">
                                    <Upload className="w-4 h-4 mr-2" /> {uploadingCycle ? 'Uploading…' : 'Upload Excel'}
                                </Button>
                                <Button onClick={() => setShowCycleDialog(true)} className="bg-primary-600 hover:bg-primary-700">
                                    <Plus className="w-4 h-4 mr-2" /> Start New Cycle
                                </Button>
                            </>
                        )}
                    </div>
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
                                {loadingCycles ? (
                                    <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                                ) : !cycles || cycles.length === 0 ? (
                                    <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No crop cycles active</TableCell></TableRow>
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
                </TabsContent>

                {/* FIELDS TAB */}
                <TabsContent value="fields" className="m-0">
                    <div className="flex justify-end mb-4 gap-2">
                        {isMaster && (
                            <>
                                <input type="file" accept=".xlsx,.xls" hidden ref={fieldBulkRef} onChange={(e) => handleBulkUpload(e, 'field')} />
                                <Button onClick={() => fieldBulkRef.current?.click()} disabled={uploadingField} variant="outline">
                                    <Upload className="w-4 h-4 mr-2" /> {uploadingField ? 'Uploading…' : 'Upload Excel'}
                                </Button>
                                <Button onClick={() => setShowFieldDialog(true)} className="bg-primary-600 hover:bg-primary-700">
                                    <Plus className="w-4 h-4 mr-2" /> Add Field
                                </Button>
                            </>
                        )}
                    </div>
                    <div className="rounded-md border bg-white dark:bg-gray-950 shadow-sm overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Field Name</TableHead>
                                    <TableHead>Size (Hectares)</TableHead>
                                    <TableHead>Soil Type</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingFields ? (
                                    <TableRow><TableCell colSpan={3} className="text-center py-8">Loading...</TableCell></TableRow>
                                ) : !fields || fields.length === 0 ? (
                                    <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No fields mapped</TableCell></TableRow>
                                ) : fields.map(f => (
                                    <TableRow key={f.id}>
                                        <TableCell className="font-medium">{f.name}</TableCell>
                                        <TableCell>{f.sizeHectares || '—'}</TableCell>
                                        <TableCell>{soilTypeLabel(f.soilType)}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>

                {/* CATALOG TAB */}
                <TabsContent value="catalog" className="m-0">
                    <div className="flex justify-end mb-4 gap-2">
                        {isMaster && (
                            <>
                                <input type="file" accept=".xlsx,.xls" hidden ref={cropBulkRef} onChange={(e) => handleBulkUpload(e, 'crop')} />
                                <Button onClick={() => cropBulkRef.current?.click()} disabled={uploadingCrop} variant="outline">
                                    <Upload className="w-4 h-4 mr-2" /> {uploadingCrop ? 'Uploading…' : 'Upload Excel'}
                                </Button>
                                <Button onClick={() => setShowCropDialog(true)} className="bg-primary-600 hover:bg-primary-700">
                                    <Plus className="w-4 h-4 mr-2" /> Add Crop to Catalog
                                </Button>
                            </>
                        )}
                    </div>
                    <div className="rounded-md border bg-white dark:bg-gray-950 shadow-sm overflow-x-auto">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Crop Name</TableHead>
                                    <TableHead>Variety</TableHead>
                                    <TableHead>Expected Days to Harvest</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {loadingCrops ? (
                                    <TableRow><TableCell colSpan={3} className="text-center py-8">Loading...</TableCell></TableRow>
                                ) : !crops || crops.length === 0 ? (
                                    <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">Catalog is empty</TableCell></TableRow>
                                ) : crops.map(c => (
                                    <TableRow key={c.id}>
                                        <TableCell className="font-medium">{c.name}</TableCell>
                                        <TableCell>{c.variety || '—'}</TableCell>
                                        <TableCell>{c.expectedDaysToHarvest ? `${c.expectedDaysToHarvest} days` : '—'}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                </TabsContent>
            </Tabs>

            {showFieldDialog && <CreateFieldDialog open={showFieldDialog} onClose={() => setShowFieldDialog(false)} onSaved={() => { refetchFields(); setShowFieldDialog(false); }} />}
            {showCropDialog && <CreateCropDialog open={showCropDialog} onClose={() => setShowCropDialog(false)} onSaved={() => { refetchCrops(); setShowCropDialog(false); }} />}
            {showCycleDialog && <CreateCycleDialog open={showCycleDialog} onClose={() => setShowCycleDialog(false)} onSaved={() => { refetchCycles(); setShowCycleDialog(false); }} />}
        </div>
    );
}