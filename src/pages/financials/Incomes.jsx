import { useEffect, useRef, useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, FileText, X, CheckCircle2, AlertCircle,
    MoreHorizontal, Eye, Upload, ChevronLeft, ChevronRight,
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

const CATEGORIES = ["CROP_SALES", "FISH_SALES", "TABLE_BIRD_SALES", "FEED_SALES", "SUBSIDY", "GRANT", "MISCELLANEOUS"];
const ALLOWED_TYPES = ".pdf,.docx,.png,.jpeg,.jpg";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const PAGE_SIZE = 20;

const initialFormState = {
    reason: '', quantity: 1, amountReceived: '', expectedAmount: '',
    receipt: '', category: 'MISCELLANEOUS', incomeDate: '', currency: 'XAF',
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
    const quantity = Number(formData.quantity);
    const amountReceived = Number(formData.amountReceived);
    const expectedAmount = Number(formData.expectedAmount);

    if (!Number.isFinite(quantity) || quantity < 1) throw new Error('Quantity must be at least 1.');
    if (!Number.isFinite(amountReceived) || amountReceived <= 0) throw new Error('Amount received must be greater than 0.');
    if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) throw new Error('Expected amount must be greater than 0.');
    if (!formData.reason.trim()) throw new Error('Reason is required.');
    if (!formData.incomeDate) throw new Error('Date is required.');

    return {
        reason: formData.reason.trim(), quantity, amountReceived, expectedAmount,
        receipt: formData.receipt ? formData.receipt : null,
        category: formData.category, incomeDate: formData.incomeDate,
        currency: formData.currency, transactionId: transactionId ?? null,
    };
};

export default function Incomes() {
    // ---- Cursor pagination state ----
    // `cursor`       : the token for the CURRENT page (null → page 1)
    // `cursorHistory`: the tokens we've come from, used to go "Previous"
    const [cursor, setCursor] = useState(null);
    const [cursorHistory, setCursorHistory] = useState([]);
    const pageNumber = cursorHistory.length + 1;

    const cursorUrl = `/incomes/cursor?size=${PAGE_SIZE}` +
        (cursor ? `&cursor=${encodeURIComponent(cursor)}` : '');

    const { data: response, loading, refetch } = useFetch(cursorUrl);

    const incomes = response?.content || [];
    const hasNext = response?.hasNext === true;
    const nextCursor = response?.nextCursor || null;

    // `useFetch` recreates `refetch` whenever the URL changes. Polling must
    // always call the LATEST one, otherwise it hits a stale page (see header).
    const refetchRef = useRef(refetch);
    useEffect(() => { refetchRef.current = refetch; }, [refetch]);

    // ---- Existing modal / upload state ----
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

    const openEditModal = (income) => {
        setEditingId(income.id);
        setEditingTransactionId(income.transactionId ?? null);
        setFormData({
            reason: income.reason,
            quantity: income.quantity,
            amountReceived: income.amountReceived,
            expectedAmount: income.expectedAmount,
            receipt: income.receipt || '',
            category: income.category,
            incomeDate: income.incomeDate,
            currency: income.currency || 'XAF',
        });
        setReceiptFile(null);
        setShowModal(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) { setReceiptFile(null); return; }
        if (file.size > MAX_FILE_SIZE) {
            setFlash({ type: 'error', text: `File is too large (max ${MAX_FILE_SIZE / 1024 / 1024} MB).` });
            e.target.value = '';
            setReceiptFile(null);
            return;
        }
        setReceiptFile(file);
    };

    // Called after a submit succeeds. Because we reset the cursor to `null`
    // at that moment, the URL has just switched to page 1 and useFetch is
    // already re-running. This poller piggy-backs on that URL to keep
    // refreshing page 1 until the Kafka-driven staged row becomes a real
    // income row on the backend.
    const scheduleRefetchPolling = (attempts = 8, intervalMs = 8000) => {
        let i = 0;
        const tick = () => {
            refetchRef.current?.();
            if (++i < attempts) {
                pollTimersRef.current.push(setTimeout(tick, intervalMs));
            }
        };
        pollTimersRef.current.push(setTimeout(tick, intervalMs));
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        let payload;
        try { payload = buildPayload(formData, editingTransactionId); }
        catch (ve) { setFlash({ type: 'error', text: ve.message }); return; }

        setSubmitting(true);
        try {
            const body = new FormData();
            body.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
            if (receiptFile) body.append('file', receiptFile);

            if (editingId) {
                await api.put(`/incomes/${editingId}`, body);
                setFlash({ type: 'success', text: 'Income updated.' });
                refetchRef.current?.();
            } else {
                await api.post('/incomes', body);
                setFlash({ type: 'success', text: 'Income submitted. It will appear shortly.' });
                // Reset to page 1 so the new row is visible once Kafka + the
                // validator finish moving it into the `income` table.
                goFirstPage();
                scheduleRefetchPolling();
            }
            setShowModal(false);
            setFormData(initialFormState);
            setReceiptFile(null);
            setEditingId(null);
            setEditingTransactionId(null);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to save income.') });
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
            const res = await api.post('/incomes/bulk', body);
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
        if (!window.confirm('Are you sure you want to delete this income?')) return;
        try {
            await api.delete(`/incomes/${id}`);
            // If the deleted row was the last one on the current page, and we
            // are not on page 1, step back one page so the UI never shows an
            // empty table while earlier rows exist.
            if (incomes.length === 1 && cursor !== null) {
                goPrev();
            } else {
                refetchRef.current?.();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete.') });
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Income Records</h2>
                <div className="flex gap-2 w-full sm:w-auto">
                    <input type="file" accept=".xlsx, .xls, .csv" className="hidden" ref={bulkInputRef} onChange={handleBulkUpload} />
                    <Button onClick={() => bulkInputRef.current?.click()} disabled={isUploading} variant="outline" className="flex-1 sm:flex-none">
                        <Upload className="w-4 h-4 mr-2" /> {isUploading ? 'Uploading...' : 'Upload Excel'}
                    </Button>
                    <Button onClick={openCreateModal} className="bg-primary-600 hover:bg-primary-700 flex-1 sm:flex-none">
                        <Plus className="w-4 h-4 mr-2" /> Add Income
                    </Button>
                </div>
            </div>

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
                    <DialogHeader><DialogTitle>Income Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2"><p className="text-muted-foreground text-xs uppercase font-semibold">Reason</p><p className="font-medium text-base">{showDetails.reason}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Date</p><p className="font-medium">{formatDate(showDetails.incomeDate)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Category</p><Badge variant="outline">{showDetails.category?.replace(/_/g, ' ')}</Badge></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Amount Received</p><p className="font-semibold text-green-600 text-lg">+{formatCurrency(showDetails.amountReceived, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Expected Amount</p><p className="font-medium">{formatCurrency(showDetails.expectedAmount, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Due Balance</p><p className={`font-medium ${Number(showDetails.dueBalance) > 0 ? 'text-amber-600' : 'text-green-600'}`}>{formatCurrency(showDetails.dueBalance, showDetails.currency)}</p></div>
                            <div><p className="text-muted-foreground text-xs uppercase font-semibold">Qty</p><p className="font-medium">{showDetails.quantity}</p></div>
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
                    <DialogHeader><DialogTitle>{editingId ? 'Edit Income' : 'Add New Income'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2"><label className="text-sm font-medium">Reason / Source</label><Input type="text" required value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Date</label><Input type="date" required value={formData.incomeDate} onChange={e => setFormData({ ...formData, incomeDate: e.target.value })} /></div>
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
                            <div className="space-y-2"><label className="text-sm font-medium">Qty</label><Input type="number" min="1" required value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Amount Rec.</label><Input type="number" step="0.01" min="0.01" required value={formData.amountReceived} onChange={e => setFormData({ ...formData, amountReceived: e.target.value })} /></div>
                            <div className="space-y-2"><label className="text-sm font-medium">Exp. Amount</label><Input type="number" step="0.01" min="0.01" required value={formData.expectedAmount} onChange={e => setFormData({ ...formData, expectedAmount: e.target.value })} /></div>
                        </div>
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
                            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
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
                        ) : incomes.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                                {cursor ? 'No records on this page' : 'No records found'}
                            </TableCell></TableRow>
                        ) : (
                            incomes.map(inc => (
                                <TableRow key={inc.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setShowDetails(inc)}>
                                    <TableCell>{formatDate(inc.incomeDate)}</TableCell>
                                    <TableCell className="font-medium">{inc.reason}</TableCell>
                                    <TableCell className="hidden md:table-cell"><Badge variant="outline">{inc.category?.replace(/_/g, ' ')}</Badge></TableCell>
                                    <TableCell className="text-right font-semibold text-green-600">+{formatCurrency(inc.amountReceived, inc.currency)}</TableCell>
                                    <TableCell className="hidden md:table-cell">
                                        {inc.receipt
                                            ? <button type="button" onClick={(e) => { e.stopPropagation(); openProtectedFile(inc.receipt); }} className="text-blue-600 text-sm flex items-center hover:underline"><FileText className="w-4 h-4 mr-1" /> View</button>
                                            : <span className="text-gray-400 text-sm">N/A</span>}
                                    </TableCell>
                                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                                        <div className="hidden sm:flex justify-end gap-1">
                                            <Button variant="ghost" size="icon" onClick={() => openEditModal(inc)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(inc.id)}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                        <div className="flex sm:hidden justify-end">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-5 w-5" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => setShowDetails(inc)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => openEditModal(inc)}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDelete(inc.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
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
                    {incomes.length > 0 && (
                        <> · showing <span className="font-semibold text-foreground">{incomes.length}</span> record{incomes.length === 1 ? '' : 's'}</>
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