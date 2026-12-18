import { useState, useEffect, useRef } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, X, CheckCircle2, AlertCircle, Power, PowerOff,
    MoreHorizontal, Eye, Search, Filter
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

const PAGE_SIZE = 10;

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
    const [activeFilter, setActiveFilter] = useState('ALL');

    const { data: response, loading, refetch } = useFetch(
        `/investments?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );

    const { data: dashboard } = useFetch('/dashboard/farm');
    const totals = dashboard?.farm || {};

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

    const filteredInvestments = investments.filter(inv => {
        if (activeFilter === 'ACTIVE') return inv.active;
        if (activeFilter === 'INACTIVE') return !inv.active;
        return true;
    });

    const totalInvested = totals.conversionAvailable === false ? null : Number(totals.convertedTotalInvestment ?? totals.totalInvestment ?? 0);
    const displayCurrency = totals.displayCurrency || active?.displayCurrency || 'XAF';
    const activeCapital = Number(active?.conversionAvailable === true && active?.convertedAmount != null ? active.convertedAmount : active?.amount || 0);
    const spent = Number(active?.conversionAvailable === true && active?.convertedSpent != null ? active.convertedSpent : active?.spent ?? active?.spentAmount ?? 0);
    const remaining = Number(active?.conversionAvailable === true && active?.convertedRemaining != null ? active.convertedRemaining : active?.remaining ?? active?.remainingAmount ?? 0);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Investments</h1>
                    <p className="text-sm text-gray-500 mt-1">Capital put into the farm and how much has been spent.</p>
                </div>
                <div className="flex items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input placeholder="Search..." className="pl-9 bg-white" />
                    </div>
                    <Button onClick={openCreateModal} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                        <Plus className="w-4 h-4 mr-2" /> Add investment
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total invested</p>
                    <h3 className="text-2xl font-bold text-gray-900">{(totalInvested == null ? '—' : formatCurrency(totalInvested, displayCurrency))}</h3>
                    <p className="text-xs text-gray-400 mt-1">{totals.totalInvestments || 0} investments all time</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Active capital</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(activeCapital, active?.conversionAvailable === true ? displayCurrency : (active?.currency || 'XAF'))}</h3>
                    <p className="text-xs text-emerald-600 mt-1">{active ? '1 active in use' : 'No active investment'}</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Spent</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(spent, active?.conversionAvailable === true ? displayCurrency : (active?.currency || 'XAF'))}</h3>
                    <p className="text-xs text-gray-400 mt-1">{activeCapital > 0 ? Math.round((spent / activeCapital) * 100) : 0}% used of active</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Remaining</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(remaining, active?.conversionAvailable === true ? displayCurrency : (active?.currency || 'XAF'))}</h3>
                    <p className="text-xs text-emerald-600 mt-1">available to spend</p>
                </div>
            </div>

            {active && (
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-gray-900">Active investments</h2>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6 relative overflow-hidden">
                            <div className="flex justify-between items-start mb-5">
                                <div>
                                    <h4 className="font-bold text-gray-900 text-lg">{active.description || 'Investment'}</h4>
                                    <p className="text-sm text-gray-500 mt-1">Investor: {active.investorName}</p>
                                </div>
                                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 px-3 py-1">Active</Badge>
                            </div>
                            <div className="grid grid-cols-3 gap-4 mb-5">
                                <div className="min-w-0">
                                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">Invested</p>
                                    <p className="text-sm font-bold text-gray-900 truncate" title={formatCurrency(active.conversionAvailable === true && active.convertedAmount != null ? active.convertedAmount : active.amount, active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}>
                                        {formatCurrency(active.conversionAvailable === true && active.convertedAmount != null ? active.convertedAmount : active.amount, active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}
                                    </p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">Spent</p>
                                    <p className="text-sm font-bold text-gray-900 truncate" title={formatCurrency(active.conversionAvailable === true && active.convertedSpent != null ? active.convertedSpent : (active.spent ?? active.spentAmount), active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}>
                                        {formatCurrency(active.conversionAvailable === true && active.convertedSpent != null ? active.convertedSpent : (active.spent ?? active.spentAmount), active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}
                                    </p>
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] text-gray-400 uppercase font-bold tracking-wider mb-1">Remaining</p>
                                    <p className="text-sm font-bold text-gray-900 truncate" title={formatCurrency(active.conversionAvailable === true && active.convertedRemaining != null ? active.convertedRemaining : (active.remaining ?? active.remainingAmount), active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}>
                                        {formatCurrency(active.conversionAvailable === true && active.convertedRemaining != null ? active.convertedRemaining : (active.remaining ?? active.remainingAmount), active.conversionAvailable === true ? (active.displayCurrency || active.currency) : active.currency)}
                                    </p>
                                </div>
                            </div>
                            <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                                <div
                                    className="bg-emerald-500 h-full rounded-full"
                                    style={{ width: `${Math.min(100, (Number(active.spent ?? active.spentAmount) / Number(active.amount)) * 100)}%` }}
                                />
                            </div>
                            <p className="text-xs font-semibold text-gray-500 mt-2 text-right">{Math.round((Number(active.spent ?? active.spentAmount) / Number(active.amount)) * 100)}%</p>
                        </div>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 bg-gray-50/50">
                    <h3 className="font-bold text-gray-900">All investments</h3>
                    <div className="flex items-center gap-2">
                        <div className="flex bg-gray-100 p-1 rounded-lg">
                            {['ALL', 'ACTIVE', 'INACTIVE'].map(f => (
                                <button
                                    key={f}
                                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${activeFilter === f ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
                                    onClick={() => setActiveFilter(f)}
                                >
                                    {f === 'ALL' ? 'All' : f === 'ACTIVE' ? 'Active' : 'Inactive'}
                                </button>
                            ))}
                        </div>
                        <Button variant="outline" size="sm" className="h-8 text-xs bg-white">
                            <Filter className="h-3 w-3 mr-2" /> Filter
                        </Button>
                    </div>
                </div>

                <DataTable>
                    <DataTableHeader>
                        <DataTableHead>Investment</DataTableHead>
                        <DataTableHead>Investor</DataTableHead>
                        <DataTableHead align="right">Amount</DataTableHead>
                        <DataTableHead align="right">Remaining</DataTableHead>
                        <DataTableHead>Status</DataTableHead>
                        <DataTableHead align="right"></DataTableHead>
                    </DataTableHeader>
                    <DataTableBody>
                        {loading && investments.length === 0 ? (
                            <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                        ) : filteredInvestments.length === 0 ? (
                            <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">No records found</DataTableCell></DataTableRow>
                        ) : (
                            filteredInvestments.map(inv => (
                                <DataTableRow key={inv.id} onClick={() => setShowDetails(inv)} className="cursor-pointer hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{inv.description || 'Investment'}</div>
                                        <div className="text-xs text-gray-500 mt-1">{inv.type || 'General'} · {formatDate(inv.investmentDate)}</div>
                                    </DataTableCell>
                                    <DataTableCell className="text-gray-600">{inv.investorName}</DataTableCell>
                                    <DataTableCell align="right" className="font-semibold text-gray-900">
                                        {formatCurrency(inv.conversionAvailable === true && inv.convertedAmount != null ? inv.convertedAmount : inv.amount, inv.conversionAvailable === true ? (inv.displayCurrency || inv.currency) : inv.currency)}
                                    </DataTableCell>
                                    <DataTableCell align="right" className={Number((inv.remaining ?? inv.remainingAmount)) <= 0 ? 'text-red-600 font-bold' : 'text-gray-600'}>
                                        {formatCurrency(inv.conversionAvailable === true && inv.convertedRemaining != null ? inv.convertedRemaining : (inv.remaining ?? inv.remainingAmount), inv.conversionAvailable === true ? (inv.displayCurrency || inv.currency) : inv.currency)}
                                    </DataTableCell>
                                    <DataTableCell>
                                        {inv.active ? (
                                            <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Active</Badge>
                                        ) : (
                                            <Badge variant="secondary" className="text-gray-500 bg-gray-100">Inactive</Badge>
                                        )}
                                    </DataTableCell>
                                    <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4 text-gray-400" /></Button></DropdownMenuTrigger>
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
                                    </DataTableCell>
                                </DataTableRow>
                            ))
                        )}
                    </DataTableBody>
                </DataTable>
            </div>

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
                                <p className="font-semibold text-lg">{formatCurrency(showDetails.conversionAvailable === true && showDetails.convertedAmount != null ? showDetails.convertedAmount : showDetails.amount, showDetails.conversionAvailable === true ? (showDetails.displayCurrency || showDetails.currency) : showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Spent / Remaining</p>
                                <p className="font-medium text-gray-900">
                                    {formatCurrency(showDetails.conversionAvailable === true && showDetails.convertedSpent != null ? showDetails.convertedSpent : (showDetails.spent ?? showDetails.spentAmount), showDetails.conversionAvailable === true ? (showDetails.displayCurrency || showDetails.currency) : showDetails.currency)}
                                    {' / '}
                                    <span className={Number((showDetails.remaining ?? showDetails.remainingAmount)) <= 0 ? 'text-red-600' : 'text-green-600'}>
                                        {formatCurrency(showDetails.conversionAvailable === true && showDetails.convertedRemaining != null ? showDetails.convertedRemaining : (showDetails.remaining ?? showDetails.remainingAmount), showDetails.conversionAvailable === true ? (showDetails.displayCurrency || showDetails.currency) : showDetails.currency)}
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

            <ConfirmDialog
                open={confirmAction.open}
                onClose={() => !confirmBusy && setConfirmAction({ open: false, type: null, id: null })}
                onConfirm={runConfirm}
                submitting={confirmBusy}
                title={confirmAction.type === 'delete' ? 'Delete Investment' : 'Deactivate Investment'}
                description={confirmAction.type === 'delete' ? 'Are you sure you want to delete this investment? This action cannot be undone.' : 'Deactivate this investment? Expenses will no longer be recordable against it.'}
                buttonLabel={confirmAction.type === 'delete' ? 'Delete' : 'Deactivate'}
            />
        </div>
    );
}