import { useEffect, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Waves } from 'lucide-react';

const initialForm = {
    name: '',
    location: '',
    surfaceAreaM2: '',
    depthM: '',
};

export default function CreatePondDialog({ open, pond = null, onClose, onSaved }) {
    const isEdit = !!pond;

    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (isEdit && pond) {
                setForm({
                    name: pond.name || '',
                    location: pond.location || '',
                    surfaceAreaM2: pond.surfaceAreaM2 ?? '',
                    depthM: pond.depthM ?? '',
                });
            } else {
                setForm(initialForm);
            }
            setError('');
        }
    }, [open, isEdit, pond]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.name.trim()) { setError('Pond name is required.'); return; }
        if (form.name.trim().length > 100) { setError('Pond name must be at most 100 characters.'); return; }
        if (form.location && form.location.length > 255) {
            setError('Location must be at most 255 characters.'); return;
        }
        if (form.surfaceAreaM2 !== '' && Number(form.surfaceAreaM2) <= 0) {
            setError('Surface area must be greater than 0.'); return;
        }
        if (form.depthM !== '' && Number(form.depthM) <= 0) {
            setError('Depth must be greater than 0.'); return;
        }

        const payload = {
            name: form.name.trim(),
            location: form.location.trim() || null,
            surfaceAreaM2: form.surfaceAreaM2 === '' ? null : Number(form.surfaceAreaM2),
            depthM: form.depthM === '' ? null : Number(form.depthM),
        };

        setSubmitting(true);
        try {
            const res = isEdit
                ? await api.put(`/fishery/ponds/${pond.id}`, payload)
                : await api.post('/fishery/ponds', payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err,
                isEdit ? 'Failed to update pond.' : 'Failed to create pond.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Waves className="h-5 w-5 text-blue-600" />
                        {isEdit ? 'Edit Pond' : 'New Pond'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Pond Name</label>
                        <Input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="e.g. North Pond"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Names must be unique per farm (case-insensitive).
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Location <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <Input
                            type="text"
                            maxLength={255}
                            placeholder="e.g. Sector A — behind the barn"
                            value={form.location}
                            onChange={(e) => setForm({ ...form, location: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Surface Area (m²) <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="number"
                                step="any"
                                min="0.01"
                                placeholder="e.g. 120"
                                value={form.surfaceAreaM2}
                                onChange={(e) => setForm({ ...form, surfaceAreaM2: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Depth (m) <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="number"
                                step="any"
                                min="0.01"
                                placeholder="e.g. 1.5"
                                value={form.depthM}
                                onChange={(e) => setForm({ ...form, depthM: e.target.value })}
                            />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting
                                ? (isEdit ? 'Saving…' : 'Creating…')
                                : (isEdit ? 'Save Changes' : 'Create Pond')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}