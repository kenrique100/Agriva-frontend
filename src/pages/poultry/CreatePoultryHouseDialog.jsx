import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Home } from 'lucide-react';

const initialForm = {
    name: '',
    location: '',
    capacity: '',
};

export default function CreatePoultryHouseDialog({ open, house = null, onClose, onSaved }) {
    const isEdit = !!house;

    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (isEdit && house) {
                setForm({
                    name: house.name || '',
                    location: house.location || '',
                    capacity: house.capacity ?? '',
                });
            } else {
                setForm(initialForm);
            }
            setError('');
        }
    }, [open, isEdit, house]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.name.trim()) { setError('House name is required.'); return; }
        if (form.name.trim().length > 100) { setError('House name must be at most 100 characters.'); return; }
        if (form.location && form.location.length > 255) {
            setError('Location must be at most 255 characters.'); return;
        }
        if (form.capacity !== '') {
            const cap = Number(form.capacity);
            if (!Number.isInteger(cap) || cap <= 0) {
                setError('Capacity must be a positive whole number.'); return;
            }
        }

        const payload = {
            name: form.name.trim(),
            location: form.location.trim() || null,
            capacity: form.capacity === '' ? null : Number(form.capacity),
        };

        setSubmitting(true);
        try {
            const res = isEdit
                ? await api.put(`/poultry/houses/${house.id}`, payload)
                : await api.post('/poultry/houses', payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err,
                isEdit ? 'Failed to update house.' : 'Failed to create house.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Home className="h-5 w-5 text-orange-600" />
                        {isEdit ? 'Edit Poultry House' : 'New Poultry House'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">House Name</label>
                        <Input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="e.g. House A — Broilers"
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
                            placeholder="e.g. North Yard, Block 2"
                            value={form.location}
                            onChange={(e) => setForm({ ...form, location: e.target.value })}
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Capacity (birds) <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <Input
                            type="number"
                            step="1"
                            min="1"
                            placeholder="e.g. 5000"
                            value={form.capacity}
                            onChange={(e) => setForm({ ...form, capacity: e.target.value })}
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Advisory — the backend does not currently enforce a cap on batch size.
                        </p>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting
                                ? (isEdit ? 'Saving…' : 'Creating…')
                                : (isEdit ? 'Save Changes' : 'Create House')}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}