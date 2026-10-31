import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFields } from '@/hooks/useCrops';
import { extractErrorMessage } from '@/utils/formatters';
import { soilTypeLabel } from '@/utils/soilTypes';
import { Plus, Upload } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import CreateFieldDialog from './CreateFieldDialog';
import api from '@/services/api';

export default function Fields() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: fields, loading, refetch } = useFields();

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
            const res = await api.post('/crops/fields/bulk', body);
            const { totalRows, created, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — Created: ${created}, Failed: ${failed}` });
            await refetch();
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
                    <h2 className="text-2xl font-bold tracking-tight">Fields</h2>
                    <p className="text-sm text-gray-500 mt-1">Manage your farm's physical plots of land.</p>
                </div>
                {isMaster && (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="flex-1 sm:flex-none">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                            <Plus className="w-4 h-4 mr-2" /> Add Field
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
                            <TableHead>Field Name</TableHead>
                            <TableHead>Size (Hectares)</TableHead>
                            <TableHead>Soil Type</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !fields || fields.length === 0 ? (
                            <TableRow><TableCell colSpan={3} className="text-center py-8 text-muted-foreground">No fields mapped yet</TableCell></TableRow>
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

            {showCreate && (
                <CreateFieldDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={() => { refetch(); setShowCreate(false); }}
                />
            )}
        </div>
    );
}