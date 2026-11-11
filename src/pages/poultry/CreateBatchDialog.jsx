import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Egg } from 'lucide-react';

const SPECIES_OPTIONS = [
    { value: 'BROILER',  label: 'Broiler — meat production' },
    { value: 'LAYER',    label: 'Layer — egg production' },
    { value: 'COCKEREL', label: 'Cockerel — young rooster' },
    { value: 'TURKEY',   label: 'Turkey' },
    { value: 'DUCK',     label: 'Duck — meat & eggs' },
    { value: 'OTHER',    label: 'Other' },
];

const today = () => new Date().toISOString().split('T')[0];

const initialForm = {
    species: 'BROILER',
    batchCode: '',
    initialCount: '',
    arrivalDate: today(),
    stage: '',
    averageWeightG: '',
};

export default function CreateBatchDialog({ open, house, onClose, onSaved }) {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setForm({ ...initialForm, arrivalDate: today() });
            setError('');
        }
    }, [open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.species) { setError('Species is required.'); return; }
        if (form.batchCode && form.batchCode.length > 50) {
            setError('Batch code must be at most 50 characters.'); return;
        }

        const count = Number(form.initialCount);
        if (!Number.isFinite(count) || count <= 0) {
            setError('Initial count must be greater than 0.'); return;
        }
        if (!Number.isInteger(count)) {
            setError('Initial count must be a whole number of birds.'); return;
        }

        if (!form.arrivalDate) { setError('Arrival date is required.'); return; }
        if (new Date(form.arrivalDate) > new Date()) {
            setError('Arrival date cannot be in the future.'); return;
        }

        if (form.stage && form.stage.length > 30) {
            setError('Stage must be at most 30 characters.'); return;
        }

        if (form.averageWeightG !== '') {
            const w = Number(form.averageWeightG);
            if (!Number.isFinite(w) || w <= 0) {
                setError('Average weight must be greater than 0.'); return;
            }
        }

        const payload = {
            species: form.species,
            batchCode: form.batchCode.trim() || null,
            initialCount: count,
            arrivalDate: form.arrivalDate,
            stage: form.stage.trim() || null,
            averageWeightG: form.averageWeightG === '' ? null : Number(form.averageWeightG),
        };

        setSubmitting(true);
        try {
            const res = await api.post(`/poultry/houses/${house.id}/batches`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create batch.'));
        } finally {
            setSubmitting(false);
        }
    };

    if (!house) return null;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Egg className="h-5 w-5 text-orange-600" />
                        New Batch — {house.name}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Species</label>
                        <select
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={form.species}
                            onChange={(e) => setForm({ ...form, species: e.target.value })}
                        >
                            {SPECIES_OPTIONS.map((s) => (
                                <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                        </select>
                        <p className="text-[11px] text-muted-foreground">
                            Only <strong>LAYER</strong> and <strong>DUCK</strong> batches can record egg production.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Batch Code <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <Input
                            type="text"
                            maxLength={50}
                            placeholder="e.g. B-2026-01"
                            value={form.batchCode}
                            onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Free-form identifier for your own tracking.
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Initial Count (birds)</label>
                            <Input
                                type="number"
                                step="1"
                                min="1"
                                required
                                placeholder="e.g. 2000"
                                value={form.initialCount}
                                onChange={(e) => setForm({ ...form, initialCount: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Arrival Date</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={form.arrivalDate}
                                onChange={(e) => setForm({ ...form, arrivalDate: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Stage <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="text"
                                maxLength={30}
                                placeholder="e.g. CHICK, GROWER, FINISHER"
                                value={form.stage}
                                onChange={(e) => setForm({ ...form, stage: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Avg Weight (g) <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <Input
                                type="number"
                                step="any"
                                min="0.01"
                                placeholder="e.g. 45"
                                value={form.averageWeightG}
                                onChange={(e) => setForm({ ...form, averageWeightG: e.target.value })}
                            />
                        </div>
                    </div>

                    <p className="text-[11px] text-muted-foreground border-t pt-3">
                        Initial average weight seeds the baseline used for FCR computation (DR-8b). If left
                        blank, the first weight sample you record will seed it instead.
                    </p>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Creating…' : 'Create Batch'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}