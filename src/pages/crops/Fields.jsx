import { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFields } from '@/hooks/useCrops';
import { extractErrorMessage } from '@/utils/formatters';
import { soilTypeLabel } from '@/utils/soilTypes';
import { Plus, Upload, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import CreateFieldDialog from './CreateFieldDialog';
import ConfirmDialog from "@/components/ui/confirm-dialog";
import CropTabs from '@/components/crops/CropTabs';
import PaginationControls from '@/components/shared/PaginationControls';
import api from '@/services/api';

const PAGE_SIZE = 10;

export default function Fields() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const { data: fields, loading, refetch } = useFields();

    const [showCreate, setShowCreate] = useState(false);
    const [editingField, setEditingField] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [flash, setFlash] = useState(null);
    const [page, setPage] = useState(0);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const totalPages = Math.max(1, Math.ceil((fields?.length || 0) / PAGE_SIZE));
    const paginatedFields = useMemo(
        () => (fields || []).slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
        [fields, page]
    );
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    useEffect(() => {
        if (page > 0 && page >= totalPages) setPage(totalPages - 1);
    }, [totalPages, page]);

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

    const handleDelete = async () => {
        try {
            await api.delete(`/crops/fields/${deletingId}`);
            setDeletingId(null);
            setFlash({ type: 'success', text: 'Field deleted successfully' });
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Delete failed') });
            setDeletingId(null);
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Fields</h2>
                    <p className="text-sm text-muted-foreground mt-1">Manage your farm's physical plots of land.</p>
                </div>
                {isMaster && (
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="w-full sm:w-auto">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white w-full sm:w-auto">
                            <Plus className="w-4 h-4 mr-2" /> Add Field
                        </Button>
                    </div>
                )}
            </div>

            <CropTabs />

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                </div>
            )}

            <div className="hidden md:block rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Field Name</TableHead>
                            <TableHead>Size (Hectares)</TableHead>
                            <TableHead>Soil Type</TableHead>
                            {isMaster && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !fields || fields.length === 0 ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8 text-muted-foreground">No fields mapped yet</TableCell></TableRow>
                        ) : paginatedFields.length === 0 ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8 text-muted-foreground">No fields on this page</TableCell></TableRow>
                        ) : paginatedFields.map(f => (
                            <TableRow key={f.id}>
                                <TableCell className="font-medium">{f.name}</TableCell>
                                <TableCell>{f.sizeHectares || '—'}</TableCell>
                                <TableCell>{soilTypeLabel(f.soilType)}</TableCell>
                                {isMaster && (
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => setEditingField(f)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingId(f.id)}>
                                                <Trash2 className="h-4 w-4" />
                                            </Button>
                                        </div>
                                    </TableCell>
                                )}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            <div className="md:hidden space-y-4">
                {loading ? (
                    <p className="text-center py-8 text-muted-foreground">Loading...</p>
                ) : !fields || fields.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No fields mapped yet</p>
                ) : paginatedFields.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No fields on this page</p>
                ) : paginatedFields.map(f => (
                    <Card key={f.id}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">{f.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-1">
                            <p><span className="text-muted-foreground">Size:</span> {f.sizeHectares || '—'} hectares</p>
                            <p><span className="text-muted-foreground">Soil Type:</span> {soilTypeLabel(f.soilType)}</p>
                        </CardContent>
                        {isMaster && (
                            <CardFooter className="pt-0 flex justify-end gap-2">
                                <Button variant="outline" size="sm" onClick={() => setEditingField(f)}>
                                    <Edit className="h-4 w-4 mr-1" /> Edit
                                </Button>
                                <Button variant="outline" size="sm" className="text-red-500 border-red-200" onClick={() => setDeletingId(f.id)}>
                                    <Trash2 className="h-4 w-4 mr-1" /> Delete
                                </Button>
                            </CardFooter>
                        )}
                    </Card>
                ))}
            </div>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={() => setPage(p => p + 1)}
                onPrev={() => setPage(p => p - 1)}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={fields?.length || 0}
                itemLabel="field"
            />

            {showCreate && <CreateFieldDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
            {editingField && <CreateFieldDialog open={!!editingField} field={editingField} onClose={() => setEditingField(null)} onSaved={() => { refetch(); setEditingField(null); }} />}

            <ConfirmDialog
                open={!!deletingId}
                onClose={() => setDeletingId(null)}
                onConfirm={handleDelete}
                title="Delete Field"
                description="Are you sure you want to delete this field? This will also remove all associated crop cycles and cannot be undone."
                buttonLabel="Delete Field"
            />
        </div>
    );
}