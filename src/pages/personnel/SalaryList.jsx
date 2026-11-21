import { useRef, useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useSalaryList } from '@/hooks/useSalaries';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Download, Eye, Upload, X as XIcon } from 'lucide-react';
import { Button } from "@/components/ui/button";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import SalaryCreateDialog from './SalaryCreateDialog';
import SalaryReceiptPreview from './SalaryReceiptPreview';
import api from '@/services/api';

const PAGE_SIZE = 20;

export default function SalaryList() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);
    const { data: response, loading, refetch } = useSalaryList(null, page, PAGE_SIZE);

    const salaries = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    const [showCreate, setShowCreate] = useState(false);
    const [previewId, setPreviewId] = useState(null);
    const [flash, setFlash] = useState(null);
    const [uploading, setUploading] = useState(false);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        if (response && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [response, page, totalPages]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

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
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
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

            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Payment Date</DataTableHead>
                    {isMaster && <DataTableHead>Personnel</DataTableHead>}
                    <DataTableHead align="right">Amount</DataTableHead>
                    <DataTableHead>Status</DataTableHead>
                    <DataTableHead className="hidden md:table-cell">Reference</DataTableHead>
                    <DataTableHead align="right">Receipt</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {loading && salaries.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={isMaster ? 6 : 5} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                    ) : salaries.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={isMaster ? 6 : 5} className="text-center py-8 text-gray-500">
                            No salary payments yet
                        </DataTableCell></DataTableRow>
                    ) : salaries.map(s => (
                        <DataTableRow key={s.id}>
                            <DataTableCell className="text-gray-500">{formatDate(s.paymentDate)}</DataTableCell>
                            {isMaster && <DataTableCell className="font-medium text-gray-900">{s.personnelName || '—'}</DataTableCell>}
                            <DataTableCell align="right" className="font-semibold">{formatCurrency(s.amount, s.currency)}</DataTableCell>
                            <DataTableCell><SalaryStatusBadge status={s.status} /></DataTableCell>
                            <DataTableCell className="hidden md:table-cell text-xs font-mono text-gray-500">{s.paymentReference}</DataTableCell>
                            <DataTableCell align="right">
                                <div className="flex justify-end gap-1">
                                    <Button variant="ghost" size="icon" title="Preview" onClick={() => setPreviewId(s.id)}>
                                        <Eye className="h-4 w-4" />
                                    </Button>
                                    <Button variant="ghost" size="icon" title="Download" onClick={() => download(s.id)}>
                                        <Download className="h-4 w-4" />
                                    </Button>
                                </div>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={salaries.length}
                itemLabel="salary"
            />

            {showCreate && <SalaryCreateDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
            {previewId && <SalaryReceiptPreview salaryId={previewId} onClose={() => setPreviewId(null)} />}
        </div>
    );
}