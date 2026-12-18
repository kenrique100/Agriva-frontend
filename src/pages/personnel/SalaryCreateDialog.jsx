import { useState } from 'react';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { useActiveInvestment } from '@/hooks/useSalaries';
import { extractErrorMessage, formatCurrency } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertTriangle, Wallet } from "lucide-react";

export default function SalaryCreateDialog({ open, onClose, onSaved }) {
    const { data: personnelPage } = useFetch('/personnel?size=100');
    const { data: activeInvestment } = useActiveInvestment();
    const personnel = personnelPage?.content || [];
    const hasActive = !!activeInvestment?.id;
    const remaining = Number(activeInvestment?.conversionAvailable === true && activeInvestment?.convertedRemaining != null ? activeInvestment.convertedRemaining : (activeInvestment?.remaining ?? activeInvestment?.remainingAmount ?? 0));

    const [form, setForm] = useState({ personnelId: '', amount: '', paymentDate: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!hasActive) { setError('No active investment activate one first.'); return; }
        setSubmitting(true);
        setError('');
        try {
            await api.post('/salaries', {
                personnelId: form.personnelId,
                amount: parseFloat(form.amount),
                paymentDate: form.paymentDate,
            });
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create salary'));
        } finally {
            setSubmitting(false);
        }
    };

    const overBudget = form.amount && Number(form.amount) > remaining;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle>Pay Salary</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {!hasActive ? (
                        <div className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                            <AlertTriangle className="inline h-4 w-4 mr-1" />
                            No active investment. Activate one in <strong>Investments</strong> before paying salaries.
                        </div>
                    ) : (
                        <div className="rounded border border-green-200 bg-green-50 p-3 text-sm text-green-900">
                            <Wallet className="inline h-4 w-4 mr-1" />
                            Active investment: <strong>{activeInvestment.investorName}</strong>. Remaining:
                            {' '}<strong>{formatCurrency(remaining, activeInvestment.conversionAvailable === true ? (activeInvestment.displayCurrency || 'XAF') : (activeInvestment.currency || 'XAF'))}</strong>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Personnel</label>
                        <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.personnelId} onChange={e => setForm({ ...form, personnelId: e.target.value })}>
                            <option value="">Select personnel…</option>
                            {personnel.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.department?.replace(/_/g, ' ') || '—'})</option>
                            ))}
                        </select>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Amount</label>
                            <Input type="number" step="0.01" min="0.01" required value={form.amount}
                                   onChange={e => setForm({ ...form, amount: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Payment Date</label>
                            <Input type="date" required value={form.paymentDate}
                                   onChange={e => setForm({ ...form, paymentDate: e.target.value })} />
                        </div>
                    </div>

                    {overBudget && <p className="text-xs text-amber-600 font-medium">Amount exceeds remaining investment balance.</p>}
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting || !hasActive || overBudget}>
                            {submitting ? 'Processing…' : 'Pay Salary'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}