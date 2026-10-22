import { useState, useEffect, useRef } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCropCatalog } from '@/hooks/useCrops';
import { extractErrorMessage } from '@/utils/formatters';
import { Plus, Sprout, Upload } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import CreateCropDialog from './CreateCropDialog';
import api from '@/services/api';

export default function CropCatalog() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: crops, loading, refetch } = useCropCatalog();

    const [showCreate, setShowCreate] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [flash, setFlash] = useState(null);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const body = new FormData();
        body.append('file', file);

        try {
            const res = await api.post('/crops/catalog/bulk', body);
            const { totalRows, created, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Created: ${created}, Failed: ${failed}` });
            refetch();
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
                    <h2 className="text-2xl font-bold tracking-tight">Crop Catalog</h2>
                    <p className="text-sm text-gray-500 mt-1">Master list of crops grown on this farm.</p>
                </div>
                {isMaster && (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="flex-1 sm:flex-none">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                            <Plus className="w-4 h-4 mr-2" /> Add Crop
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
                        {loading ? (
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

            {showCreate && <CreateCropDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
        </div>
    );
}