import { useEffect, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { CURRENCIES } from '@/utils/currencies.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';

const UNITS = [
    { value: 'KG',   label: 'KG — kilograms' },
    { value: 'L',    label: 'L — liters' },
    { value: 'EACH', label: 'EACH — per unit' },
];

const initialForm = {
    name: '',
    unit: 'KG',
    costPerUnit: '',
    currency: '',
    supplier: '',
    densityKgPerL: '',
};

export default function CreateIngredientDialog({ open, onClose, onSaved }) {
    const { user } = useAuth();
    const defaultCurrency = user?.preferredCurrency || 'XAF';

    const [form, setForm] = useState({ ...initialForm, currency: defaultCurrency });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Reset form every time the dialog opens
    useEffect(() => {
        if (open) {
            setForm({ ...initialForm, currency: defaultCurrency });
            setError('');
        }
    }, [open, defaultCurrency]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.name.trim()) { setError('Ingredient name is required.'); return; }
        if (!form.unit)        { setError('Unit is required.'); return; }

        // Build the request body — every field is optional except name/unit.
        // Backend `IngredientRequest` bean validation runs server-side too,
        // but this pre-flight makes the UX snappier.
        const payload = {
            name: form.name.trim(),
            unit: form.unit,
            costPerUnit: form.costPerUnit === '' ? null : Number(form.costPerUnit),
            currency: form.currency || null,
            supplier: form.supplier.trim() || null,
            densityKgPerL: form.unit === 'L' && form.densityKgPerL !== ''
                ? Number(form.densityKgPerL)
                : null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/ingredients', payload);
            onSaved?.(res.data);
        } catch (err) {
            // Duplicate name → 400 BusinessException("Ingredient with this name already exists")
            setError(extractErrorMessage(err, 'Failed to create ingredient.'));
        } finally {
            setSubmitting(false);
        }
    };

    const unitIsLiquid = form.unit === 'L';

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New Ingredient</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Ingredient Name</label>
                        <Input
                            type="text"
                            required
                            maxLength={100}
                            placeholder="e.g. Maize"
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Names must be unique per farm (case-insensitive).
                        </p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Unit</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.unit}
                                onChange={(e) => setForm({ ...form, unit: e.target.value })}
                            >
                                {UNITS.map((u) => (
                                    <option key={u.value} value={u.value}>{u.label}</option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Currency</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.currency}
                                onChange={(e) => setForm({ ...form, currency: e.target.value })}
                            >
                                <option value="">— (none) —</option>
                                {CURRENCIES.map((c) => (
                                    <option key={c.code} value={c.code}>
                                        {c.code} — {c.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Cost per Unit (optional)</label>
                        <Input
                            type="number"
                            step="any"
                            min="0"
                            placeholder={`Cost per ${form.unit === 'EACH' ? 'unit' : form.unit}`}
                            value={form.costPerUnit}
                            onChange={(e) => setForm({ ...form, costPerUnit: e.target.value })}
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Used by formulations to compute recipe cost. Leave blank if unknown.
                        </p>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Supplier (optional)</label>
                        <Input
                            type="text"
                            maxLength={200}
                            placeholder="e.g. Local cooperative"
                            value={form.supplier}
                            onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                        />
                    </div>

                    {unitIsLiquid && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Density (kg per L) — optional
                            </label>
                            <Input
                                type="number"
                                step="any"
                                min="0.0001"
                                placeholder="e.g. 0.90 for palm oil"
                                value={form.densityKgPerL}
                                onChange={(e) => setForm({ ...form, densityKgPerL: e.target.value })}
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Required to convert weight to volume for liquid ingredients.
                                The formulation calculator defaults to <strong>0.90</strong> if unset.
                            </p>
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Creating…' : 'Create Ingredient'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}