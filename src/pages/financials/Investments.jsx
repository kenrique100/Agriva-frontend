import { useEffect, useRef, useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, CheckCircle2, AlertCircle, X, Power, PowerOff, Wallet,
    MoreHorizontal, Eye
} from 'lucide-react';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { CURRENCIES } from '@/utils/currencies.js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

const initialFormState = {
    amount: '', currency: 'XAF', investorName: '', type: '', description: '', investmentDate: '', activate: false,
};

const extractErrorMessage = (err, fallback) => {
    const data = err?.response?.data;
    if (!data) return err?.message || fallback;
    if (typeof data === 'string') return data;
    if (typeof data.message === 'string' && data.message.trim()) return data.message;
    if (typeof data === 'object' && !Array.isArray(data)) {
        const parts = Object.entries(data).filter(([k, v]) => typeof v === 'string' && !['path', 'status', 'timestamp'].includes(k)).map(([k, v]) => `${k}: ${v}`);
        if (parts.length) return parts.join(', ');
    }
    return fallback;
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
    const { data: response, loading, refetch } = useFetch('/investments');
    const investments = response?.content || [];
    const { data: active, refetch: refetchActive } = useFetch('/investments/active');

    const [showModal, setShowModal] = useState(false);
    const [showDetails, setShowDetails] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(initialFormState);
    const [submitting, setSubmitting] = useState(false);
    const [flash, setFlash] = useState(null);
    const flashTimerRef = useRef(null);

    useEffect(() => { if (!flash) return; flashTimerRef.current = setTimeout(() => setFlash(null), 5000); return () => clearTimeout(flashTimerRef.current); }, [flash]);

    const openCreateModal = () => { setEditingId(null); setFormData(initialFormState); setShowModal(true); };

    const openEditModal = (inv) => {
        setEditingId(inv.id);
        setFormData({ amount: inv.amount, currency: inv.currency || 'XAF', investorName: inv.investorName, type: inv.type || '', description: inv.description || '', investmentDate: inv.investmentDate, activate: inv.active });
        setShowModal(true);
    };

    const refreshAll = () => { refetch(); refetchActive(); };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        let payload;
        try { payload = buildPayload(formData); } catch (ve) { setFlash({ type: 'error', text: ve.message }); return; }

        setSubmitting(true);
        try {
            if (editingId) {
                await api.put(`/investments/${editingId}`, payload);
                setFlash({ type: 'success', text: 'Investment updated.' });
            } else {
                await api.post('/investments', payload);
                setFlash({ type: 'success', text: 'Investment created.' });
            }
            setShowModal(false); setFormData(initialFormState); setEditingId(null); refreshAll();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to save investment.') });
        } finally { setSubmitting(false); }
    };

    const handleActivate = async (id) => {
        try { await api.post(`/investments/${id}/activate`); setFlash({ type: 'success', text: 'Activated.' }); refreshAll(); } catch (err) { setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed.') }); }
    };

    const handleDeactivate = async (id) => {
        if (!window.confirm('Deactivate this investment?')) return;
        try { await api.post(`/investments/${id}/deactivate`); setFlash({ type: 'success', text: 'Deactivated.' }); refreshAll(); } catch (err) { setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed.') }); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Delete this investment?')) return;
        try { await api.delete(`/investments/${id}`); setFlash({ type: 'success', text: 'Deleted.' }); refreshAll(); } catch (err) { setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed.') }); }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Investments</h2>
                <Button onClick={openCreateModal} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto"><Plus className="w-4 h-4 mr-2" /> Add Investment</Button>
            </div>

            {flash && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                    {flash.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)} className="text-current/70 hover:text-current"><X className="h-4 w-4" /></button>
                </div>
            )}

            {/* View Details Dialog */}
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
                                <Badge className={showDetails.active ? 'bg-green-600' : 'bg-gray-400'}>{showDetails.active ? 'ACTIVE' : 'Inactive'}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Total Amount</p>
                                <p className="font-semibold text-lg">{formatCurrency(showDetails.amount, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Spent / Remaining</p>
                                <p className="font-medium text-gray-900">{formatCurrency(showDetails.spentAmount, showDetails.currency)} / <span className={Number(showDetails.remainingAmount) <= 0 ? 'text-red-600' : 'text-green-600'}>{formatCurrency(showDetails.remainingAmount, showDetails.currency)}</span></p>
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

            {/* Form Modal */}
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

            {/* Table */}
            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Date</TableHead>
                            <TableHead>Investor</TableHead>
                            <TableHead className="hidden md:table-cell">Type</TableHead>
                            <TableHead className="text-right hidden sm:table-cell">Amount</TableHead>
                            <TableHead className="text-right">Spent / Rem</TableHead>
                            <TableHead className="hidden md:table-cell">Status</TableHead>
                            <TableHead className="text-right w-[60px]">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : investments.length === 0 ? (
                            <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No records found</TableCell></TableRow>
                        ) : (
                            investments.map(inv => (
                                <TableRow key={inv.id} className="cursor-pointer hover:bg-gray-50" onClick={() => setShowDetails(inv)}>
                                    <TableCell>{formatDate(inv.investmentDate)}</TableCell>
                                    <TableCell className="font-medium">{inv.investorName}</TableCell>
                                    <TableCell className="hidden md:table-cell">{inv.type ? <Badge variant="outline">{inv.type}</Badge> : '-'}</TableCell>
                                    <TableCell className="text-right font-semibold hidden sm:table-cell">{formatCurrency(inv.amount, inv.currency)}</TableCell>
                                    <TableCell className="text-right">
                                        <div className="text-xs">
                                            <div className="hidden sm:block">Spent: {formatCurrency(inv.spentAmount, inv.currency)}</div>
                                            <div className={Number(inv.remainingAmount) <= 0 ? 'text-red-600 font-bold' : 'text-green-600 font-bold'}>Rem: {formatCurrency(inv.remainingAmount, inv.currency)}</div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="hidden md:table-cell">{inv.active ? <Badge className="bg-green-600">ACTIVE</Badge> : <Badge variant="secondary">Inactive</Badge>}</TableCell>
                                    <TableCell className="text-right" onClick={e => e.stopPropagation()}>
                                        <div className="hidden sm:flex justify-end gap-1">
                                            {!inv.active && <Button variant="ghost" size="icon" className="text-green-600" onClick={() => handleActivate(inv.id)}><Power className="h-4 w-4" /></Button>}
                                            {inv.active && <Button variant="ghost" size="icon" className="text-amber-600" onClick={() => handleDeactivate(inv.id)}><PowerOff className="h-4 w-4" /></Button>}
                                            <Button variant="ghost" size="icon" onClick={() => openEditModal(inv)}><Edit className="h-4 w-4" /></Button>
                                            <Button variant="ghost" size="icon" className="text-red-500" onClick={() => handleDelete(inv.id)}><Trash2 className="h-4 w-4" /></Button>
                                        </div>
                                        <div className="flex sm:hidden justify-end">
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-5 w-5" /></Button></DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => setShowDetails(inv)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                    {!inv.active ? (
                                                        <DropdownMenuItem onClick={() => handleActivate(inv.id)}><Power className="h-4 w-4 mr-2" /> Activate</DropdownMenuItem>
                                                    ) : (
                                                        <DropdownMenuItem onClick={() => handleDeactivate(inv.id)}><PowerOff className="h-4 w-4 mr-2" /> Deactivate</DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuItem onClick={() => openEditModal(inv)}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                    <DropdownMenuItem onClick={() => handleDelete(inv.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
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
        </div>
    );
}