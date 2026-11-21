import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle } from 'lucide-react';

const CATEGORIES = ["SEEDS", "FERTILIZERS", "PESTICIDES", "ANIMAL_FEED", "LABOR_WAGES", "TRANSPORT", "UTILITIES", "EQUIPMENT_MAINTENANCE", "MISCELLANEOUS"];

export default function CreateExpenseDialog({ open, onClose, onSaved }) {
    const [form, setForm] = useState({
        reason: '',
        expenseDate: new Date().toISOString().split('T')[0],
        category: 'MISCELLANEOUS',
        expectedAmount: '',
        amountPaid: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setForm({
                reason: '',
                expenseDate: new Date().toISOString().split('T')[0],
                category: 'MISCELLANEOUS',
                expectedAmount: '',
                amountPaid: '',
            });
            setError('');
        }
    }, [open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');

        const payload = {
            reason: form.reason,
            expenseDate: form.expenseDate,
            category: form.category,
            expectedAmount: Number(form.expectedAmount),
            amountPaid: Number(form.amountPaid),
            qtyPurchased: 1, // Defaulting to 1 for now
            currency: 'XAF', // Defaulting to XAF
        };

        try {
            await api.post('/expenses', payload);
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to record expense.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader>
                    <DialogTitle>Add expense</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-sm text-red-600 bg-red-50 p-3 rounded-lg flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /> {error}
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Reason *</label>
                        <Input required value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} placeholder="e.g. Irrigation equipment maintenance" />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Expense date *</label>
                            <Input type="date" required value={form.expenseDate} onChange={e => setForm({ ...form, expenseDate: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Category *</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>
                                {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                            </select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Expected amount *</label>
                            <Input type="number" step="0.01" required value={form.expectedAmount} onChange={e => setForm({ ...form, expectedAmount: e.target.value })} placeholder="0.00" />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Amount paid *</label>
                            <Input type="number" step="0.01" required value={form.amountPaid} onChange={e => setForm({ ...form, amountPaid: e.target.value })} placeholder="0.00" />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" variant="accent" disabled={submitting}>{submitting ? 'Saving...' : 'Add expense'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}