import { useEffect, useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import { Plus, Edit, Trash2, Power, PowerOff, Eye, Wallet } from 'lucide-react';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { CURRENCIES } from '@/utils/currencies.js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import ConfirmDialog from '@/components/ui/confirm-dialog';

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
    const { data: response, loading, refetch } = useFetch('/investments');
    const investments = response?.content || [];
    const { data: active, refetch: refetchActive } = useFetch('/investments/active');

    const [showModal, setShowModal] = useState(false);
    const [showDetails, setShowDetails] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [formData, setFormData] = useState(initialFormState);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');

    // Confirm Dialog States
    const [deactivatingId, setDeactivatingId] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [actionBusy, setActionBusy] = useState(false);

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
        try { payload = buildPayload(formData); } catch (ve) { setError(ve.message); return; }

        setSubmitting(true);
        setError('');
        try {
            if (editingId) {
                await api.put(`/investments/${editingId}`, payload);
            } else {
                await api.post('/investments', payload);
            }
            setShowModal(false); setFormData(initialFormState); setEditingId(null); refreshAll();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to save investment.'));
        } finally { setSubmitting(false); }
    };

    const handleActivate = async (id) => {
        try { await api.post(`/investments/${id}/activate`); refreshAll(); } catch (err) { alert(extractErrorMessage(err, 'Failed.')); }
    };

    const confirmDeactivate = async () => {
        setActionBusy(true);
        try {
            await api.post(`/investments/${deactivatingId}/deactivate`);
            setDeactivatingId(null);
            refreshAll();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed.'));
        } finally {
            setActionBusy(false);
        }
    };

    const confirmDelete = async () => {
        setActionBusy(true);
        try {
            await api.delete(`/investments/${deletingId}`);
            setDeletingId(null);
            refreshAll();
        } catch (err) {
            alert(extractErrorMessage(err, 'Failed.'));
        } finally {
            setActionBusy(false);
        }
    };

    return (
        <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold tracking-tight">Investments</h2>
                <Button onClick={openCreateModal} className="bg-primary-800 hover:bg-primary-900 w-full sm:w-auto"><Plus className="w-4 h-4 mr-2" /> Add Investment</Button>
            </div>

            {/* Form Modal */}
            <Dialog open={showModal} onOpenChange={(open) => { if (!submitting) setShowModal(open); }}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>{editingId ? 'Edit Investment' : 'New Investment'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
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
            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Date</DataTableHead>
                    <DataTableHead>Investor</DataTableHead>
                    <DataTableHead align="right">Amount</DataTableHead>
                    <DataTableHead align="right">Remaining</DataTableHead>
                    <DataTableHead>Status</DataTableHead>
                    <DataTableHead align="right">Actions</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {loading ? (
                        <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                    ) : investments.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">No investments found</DataTableCell></DataTableRow>
                    ) : investments.map(inv => (
                        <DataTableRow key={inv.id}>
                            <DataTableCell>{formatDate(inv.investmentDate)}</DataTableCell>
                            <DataTableCell className="font-medium text-gray-900">{inv.investorName}</DataTableCell>
                            <DataTableCell align="right" className="font-semibold">{formatCurrency(inv.amount, inv.currency)}</DataTableCell>
                            <DataTableCell align="right" className={`font-bold ${Number(inv.remainingAmount) <= 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                                {formatCurrency(inv.remainingAmount, inv.currency)}
                            </DataTableCell>
                            <DataTableCell>
                                <span className={`px-2 py-1 rounded-md text-xs font-semibold ${inv.active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'}`}>
                                    {inv.active ? 'ACTIVE' : 'Inactive'}
                                </span>
                            </DataTableCell>
                            <DataTableCell align="right">
                                <div className="flex justify-end gap-1">
                                    {!inv.active && <Button variant="ghost" size="icon" className="text-emerald-600" onClick={() => handleActivate(inv.id)}><Power className="h-4 w-4" /></Button>}
                                    {inv.active && <Button variant="ghost" size="icon" className="text-amber-600" onClick={() => setDeactivatingId(inv.id)}><PowerOff className="h-4 w-4" /></Button>}
                                    <Button variant="ghost" size="icon" onClick={() => openEditModal(inv)}><Edit className="h-4 w-4" /></Button>
                                    <Button variant="ghost" size="icon" className="text-red-500" onClick={() => setDeletingId(inv.id)}><Trash2 className="h-4 w-4" /></Button>
                                </div>
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            {/* Confirm Dialogs */}
            <ConfirmDialog
                open={!!deactivatingId}
                onClose={() => !actionBusy && setDeactivatingId(null)}
                onConfirm={confirmDeactivate}
                submitting={actionBusy}
                title="Deactivate Investment"
                description="Are you sure you want to deactivate this investment? You will not be able to record expenses against it until you activate another one."
                buttonLabel="Deactivate"
                destructive={false}
            />
            <ConfirmDialog
                open={!!deletingId}
                onClose={() => !actionBusy && setDeletingId(null)}
                onConfirm={confirmDelete}
                submitting={actionBusy}
                title="Delete Investment"
                description="Are you sure you want to delete this investment? This action cannot be undone."
                buttonLabel="Delete"
            />
        </div>
    );
}