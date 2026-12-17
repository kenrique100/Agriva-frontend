import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useCropCatalog } from '@/hooks/useCrops';
import { extractErrorMessage } from '@/utils/formatters';
import { Plus, Upload, Edit, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import CropFormDialog from './CropFormDialog';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import CropTabs from '@/components/crops/CropTabs';
import PaginationControls from '@/components/shared/PaginationControls';
import api from '@/services/api';

const PAGE_SIZE = 10;

export default function CropCatalog() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const { data: crops, loading, refetch } = useCropCatalog();

    const [showCreate, setShowCreate] = useState(false);
    const [editingCrop, setEditingCrop] = useState(null);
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

    const totalPages = Math.max(1, Math.ceil((crops?.length || 0) / PAGE_SIZE));
    const paginatedCrops = useMemo(
        () => (crops || []).slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE),
        [crops, page]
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
            const res = await api.post('/crops/catalog/bulk', body);
            const { totalRows, created, failed } = res.data;
            setFlash({
                type: 'success',
                text: `Uploaded ${totalRows} rows — Created: ${created}, Failed: ${failed}`,
            });
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const handleDelete = async () => {
        try {
            await api.delete(`/crops/catalog/${deletingId}`);
            setDeletingId(null);
            setFlash({ type: 'success', text: 'Crop deleted successfully' });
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
                    <h2 className="text-2xl font-bold tracking-tight">Crop Catalog</h2>
                    <p className="text-sm text-muted-foreground mt-1">Master list of crops grown on this farm.</p>
                </div>
                {isMaster && (
                    <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulkUpload} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="w-full sm:w-auto">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white w-full sm:w-auto">
                            <Plus className="w-4 h-4 mr-2" /> Add Crop
                        </Button>
                    </div>
                )}
            </div>

            <CropTabs />

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success'
                        ? 'border-green-200 bg-green-50 text-green-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                </div>
            )}

            <div className="hidden md:block rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Crop Name</TableHead>
                            <TableHead>Variety</TableHead>
                            <TableHead>Expected Days to Harvest</TableHead>
                            {isMaster && <TableHead className="text-right">Actions</TableHead>}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : !crops || crops.length === 0 ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8 text-muted-foreground">Catalog is empty</TableCell></TableRow>
                        ) : paginatedCrops.length === 0 ? (
                            <TableRow><TableCell colSpan={isMaster ? 4 : 3} className="text-center py-8 text-muted-foreground">No crops on this page</TableCell></TableRow>
                        ) : paginatedCrops.map(c => (
                            <TableRow key={c.id}>
                                <TableCell className="font-medium">{c.name}</TableCell>
                                <TableCell>{c.variety || '—'}</TableCell>
                                <TableCell>{c.expectedDaysToHarvest ? `${c.expectedDaysToHarvest} days` : '—'}</TableCell>
                                {isMaster && (
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-2">
                                            <Button variant="ghost" size="icon" onClick={() => setEditingCrop(c)}>
                                                <Edit className="h-4 w-4" />
                                            </Button>
                                            <Button variant="ghost" size="icon" className="text-red-500 hover:text-red-700" onClick={() => setDeletingId(c.id)}>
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
                ) : !crops || crops.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">Catalog is empty</p>
                ) : paginatedCrops.length === 0 ? (
                    <p className="text-center py-8 text-muted-foreground">No crops on this page</p>
                ) : paginatedCrops.map(c => (
                    <Card key={c.id}>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-lg">{c.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-1">
                            <p><span className="text-muted-foreground">Variety:</span> {c.variety || '—'}</p>
                            <p><span className="text-muted-foreground">Harvest Time:</span> {c.expectedDaysToHarvest ? `${c.expectedDaysToHarvest} days` : '—'}</p>
                        </CardContent>
                        {isMaster && (
                            <CardFooter className="pt-0 flex justify-end gap-2">
                                <Button variant="outline" size="sm" onClick={() => setEditingCrop(c)}>
                                    <Edit className="h-4 w-4 mr-1" /> Edit
                                </Button>
                                <Button variant="outline" size="sm" className="text-red-500 border-red-200" onClick={() => setDeletingId(c.id)}>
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
                itemCount={crops?.length || 0}
                itemLabel="crop"
            />

            {showCreate && (
                <CropFormDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={() => { refetch(); setShowCreate(false); }}
                />
            )}
            {editingCrop && (
                <CropFormDialog
                    open={!!editingCrop}
                    crop={editingCrop}
                    onClose={() => setEditingCrop(null)}
                    onSaved={() => { refetch(); setEditingCrop(null); }}
                />
            )}

            <ConfirmDialog
                open={!!deletingId}
                onClose={() => setDeletingId(null)}
                onConfirm={handleDelete}
                title="Delete Crop"
                description="Are you sure you want to delete this crop from the catalog? Crops that are referenced by a crop cycle cannot be deleted — archive or complete those cycles first."
                buttonLabel="Delete Crop"
            />
        </div>
    );
}