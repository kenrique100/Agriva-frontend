import { useState } from 'react';
import api from '@/services/api';
import { useFields, useCropCatalog } from '@/hooks/useCrops';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CreateCycleDialog({ open, onClose, onSaved }) {
    const { data: fields } = useFields();
    const { data: crops } = useCropCatalog();

    const [form, setForm] = useState({ fieldId: '', cropId: '', plantingDate: '', notes: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            await api.post('/crops/cycles', {
                fieldId: form.fieldId,
                cropId: form.cropId,
                plantingDate: form.plantingDate,
                notes: form.notes || null,
            });
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to start cycle'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle>Start New Crop Cycle</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Select Field</label>
                        <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.fieldId} onChange={e => setForm({ ...form, fieldId: e.target.value })}>
                            <option value="">Choose a field...</option>
                            {fields?.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Select Crop</label>
                        <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.cropId} onChange={e => setForm({ ...form, cropId: e.target.value })}>
                            <option value="">Choose a crop...</option>
                            {crops?.map(c => <option key={c.id} value={c.id}>{c.name} {c.variety ? `(${c.variety})` : ''}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Planting Date</label>
                        <Input type="date" required value={form.plantingDate} onChange={e => setForm({ ...form, plantingDate: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Notes (Optional)</label>
                        <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Any specific instructions..." />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Starting…' : 'Start Cycle'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}