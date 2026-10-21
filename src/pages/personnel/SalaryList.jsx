import { useState } from 'react';
import { useFetch } from '@/hooks/useFetch';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters';
import { Plus, Download, Eye, X as XIcon } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import SalaryCreateDialog from './SalaryCreateDialog';
import SalaryReceiptPreview from './SalaryReceiptPreview';

export default function SalaryList() {
    const { data: response, loading, refetch } = useFetch('/salaries');
    const salaries = response?.content || [];
    const [showCreate, setShowCreate] = useState(false);
    const [previewId, setPreviewId] = useState(null);
    const [flash, setFlash] = useState(null);

    const download = async (id) => {
        try {
            const res = await fetch(`${import.meta.env.VITE_API_URL || '/api/v1'}/salaries/${id}/receipt/pdf`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('agriva_token')}` },
            });
            const blob = await res.blob();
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

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Payroll</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        Each salary payment creates a linked LABOR_WAGES expense against the active investment.
                    </p>
                </div>
                <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto">
                    <Plus className="w-4 h-4 mr-2" /> Pay Salary
                </Button>
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><XIcon className="h-4 w-4" /></button>
                </div>
            )}

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Payment Date</TableHead>
                            <TableHead>Personnel</TableHead>
                            <TableHead>Amount</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Reference</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : salaries.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No salary payments yet</TableCell></TableRow>
                        ) : salaries.map(s => (
                            <TableRow key={s.id}>
                                <TableCell className="text-sm">{formatDate(s.paymentDate)}</TableCell>
                                <TableCell className="font-medium">{s.personnelName || '—'}</TableCell>
                                <TableCell className="font-semibold">{formatCurrency(s.amount)}</TableCell>
                                <TableCell><SalaryStatusBadge status={s.status} /></TableCell>
                                <TableCell className="text-xs font-mono text-gray-500">{s.paymentReference}</TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        <Button variant="ghost" size="icon" title="Preview receipt" onClick={() => setPreviewId(s.id)}>
                                            <Eye className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" title="Download PDF" onClick={() => download(s.id)}>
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