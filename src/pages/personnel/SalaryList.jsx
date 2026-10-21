import { useRef, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFetch } from '@/hooks/useFetch';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Download, Eye, Upload, X as XIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import SalaryCreateDialog from './SalaryCreateDialog';
import SalaryReceiptPreview from './SalaryReceiptPreview';
import api from '@/services/api';

export default function SalaryList() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const { data: response, loading, refetch } = useFetch('/salaries');
    const salaries = response?.content || [];

    const [showCreate, setShowCreate] = useState(false);
    const [previewId, setPreviewId] = useState(null);
    const [flash, setFlash] = useState(null);
    const [uploading, setUploading] = useState(false);
    const bulkInputRef = useRef(null);

    const download = async (id) => {
        try {
            const res = await api.get(`/salaries/${id}/receipt/pdf`, {
                params: { preview: false }, responseType: 'blob',
            });
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `salary_receipt_${id}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Download failed') });
        }
    };

    const handleBulk = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/salaries/bulk', body);
            const { totalRows, queued, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — queued ${queued}, failed ${failed}` });
            setTimeout(refetch, 5000);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">
                        {isMaster ? 'Payroll' : 'My Salary History'}
                    </h2>
                    <p className="text-sm text-gray-500 mt-1">
                        {isMaster
                            ? 'Each salary payment creates a linked LABOR_WAGES expense against the active investment.'
                            : 'View and download the salary payments made to you.'}
                    </p>
                </div>
                {isMaster && (
                    <div className="flex gap-2 w-full sm:w-auto">
                        <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulk} />
                        <Button onClick={() => bulkInputRef.current?.click()} disabled={uploading} variant="outline" className="flex-1 sm:flex-none">
                            <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Upload Excel'}
                        </Button>
                        <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                            <Plus className="w-4 h-4 mr-2" /> Pay Salary
                        </Button>
                    </div>
                )}
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><XIcon className="h-4 w-4" /></button>
                </div>
            )}

            <div className="rounded-md border bg-white dark:bg-gray-950 shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Payment Date</TableHead>
                            {isMaster && <TableHead>Personnel</TableHead>}
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Reference</TableHead>
                            <TableHead className="text-right">Receipt</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={isMaster ? 6 : 5} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : salaries.length === 0 ? (
                            <TableRow><TableCell colSpan={isMaster ? 6 : 5} className="text-center py-8 text-muted-foreground">
                                No salary payments yet
                            </TableCell></TableRow>
                        ) : salaries.map(s => (
                            <TableRow key={s.id}>
                                <TableCell className="text-sm">{formatDate(s.paymentDate)}</TableCell>
                                {isMaster && <TableCell className="font-medium">{s.personnelName || '—'}</TableCell>}
                                <TableCell className="font-semibold">{formatCurrency(s.amount)}</TableCell>
                                <TableCell><SalaryStatusBadge status={s.status} /></TableCell>
                                <TableCell className="text-xs font-mono text-gray-500">{s.paymentReference}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon" title="Preview" onClick={() => setPreviewId(s.id)}>
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" title="Download" onClick={() => download(s.id)}>
                                            <Download className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {showCreate && <SalaryCreateDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
            {previewId && <SalaryReceiptPreview salaryId={previewId} onClose={() => setPreviewId(null)} />}
        </div>
    );
}