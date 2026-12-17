import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage } from '@/utils/formatters.js';
import { useAuth } from '@/context/AuthContext.jsx';
import { CURRENCIES } from '@/utils/currencies.js';
import { useIngredientCatalog } from '@/hooks/useFeedingCatalog.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select.jsx';

const UNITS = [
    { value: 'KG',   label: 'KG (kilograms)' },
    { value: 'L',    label: 'L (liters)' },
    { value: 'EACH', label: 'EACH (per unit)' },
];

const CUSTOM = '__custom__';

const initialForm = {
    unit: 'KG',
    costPerUnit: '',
    currency: '',
    supplier: '',
    densityKgPerL: '',
    crudeProteinPct: '',
};

export default function CreateIngredientDialog({ open, onClose, onSaved }) {
    const { user } = useAuth();
    const defaultCurrency = user?.preferredCurrency || 'XAF';
    const { data: catalog = [] } = useIngredientCatalog();

    const [namePick, setNamePick] = useState(CUSTOM);
    const [customName, setCustomName] = useState('');
    const [form, setForm] = useState({ ...initialForm, currency: defaultCurrency });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setNamePick(CUSTOM);
            setCustomName('');
            setForm({ ...initialForm, currency: defaultCurrency });
            setError('');
        }
    }, [open, defaultCurrency]);

    const selectedCatalogEntry = useMemo(
        () => catalog.find((c) => c.value === namePick),
        [catalog, namePick]
    );

    const effectiveName = namePick === CUSTOM
        ? customName.trim()
        : (selectedCatalogEntry?.displayName || '').trim();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!effectiveName) { setError('Ingredient name is required.'); return; }
        if (!form.unit)      { setError('Unit is required.'); return; }

        const payload = {
            name: effectiveName,
            unit: form.unit,
            costPerUnit: form.costPerUnit === '' ? null : Number(form.costPerUnit),
            currency: form.currency || null,
            supplier: form.supplier.trim() || null,
            densityKgPerL: form.unit === 'L' && form.densityKgPerL !== ''
                ? Number(form.densityKgPerL) : null,
            crudeProteinPct: form.crudeProteinPct === ''
                ? null : Number(form.crudeProteinPct),
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/ingredients', payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create ingredient.'));
        } finally {
            setSubmitting(false);
        }
    };

    const unitIsLiquid = form.unit === 'L';

    // Group catalog entries for a cleaner dropdown.
    const grouped = useMemo(() => {
        const g = new Map();
        catalog.forEach((c) => {
            const key = c.category || 'Other';
            if (!g.has(key)) g.set(key, []);
            g.get(key).push(c);
        });
        return Array.from(g.entries());
    }, [catalog]);

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle>New Ingredient</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Ingredient Name</label>
                        <Select value={namePick} onValueChange={setNamePick}>
                            <SelectTrigger><SelectValue placeholder="Select an ingredient" /></SelectTrigger>
                            <SelectContent>
                                {grouped.map(([category, entries]) => (
                                    <div key={category}>
                                        <div className="px-2 py-1.5 text-xs font-semibold uppercase text-muted-foreground">
                                            {category}
                                        </div>
                                        {entries.map((c) => (
                                            <SelectItem key={c.value} value={c.value}>
                                                {c.displayName}
                                            </SelectItem>
                                        ))}
                                    </div>
                                ))}
                                <SelectItem value={CUSTOM}>Other — enter custom name</SelectItem>
                            </SelectContent>
                        </Select>
                        {namePick === CUSTOM && (
                            <Input
                                type="text"
                                required
                                maxLength={100}
                                placeholder="e.g. Custom Mineral Blend"
                                value={customName}
                                onChange={(e) => setCustomName(e.target.value)}
                            />
                        )}
                        {selectedCatalogEntry && (
                            <p className="text-[11px] text-muted-foreground">
                                Default CP ≈ {selectedCatalogEntry.defaultCrudeProteinPct}% ·
                                category {selectedCatalogEntry.category}
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Unit</label>
                            <Select
                                value={form.unit}
                                onValueChange={(v) => setForm({ ...form, unit: v })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {UNITS.map((u) => (
                                        <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Currency</label>
                            <Select
                                value={form.currency || '__none__'}
                                onValueChange={(v) => setForm({ ...form, currency: v === '__none__' ? '' : v })}
                            >
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="__none__">(none)</SelectItem>
                                    {CURRENCIES.map((c) => (
                                        <SelectItem key={c.code} value={c.code}>
                                            {c.code} — {c.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Cost per Unit (optional)</label>
                            <Input
                                type="number" step="any" min="0"
                                placeholder={`Cost per ${form.unit === 'EACH' ? 'unit' : form.unit}`}
                                value={form.costPerUnit}
                                onChange={(e) => setForm({ ...form, costPerUnit: e.target.value })}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Crude protein % (optional)
                            </label>
                            <Input
                                type="number" step="any" min="0" max="100"
                                placeholder="e.g. 8.0"
                                value={form.crudeProteinPct}
                                onChange={(e) => setForm({ ...form, crudeProteinPct: e.target.value })}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Supplier (optional)</label>
                        <Input
                            type="text" maxLength={200}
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
                                type="number" step="any" min="0.0001"
                                placeholder="e.g. 0.90 for palm oil"
                                value={form.densityKgPerL}
                                onChange={(e) => setForm({ ...form, densityKgPerL: e.target.value })}
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Required for liquid ingredients in ALGORITHM mode —
                                otherwise the optimizer will skip this ingredient.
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