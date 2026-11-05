import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CreateCropDialog({ open, onClose, onSaved, crop }) {
    const [form, setForm] = useState({ name: '', variety: '', expectedDaysToHarvest: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (crop) {
                setForm({
                    name: crop.name,
                    variety: crop.variety || '',
                    expectedDaysToHarvest: crop.expectedDaysToHarvest || '',
                });
            } else {
                setForm({ name: '', variety: '', expectedDaysToHarvest: '' });
            }
            setError('');
        }
    }, [open, crop]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                name: form.name,
                variety: form.variety || null,
                expectedDaysToHarvest: form.expectedDaysToHarvest ? parseInt(form.expectedDaysToHarvest) : null,
            };

            if (crop) {
                await api.put(`/crops/catalog/${crop.id}`, payload);
            } else {
                await api.post('/crops/catalog', payload);
            }
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, `Failed to ${crop ? 'update' : 'create'} crop`));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>{crop ? 'Edit Crop' : 'Add Crop to Catalog'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Crop Name</label>
                        <Input required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Maize" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Variety (Optional)</label>
                        <Input value={form.variety} onChange={e => setForm({ ...form, variety: e.target.value })} placeholder="e.g. Hybrid 123" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Expected Days to Harvest</label>
                        <Input type="number" value={form.expectedDaysToHarvest} onChange={e => setForm({ ...form, expectedDaysToHarvest: e.target.value })} placeholder="e.g. 90" />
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