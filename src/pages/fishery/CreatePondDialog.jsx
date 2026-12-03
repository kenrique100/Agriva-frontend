import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import { useFisheryReference } from '@/hooks/useFisheryReference.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Waves, AlertCircle, Info } from 'lucide-react';

const initialForm = {
    name: '',
    pondType: '',
    location: '',
    surfaceAreaM2: '',
    depthM: '',
};

export default function CreatePondDialog({ open, pond = null, onClose, onSaved }) {
    const isEdit = !!pond;

    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const { data: reference, loading: referenceLoading, error: referenceError } =
        useFisheryReference();

    const pondTypes = reference?.pondTypes || [];

    const selectedType = useMemo(
        () => pondTypes.find((t) => t.code === form.pondType) || null,
        [pondTypes, form.pondType]
    );

    useEffect(() => {
        if (open) {
            if (isEdit && pond) {
                setForm({
                    name: pond.name || '',
                    pondType: pond.pondType || '',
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

        if (!form.pondType) { setError('Pond type is required.'); return; }
        if (!pondTypes.some((t) => t.code === form.pondType)) {
            setError('Selected pond type is not valid. Reload and try again.');
            return;
        }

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
            pondType: form.pondType,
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

    const referenceUsable = !referenceLoading && !referenceError && pondTypes.length > 0;
    const submitDisabled =
        submitting || !referenceUsable || !form.pondType || !form.name.trim();

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Waves className="h-5 w-5 text-blue-600" />
                        {isEdit ? 'Edit Pond' : 'New Pond'}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>{error}</span>
                        </div>
                    )}

                    {referenceError && (
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                            Could not load pond types ({referenceError}). Close this dialog and
                            try again once the connection is restored.
                        </div>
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
                        <label className="text-sm font-medium">Pond Type</label>
                        <select
                            required
                            disabled={!referenceUsable}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"
                            value={form.pondType}
                            onChange={(e) => setForm({ ...form, pondType: e.target.value })}
                        >
                            <option value="">
                                {referenceLoading
                                    ? 'Loading pond types…'
                                    : referenceError
                                        ? 'Could not load pond types'
                                        : '— Select a pond type —'}
                            </option>
                            {pondTypes.map((t) => (
                                <option key={t.code} value={t.code}>
                                    {t.displayName}
                                </option>
                            ))}
                        </select>

                        {selectedType && (
                            <div className="rounded-md border bg-muted/40 p-3 text-xs space-y-1.5">
                                <div className="flex items-start gap-2">
                                    <Info className="h-3.5 w-3.5 mt-0.5 shrink-0 text-muted-foreground" />
                                    <p className="text-muted-foreground">
                                        {selectedType.description}
                                    </p>
                                </div>
                                <div className="grid grid-cols-3 gap-2 pt-1 border-t text-[11px]">
                                    <div>
                                        <span className="block text-muted-foreground uppercase tracking-wider font-semibold">
                                            Growth
                                        </span>
                                        <span className="font-medium">{selectedType.growthManagement}</span>
                                    </div>
                                    <div>
                                        <span className="block text-muted-foreground uppercase tracking-wider font-semibold">
                                            Investment
                                        </span>
                                        <span className="font-medium">{selectedType.investmentBand}</span>
                                    </div>
                                    <div>
                                        <span className="block text-muted-foreground uppercase tracking-wider font-semibold">
                                            Complexity
                                        </span>
                                        <span className="font-medium">{selectedType.managementComplexity}</span>
                                    </div>
                                </div>
                            </div>
                        )}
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
                        <Button type="submit" disabled={submitDisabled}>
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