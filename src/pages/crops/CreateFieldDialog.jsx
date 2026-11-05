import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { SOIL_TYPES } from '@/utils/soilTypes';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function CreateFieldDialog({ open, onClose, onSaved, field }) {
    const [form, setForm] = useState({ name: '', sizeHectares: '', soilType: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (field) {
                setForm({
                    name: field.name,
                    sizeHectares: field.sizeHectares || '',
                    soilType: field.soilType || '',
                });
            } else {
                setForm({ name: '', sizeHectares: '', soilType: '' });
            }
            setError('');
        }
    }, [open, field]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                name: form.name,
                sizeHectares: form.sizeHectares ? parseFloat(form.sizeHectares) : null,
                soilType: form.soilType || null,
            };

            if (field) {
                await api.put(`/crops/fields/${field.id}`, payload);
            } else {
                await api.post('/crops/fields', payload);
            }
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, `Failed to ${field ? 'update' : 'create'} field`));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>{field ? 'Edit Field' : 'Add New Field'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Field Name</label>
                        <Input required value={form.name}
                               onChange={e => setForm({ ...form, name: e.target.value })}
                               placeholder="e.g. North Plot" />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Size (Hectares)</label>
                        <Input type="number" step="0.01"
                               value={form.sizeHectares}
                               onChange={e => setForm({ ...form, sizeHectares: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Soil Type</label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={form.soilType}
                            onChange={e => setForm({ ...form, soilType: e.target.value })}
                        >
                            <option value="">— Select soil type —</option>
                            {SOIL_TYPES.map(s => (
                                <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                        </select>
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