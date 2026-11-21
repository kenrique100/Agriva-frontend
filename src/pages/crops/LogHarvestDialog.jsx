import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function LogHarvestDialog({ open, onClose, cycleId, onSaved, harvest }) {
    const [form, setForm] = useState({ harvestDate: new Date().toISOString().split('T')[0], quantity: '', unit: 'KG', qualityGrade: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (harvest) {
                setForm({
                    harvestDate: harvest.harvestDate,
                    quantity: harvest.quantity,
                    unit: harvest.unit,
                    qualityGrade: harvest.qualityGrade || '',
                });
            } else {
                setForm({ harvestDate: new Date().toISOString().split('T')[0], quantity: '', unit: 'KG', qualityGrade: '' });
            }
            setError('');
        }
    }, [open, harvest]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                harvestDate: form.harvestDate,
                quantity: parseFloat(form.quantity),
                unit: form.unit,
                qualityGrade: form.qualityGrade || null,
            };

            if (harvest) {
                await api.put(`/crops/cycles/${cycleId}/harvests/${harvest.id}`, payload);
            } else {
                // FIX: Changed from /harvest to /harvests to match the GET/DELETE endpoints
                await api.post(`/crops/cycles/${cycleId}/harvests`, payload);
            }
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, `Failed to ${harvest ? 'update' : 'log'} harvest`));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>{harvest ? 'Edit Harvest' : 'Record Harvest'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Harvest Date</label>
                        <Input type="date" required value={form.harvestDate} onChange={e => setForm({ ...form, harvestDate: e.target.value })} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Quantity</label>
                            <Input type="number" step="0.01" required value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Unit</label>
                            <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })}>
                                <option value="KG">KG</option>
                                <option value="TON">TON</option>
                                <option value="BAG">BAG</option>
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Quality Grade (Optional)</label>
                        <Input value={form.qualityGrade} onChange={e => setForm({ ...form, qualityGrade: e.target.value })} placeholder="e.g. Grade A" />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}