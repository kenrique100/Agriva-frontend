import { useEffect, useRef, useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, FileText, X, CheckCircle2, AlertCircle,
    MoreHorizontal, Eye, AlertTriangle, Wallet, Upload,
    ChevronLeft, ChevronRight,
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { openProtectedFile } from '@/utils/files.js';
import { CURRENCIES } from '@/utils/currencies.js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

const CATEGORIES = ["SEEDS", "FERTILIZERS", "PESTICIDES", "ANIMAL_FEED", "LABOR_WAGES", "TRANSPORT", "UTILITIES", "EQUIPMENT_MAINTENANCE", "MISCELLANEOUS"];
const ALLOWED_TYPES = ".pdf,.docx,.png,.jpeg,.jpg";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE = 20;

const initialFormState = {
    reason: '', qtyPurchased: 1, amountPaid: '', expectedAmount: '',
    receipt: '', category: 'MISCELLANEOUS', expenseDate: '', currency: 'XAF',
};

const extractErrorMessage = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (Array.isArray(data.errors) && data.errors.length) return data.errors.join(', ');
    if (typeof data === 'object' && !Array.isArray(data)) {
        const parts = Object.entries(data)
            .filter(([k, v]) => typeof v === 'string' && !['path', 'status', 'timestamp'].includes(k))
            .map(([k, v]) => `${k}: ${v}`);
        if (parts.length) return parts.join(', ');
    }
    return fallback;
};

const buildPayload = (formData, transactionId) => {
    const qtyPurchased = Number(formData.qtyPurchased);
    const amountPaid = Number(formData.amountPaid);
    const expectedAmount = Number(formData.expectedAmount);

    if (!Number.isFinite(qtyPurchased) || qtyPurchased < 1) throw new Error('Quantity must be at least 1.');
    if (!Number.isFinite(amountPaid) || amountPaid <= 0) throw new Error('Amount paid must be greater than 0.');
    if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) throw new Error('Expected amount must be greater than 0.');
    if (!formData.reason.trim()) throw new Error('Reason is required.');
    if (!formData.expenseDate) throw new Error('Date is required.');

    return {
        reason: formData.reason.trim(), qtyPurchased, amountPaid, expectedAmount,
        receipt: formData.receipt ? formData.receipt : null,
        category: formData.category, expenseDate: formData.expenseDate,
        currency: formData.currency, transactionId: transactionId ?? null,
    };
};

export default function Expenses() {
    // ---- Cursor pagination ----
    const [cursor, setCursor] = useState(null);
    const [cursorHistory, setCursorHistory] = useState([]);
    const pageNumber = cursorHistory.length + 1;

    const cursorUrl = `/expenses/cursor?size=${PAGE_SIZE}` +
        (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');

    const { data: response, loading, refetch } = useFetch(cursorUrl);

    const expenses = response?.content || [];
    const hasNext = response?.hasNext === true;
    const nextCursor = response?.nextCursor || null;

    const refetchRef = useRef(refetch);
    useEffect(() => { refetchRef.current = refetch; }, [refetch]);

    // ---- Active investment side panel ----
    const { data: activeInvestment, refetch: refetchActiveInvestment } = useFetch('/investments/active');
    const refetchActiveRef = useRef(refetchActiveInvestment);
    useEffect(() => { refetchActiveRef.current = refetchActiveInvestment; }, [refetchActiveInvestment]);

    const hasActive = !!activeInvestment?.id;
    const remaining = Number(activeInvestment?.remainingAmount ?? 0);
    const activeExhausted = hasActive && remaining <= 0;
    const canRecordExpense = hasActive && !activeExhausted;

    // ---- Modal / upload state ----
    const [showModal, setShowModal] = useState(false);
    const [showDetails, setShowDetails] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editingTransactionId, setEditingTransactionId] = useState(null);
    const [formData, setFormData] = useState(initialFormState);
    const [receiptFile, setReceiptFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [flash, setFlash] = useState(null);

    const fileInputRef = useRef(null);
    const bulkInputRef = useRef(null);
    const pollTimersRef = useRef([]);

    useEffect(() => {
        if (!showModal && fileInputRef.current) fileInputRef.current.value = '';
    }, [showModal]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => () => {
        pollTimersRef.current.forEach(clearTimeout);
        pollTimersRef.current = [];
    }, []);

    const goNext = () => {
        if (!hasNext || !nextCursor) return;
        setCursorHistory(h => [...h, cursor]);
        setCursor(nextCursor);
    };

    const goPrev = () => {
        if (cursorHistory.length === 0) return;
        const prev = cursorHistory[cursorHistory.length - 1];
        setCursorHistory(h => h.slice(0, -1));
        setCursor(prev);
    };

    const goFirstPage = () => {
        setCursorHistory([]);
        setCursor(null);
    };

    const openCreateModal = () => {
        setEditingId(null);
        setEditingTransactionId(null);
        setFormData(initialFormState);
        setReceiptFile(null);
        setShowModal(true);
    };

    const openEditModal = (expense) => {
        setEditingId(expense.id);
        setEditingTransactionId(expense.transactionId ?? null);
        setFormData({
            reason: expense.reason,
            qtyPurchased: expense.qtyPurchased,
            amountPaid: expense.amountPaid,
            expectedAmount: expense.expectedAmount,
            receipt: expense.receipt || '',
            category: expense.category,
            expenseDate: expense.expenseDate,
            currency: expense.currency || 'XAF',
        });
        setReceiptFile(null);
        setShowModal(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) { setReceiptFile(null); return; }
        if (file.size > MAX_FILE_SIZE) {
            setFlash({ type: 'error', text: `File is too large.` });
            e.target.value = '';
            setReceiptFile(null);
            return;
        }
        setReceiptFile(file);
    };

    // Same pattern as Incomes — piggybacks on the refetchRef so it always
    // hits the CURRENT url (which after submit was reset to page 1).
    const scheduleRefetchPolling = (attempts = 8, intervalMs = 8000) => {
        let i = 0;
        const tick = () => {
            refetchRef.current?.();
            refetchActiveRef.current?.();
            if (++i < attempts) {
                pollTimersRef.current.push(setTimeout(tick, intervalMs));
            }
        };
        pollTimersRef.current.push(setTimeout(tick, intervalMs));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || !canRecordExpense) return;

        let payload;
        try { payload = buildPayload(formData, editingTransactionId); }
        catch (ve) { setFlash({ type: 'error', text: ve.message }); return; }

        if (!editingId && payload.amountPaid > remaining) {
            setFlash({ type: 'error', text: `Amount exceeds remaining balance (${formatCurrency(remaining, activeInvestment.currency)}).` });
            return;
        }

        setSubmitting(true);
        try {
            const body = new FormData();
            body.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
            if (receiptFile) body.append('file', receiptFile);

            if (editingId) {
                await api.put(`/expenses/${editingId}`, body);
                setFlash({ type: 'success', text: 'Expense updated.' });
                refetchRef.current?.();
                refetchActiveRef.current?.();
            } else {
                await api.post('/expenses', body);
                setFlash({ type: 'success', text: 'Expense submitted.' });
                goFirstPage();
                scheduleRefetchPolling();
            }
            setShowModal(false);
            setFormData(initialFormState);
            setReceiptFile(null);
            setEditingId(null);
            setEditingTransactionId(null);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to save expense.') });
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/expenses/bulk', body);
            const { totalRows, queued, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded: ${totalRows} rows. Queued: ${queued}, Failed: ${failed}.` });
            goFirstPage();
            scheduleRefetchPolling();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed.') });
        } finally {
            setIsUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this expense?')) return;
        try {
            await api.delete(`/expenses/${id}`);
            if (expenses.length === 1 && cursor !== null) {
                goPrev();
            } else {
                refetchRef.current?.();
            }
            refetchActiveRef.current?.();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete.') });
        }
    };

    const overBudgetInForm = canRecordExpense && formData.amountPaid !== '' && Number(formData.amountPaid) > remaining;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Expense Records</h2>
                <div className="flex gap-2 w-full sm:w-auto">
                    <input type="file" accept=".xlsx, .xls, .csv" className="hidden" ref={bulkInputRef} onChange={handleBulkUpload} />
                    <Button onClick={() => bulkInputRef.current?.click()} disabled={isUploading || !canRecordExpense} variant="outline" className="flex-1 sm:flex-none">
                        <Upload className="w-4 h-4 mr-2" /> {isUploading ? 'Uploading...' : 'Upload Excel'}
                    </Button>
                    <Button onClick={openCreateModal} disabled={!canRecordExpense} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                        <Plus className="w-4 h-4 mr-2" /> Add Expense
                    </Button>
                </div>
            </div>

            {/* Active investment banners (unchanged) */}
            {!hasActive && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div><div className="font-semibold">No active investment</div><div className="mt-1">Go to <strong>Investments</strong> and activate one before recording expenses.</div></div></div>
                </div>
            )}
            {hasActive && activeExhausted && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    <div className="flex items-start gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div><div className="font-semibold">Investment exhausted</div><div className="mt-1"><strong>{activeInvestment.investorName}</strong> has been fully spent. Activate a new investment to continue.</div></div></div>
                </div>
            )}
            {hasActive && !activeExhausted && (
                <div className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
                    <div className="flex items-start gap-2"><Wallet className="mt-0.5 h-4 w-4 shrink-0" /><div className="flex-1"><div className="font-semibold">Active investment — {activeInvestment.investorName}</div><div className="mt-1 text-green-800">Remaining: <strong>{formatCurrency(activeInvestment.remainingAmount, activeInvestment.currency)}</strong> of {formatCurrency(activeInvestment.amount, activeInvestment.currency)} · Spent: {formatCurrency(activeInvestment.spentAmount, activeInvestment.currency)}</div></div></div>
                </div>
            )}

            {flash && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                    {flash.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)} className="text-current/70 hover:text-current"><X className="h-4 w-4" /></button>
                </div>
            )}

            {/* Details modal (unchanged) */}
            <Dialog open={!!showDetails} onOpenChange={(open) => !open && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>Expense Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2"><p className="text-muted-foreground text-xs uppercase font-semibold">Reason</p><p className="font-medium text-base">{showDetails.reason}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Date</p><p className="font-medium">{formatDate(showDetails.expenseDate)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Category</p><Badge variant="outline">{showDetails.category?.replace(/_/g, ' ')}</Badge></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Amount Paid</p><p className="font-semibold text-red-600 text-lg">-{formatCurrency(showDetails.amountPaid, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Expected Amount</p><p className="font-medium">{formatCurrency(showDetails.expectedAmount, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Due Balance</p><p className={`font-medium ${Number(showDetails.dueBalance) > 0 ? 'text-amber-600' : 'text-green-600'}`}>{formatCurrency(showDetails.dueBalance, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Qty Purchased</p><p className="font-medium">{showDetails.qtyPurchased}</p></div>
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Receipt</p>
                                {showDetails.receipt ? (
                                    <button type="button" onClick={() => openProtectedFile(showDetails.receipt)} className="text-blue-600 hover:underline flex items-center mt-1">
                                        <FileText className="w-4 h-4 mr-1" /> View Receipt
                                    </button>
                                ) : (
                                    <p className="text-gray-400 italic">None</p>
                                )}
                            </div>
                            <div className="col-span-2 border-t pt-4 mt-2"><p className="text-muted-foreground text-xs">Added by {showDetails.createdByUsername || 'Unknown'} on {formatDate(showDetails.createdAt)}</p></div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Create / Edit modal (unchanged) */}
            <Dialog open={showModal} onOpenChange={(open) => { if (!submitting) setShowModal(open); }}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>{editingId ? 'Edit Expense' : 'Add New Expense'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><label className="text-sm font-medium">Reason</label><Input type="text" required value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Date</label><Input type="date" required value={formData.expenseDate} onChange={e => setFormData({ ...formData, expenseDate: e.target.value })} /></div>
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><label className="text-sm font-medium">Category</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                                </select>
                            </div>
                            <div className="space-y-2"><label className="text-sm font-medium">Currency</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value })}>
                                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-4">
                            <div className="space-y-2"><label className="text-sm font-medium">Qty</label><Input type="number" min="1" required value={formData.qtyPurchased} onChange={e => setFormData({ ...formData, qtyPurchased: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Amount Paid</label><Input type="number" step="0.01" min="0.01" required value={formData.amountPaid} onChange={e => setFormData({ ...formData, amountPaid: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Exp. Amount</label><Input type="number" step="0.01" min="0.01" required value={formData.expectedAmount} onChange={e => setFormData({ ...formData, expectedAmount: e.target.value })} /></div>
                        </div>
                        {overBudgetInForm && <p className="text-xs text-amber-600 font-medium">Amount exceeds remaining investment balance.</p>}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Receipt (max 10 MB)</label>
                            <Input type="file" ref={fileInputRef} accept={ALLOWED_TYPES} onChange={handleFileChange} disabled={submitting} className="cursor-pointer" />
                            {receiptFile && (
                                <div className="flex justify-between items-center text-xs bg-muted p-2 rounded">
                                    <span className="truncate">{receiptFile.name}</span>
                                    <button type="button" onClick={() => { setReceiptFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                                        <X className="h-4 w-4 text-red-500" />
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="outline" onClick={() => setShowModal(false)} disabled={submitting}>Cancel</Button>
                            <Button type="submit" disabled={submitting || overBudgetInForm}>{submitting ? 'Saving...' : 'Save'}</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Table */}
            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Reason</TableHead>
                            <TableHead className="hidden md:table-cell">Category</TableHead>
                            <TableHead className="text-right">Amount</TableHead>
                            <TableHead className="hidden md:table-cell">Receipt</TableHead>
                            <TableHead className="text-right w-[60px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : expenses.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                {cursor ? 'No records on this page' : 'No records found'}
                            </TableCell></TableRow>
                        ) : (
                            expenses.map(exp => (
                                <TableRow key={exp.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setShowDetails(exp)}>
                                    <TableCell>{formatDate(exp.expenseDate)}</TableCell>
                                    <TableCell className="font-medium">{exp.reason}</TableCell>
                                    <TableCell className="hidden md:table-cell"><Badge variant="outline">{exp.category?.replace(/_/g, ' ')}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold text-red-600">
                                        -{formatCurrency(exp.amountPaid, exp.currency)}
                                        {Number(exp.dueBalance) > 0 && <span className="block text-xs font-normal text-amber-600">Due: {formatCurrency(exp.dueBalance, exp.currency)}</span>}
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        {exp.receipt
                                            ? <button type="button" onClick={(e) => { e.stopPropagation(); openProtectedFile(exp.receipt); }} className="text-blue-600 text-sm flex items-center hover:underline"><FileText className="w-4 h-4 mr-1" /> View</button>
                                            : <span className="text-gray-400 text-sm">N/A</span>}
                                    </TableCell>
                                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                                        <div className="hidden sm:flex justify-end gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => openEditModal(exp)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(exp.id)}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                        <div className="flex sm:hidden justify-end">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-5 w-5" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => setShowDetails(exp)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => openEditModal(exp)}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDelete(exp.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </div>

            {/* Pagination controls */}
            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    Page <span className="font-semibold text-foreground">{pageNumber}</span>
                    {expenses.length > 0 && (
                        <> · showing <span className="font-semibold text-foreground">{expenses.length}</span> record{expenses.length === 1 ? '' : 's'}</>
                    )}
                </p>
                <div className="flex items-center gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={goPrev}
                        disabled={cursorHistory.length === 0 || loading}
                    >
                        <ChevronLeft className="h-4 w-4 mr-1" /> Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={goNext}
                        disabled={!hasNext || loading}
                    >
                        Next <ChevronRight className="h-4 w-4 ml-1" />
                    </Button>
                </div>
            </div>
        </div>
    );
}