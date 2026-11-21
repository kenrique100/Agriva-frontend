import { useState, useEffect, useRef } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, X, CheckCircle2, AlertCircle, Power, PowerOff,
    MoreHorizontal, Eye,
} from 'lucide-react';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { CURRENCIES } from '@/utils/currencies.js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';

const PAGE_SIZE = 20;

const initialFormState = {
    amount: '', currency: 'XAF', investorName: '', type: '', description: '', investmentDate: '', activate: false,
};

const buildPayload = (formData) => {
    const amount = Number(formData.amount);
    if (!Number.isFinite(amount) || amount <= 0) throw new Error('Amount must be greater than 0.');
    if (!formData.investorName.trim()) throw new Error('Investor name is required.');
    if (!formData.investmentDate) throw new Error('Investment date is required.');

    return {
        amount, currency: formData.currency, investorName: formData.investorName.trim(),
        type: formData.type?.trim() || null, description: formData.description?.trim() || null,
        investmentDate: formData.investmentDate, activate: !!formData.activate,
    };
};

export default function Investments() {
    const [page, setPage] = useState(0);

    const { data: response, loading, refetch } = useFetch(
        `/investments?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );
    const investments = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    const { data: active, refetch: refetchActive } = useFetch('/investments/active');

    const [showModal, setShowModal] = useState(false);
    const [showDetails, setShowDetails] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(initialFormState);
    const [submitting, setSubmitting] = useState(false);
    const [flash, setFlash] = useState(null);
    const flashTimerRef = useRef(null);

    // Single confirm state for both delete and deactivate
    const [confirmAction, setConfirmAction] = useState({ open: false, type: null, id: null });
    const [confirmBusy, setConfirmBusy] = useState(false);

    useEffect(() => {
        if (response && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [response, page, totalPages]);

    useEffect(() => {
        if (!flash) return;
        flashTimerRef.current = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(flashTimerRef.current);
    }, [flash]);

    const refreshAll = () => { refetch(); refetchActive(); };

    const openCreateModal = () => { setEditingId(null); setFormData(initialFormState); setShowModal(true); };

    const openEditModal = (inv) => {
        setEditingId(inv.id);
        setFormData({
            amount: inv.amount,
            currency: inv.currency || 'XAF',
            investorName: inv.investorName,
            type: inv.type || '',
            description: inv.description || '',
            investmentDate: inv.investmentDate,
            activate: inv.active,
        });
        setShowModal(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        let payload;
        try { payload = buildPayload(formData); }
        catch (ve) { setFlash({ type: 'error', text: ve.message }); return; }

        setSubmitting(true);
        try {
            if (editingId) {
                await api.put(`/investments/${editingId}`, payload);
                setFlash({ type: 'success', text: 'Investment updated.' });
            } else {
                await api.post('/investments', payload);
                setFlash({ type: 'success', text: 'Investment created.' });
            }
            setShowModal(false);
            setFormData(initialFormState);
            setEditingId(null);
            refreshAll();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to save investment.') });
        } finally {
            setSubmitting(false);
        }
    };

    const handleActivate = async (id) => {
        try {
            await api.post(`/investments/${id}/activate`);
            setFlash({ type: 'success', text: 'Investment activated.' });
            refreshAll();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to activate.') });
        }
    };

    const askDeactivate = (id) => setConfirmAction({ open: true, type: 'deactivate', id });
    const askDelete = (id) => setConfirmAction({ open: true, type: 'delete', id });

    const runConfirm = async () => {
        const { type, id } = confirmAction;
        if (!type || !id) return;
        setConfirmBusy(true);
        try {
            if (type === 'delete') {
                await api.delete(`/investments/${id}`);
                setFlash({ type: 'success', text: 'Investment deleted.' });
            } else if (type === 'deactivate') {
                await api.post(`/investments/${id}/deactivate`);
                setFlash({ type: 'success', text: 'Investment deactivated.' });
            }
            setConfirmAction({ open: false, type: null, id: null });
            refreshAll();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Action failed.') });
            setConfirmAction({ open: false, type: null, id: null });
        } finally {
            setConfirmBusy(false);
        }
    };

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const isDeleteAction = confirmAction.type === 'delete';
    const confirmTitle = isDeleteAction ? 'Delete Investment' : 'Deactivate Investment';
    const confirmDescription = isDeleteAction
        ? 'Are you sure you want to delete this investment? This action cannot be undone. Investments with linked expenses cannot be deleted.'
        : 'Deactivate this investment? Expenses will no longer be recordable against it until you activate another investment.';
    const confirmLabel = isDeleteAction ? 'Delete' : 'Deactivate';

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Investments</h2>
                <Button onClick={openCreateModal} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto">
                    <Plus className="w-4 h-4 mr-2" /> Add Investment
                </Button>
            </div>

            {flash && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                    {flash.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)} className="text-current/70 hover:text-current"><X className="h-4 w-4" /></button>
                </div>
            )}

            {/* Detail dialog */}
            <Dialog open={!!showDetails} onOpenChange={(open) => !open && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>Investment Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Investor Name</p>
                                <p className="font-medium text-base">{showDetails.investorName}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Date</p>
                                <p className="font-medium">{formatDate(showDetails.investmentDate)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Status</p>
                                <Badge className={showDetails.active ? 'bg-green-600' : 'bg-gray-400'}>
                                    {showDetails.active ? 'ACTIVE' : 'Inactive'}
                                </Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Total Amount</p>
                                <p className="font-semibold text-lg">{formatCurrency(showDetails.amount, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Spent / Remaining</p>
                                <p className="font-medium text-gray-900">
                                    {formatCurrency(showDetails.spentAmount, showDetails.currency)}
                                    {' / '}
                                    <span className={Number(showDetails.remainingAmount) <= 0 ? 'text-red-600' : 'text-green-600'}>
                                        {formatCurrency(showDetails.remainingAmount, showDetails.currency)}
                                    </span>
                                </p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Type</p>
                                <p className="font-medium">{showDetails.type || 'N/A'}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Description</p>
                                <p className="text-gray-700">{showDetails.description || 'No description provided.'}</p>
                            </div>
                            <div className="col-span-2 border-t pt-4 mt-2">
                                <p className="text-muted-foreground text-xs">Added by {showDetails.createdByUsername || 'Unknown'} on {formatDate(showDetails.createdAt)}</p>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {/* Create/edit modal */}
            <Dialog open={showModal} onOpenChange={(open) => { if (!submitting) setShowModal(open); }}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>{editingId ? 'Edit Investment' : 'New Investment'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Amount</label>
                                <Input type="number" step="0.01" min="0.01" required value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Currency</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value })}>
                                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Investor Name</label>
                            <Input type="text" required value={formData.investorName} onChange={e => setFormData({ ...formData, investorName: e.target.value })} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input type="date" required value={formData.investmentDate} onChange={e => setFormData({ ...formData, investmentDate: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Type (optional)</label>
                                <Input type="text" value={formData.type} onChange={e => setFormData({ ...formData, type: e.target.value })} placeholder="e.g. EQUIPMENT" />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Description (optional)</label>
                            <Input type="text" value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        </div>
                        <label className="flex items-center gap-2 text-sm font-medium cursor-pointer">
                            <input type="checkbox" checked={formData.activate} onChange={e => setFormData({ ...formData, activate: e.target.checked })} className="h-4 w-4" />
                            Make this the active investment
                        </label>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="outline" onClick={() => setShowModal(false)} disabled={submitting}>Cancel</Button>
                            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            {/* Table — now using DataTable shared component */}
            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Date</DataTableHead>
                    <DataTableHead>Investor</DataTableHead>
                    <DataTableHead className="hidden md:table-cell">Type</DataTableHead>
                    <DataTableHead align="right" className="hidden sm:table-cell">Amount</DataTableHead>
                    <DataTableHead align="right">Spent / Rem</DataTableHead>
                    <DataTableHead className="hidden md:table-cell">Status</DataTableHead>
                    <DataTableHead align="right">Actions</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {loading && investments.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={7} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                    ) : investments.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={7} className="text-center py-8 text-gray-500">No records found</DataTableCell></DataTableRow>
                    ) : (
                        investments.map(inv => (
                            <DataTableRow key={inv.id} onClick={() => setShowDetails(inv)}>
                                <DataTableCell className="whitespace-nowrap text-gray-500">{formatDate(inv.investmentDate)}</DataTableCell>
                                <DataTableCell className="font-medium text-gray-900">{inv.investorName}</DataTableCell>
                                <DataTableCell className="hidden md:table-cell">
                                    {inv.type ? <Badge variant="outline">{inv.type}</Badge> : '—'}
                                </DataTableCell>
                                <DataTableCell align="right" className="hidden sm:table-cell font-semibold">
                                    {formatCurrency(inv.amount, inv.currency)}
                                </DataTableCell>
                                <DataTableCell align="right">
                                    <div className="text-xs">
                                        <div className="hidden sm:block text-gray-500">Spent: {formatCurrency(inv.spentAmount, inv.currency)}</div>
                                        <div className={Number(inv.remainingAmount) <= 0 ? 'text-red-600 font-bold' : 'text-green-600 font-bold'}>
                                            Rem: {formatCurrency(inv.remainingAmount, inv.currency)}
                                        </div>
                                    </div>
                                </DataTableCell>
                                <DataTableCell className="hidden md:table-cell">
                                    {inv.active ? <Badge className="bg-green-600">ACTIVE</Badge> : <Badge variant="secondary">Inactive</Badge>}
                                </DataTableCell>
                                <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                    <div className="hidden sm:flex justify-end gap-1">
                                        {!inv.active && (
                                            <Button variant="ghost" size="icon" className="text-green-600" onClick={() => handleActivate(inv.id)}>
                                                <Power className="h-4 w-4" />
                                            </Button>
                                        )}
                                        {inv.active && (
                                            <Button variant="ghost" size="icon" className="text-amber-600" onClick={() => askDeactivate(inv.id)}>
                                                <PowerOff className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <Button variant="ghost" size="icon" onClick={() => openEditModal(inv)}><Edit className="h-4 w-4" /></Button>
                                        <Button variant="ghost" size="icon" className="text-red-500" onClick={() => askDelete(inv.id)}><Trash2 className="h-4 w-4" /></Button>
                                    </div>
                                    <div className="flex sm:hidden justify-end">
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-5 w-5" /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => setShowDetails(inv)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                {!inv.active
                                                    ? <DropdownMenuItem onClick={() => handleActivate(inv.id)}><Power className="h-4 w-4 mr-2" /> Activate</DropdownMenuItem>
                                                    : <DropdownMenuItem onClick={() => askDeactivate(inv.id)}><PowerOff className="h-4 w-4 mr-2" /> Deactivate</DropdownMenuItem>
                                                }
                                                <DropdownMenuItem onClick={() => openEditModal(inv)}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => askDelete(inv.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </DataTableCell>
                            </DataTableRow>
                        ))
                    )}
                </DataTableBody>
            </DataTable>

            {/* Full pagination */}
            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={investments.length}
                itemLabel="investment"
            />

            <ConfirmDialog
                open={confirmAction.open}
                onClose={() => !confirmBusy && setConfirmAction({ open: false, type: null, id: null })}
                onConfirm={runConfirm}
                submitting={confirmBusy}
                title={confirmTitle}
                description={confirmDescription}
                buttonLabel={confirmLabel}
            />
        </div>
    );
}