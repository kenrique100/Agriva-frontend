import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { usePonds } from '@/hooks/usePonds';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertTriangle, Calculator, RefreshCw } from 'lucide-react';

const CONSUMER_TYPES = [
    { value: 'FISHERY', label: 'Fishery', subLabel: 'Fish pond' },
    { value: 'POULTRY', label: 'Poultry', subLabel: 'Poultry house' },
];

// Species lists are consumer-type scoped so the user can't pick a
// species that has no strategy for the chosen consumer type.
const SPECIES_BY_CONSUMER = {
    FISHERY: [
        { value: 'TILAPIA',  label: 'Tilapia (TILAPIA)' },
        { value: 'CATFISH',  label: 'Catfish (CATFISH)' },
        { value: 'CARP',     label: 'Carp (CARP)' },
        { value: 'TROUT',    label: 'Trout (TROUT)' },
        { value: 'SEABASS',  label: 'Seabass (SEABASS)' },
        { value: 'OTHER',    label: 'Other — enter manually' },
    ],
    POULTRY: [
        { value: 'BROILER',  label: 'Broiler (BROILER)' },
        { value: 'LAYER',    label: 'Layer (LAYER)' },
        { value: 'TURKEY',   label: 'Turkey (TURKEY)' },
        { value: 'DUCK',     label: 'Duck (DUCK)' },
        { value: 'QUAIL',    label: 'Quail (QUAIL)' },
        { value: 'OTHER',    label: 'Other — enter manually' },
    ],
};

const initialForm = {
    consumerType: 'FISHERY',
    pondId: '',
    speciesPick: 'TILAPIA',
    customSpecies: '',
    numberOfHead: '',
    initialWeightKg: '',
    targetWeightKg: '',
    waterTemperatureC: '',
    targetCpValue: '',
};

export default function CreateForecastDialog({ open, onClose, onSaved }) {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [unwired, setUnwired] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    // Ponds for the optional FISHERY prefill picker.
    const { data: pondsRes } = usePonds({
        page: open ? 0 : null,
        size: 200,
        includeStock: false,
    });
    const ponds = pondsRes?.content ?? [];

    useEffect(() => {
        if (open) {
            setForm(initialForm);
            setError('');
            setUnwired(false);
        }
    }, [open]);

    const speciesOptions = SPECIES_BY_CONSUMER[form.consumerType] || SPECIES_BY_CONSUMER.FISHERY;

    const effectiveSpecies = useMemo(() => {
        if (form.speciesPick === 'OTHER') return form.customSpecies.trim();
        return form.speciesPick;
    }, [form.speciesPick, form.customSpecies]);

    // Reset species selection when the consumer type changes so a stale
    // value (e.g. CATFISH) never survives a switch to POULTRY.
    const handleConsumerTypeChange = (nextType) => {
        const nextOptions = SPECIES_BY_CONSUMER[nextType] || [];
        const firstNonOther = nextOptions.find((s) => s.value !== 'OTHER')?.value || '';

        setForm((prev) => ({
            ...prev,
            consumerType: nextType,
            speciesPick: firstNonOther,
            customSpecies: '',
            // Pond only applies to FISHERY; clear it on switch to POULTRY.
            pondId: nextType === 'FISHERY' ? prev.pondId : '',
        }));
    };

    // When a pond is selected, backend prefill derives numberOfHead / initialWeightKg
    // from live stock. Show a helper hint so the user understands the fields may
    // be optional in that case.
    const pondSelected = form.consumerType === 'FISHERY' && !!form.pondId;

    const validate = () => {
        if (!form.consumerType) return 'Consumer type is required.';
        if (!effectiveSpecies) return 'Species is required.';

        const head = Number(form.numberOfHead);
        if (!pondSelected) {
            if (!Number.isFinite(head) || head <= 0) return 'Number of head must be positive.';
        } else if (form.numberOfHead !== '' && (!Number.isFinite(head) || head <= 0)) {
            return 'Number of head must be positive when provided.';
        }

        const initial = Number(form.initialWeightKg);
        if (!pondSelected) {
            if (!Number.isFinite(initial) || initial <= 0) return 'Initial weight must be positive.';
        } else if (form.initialWeightKg !== '' && (!Number.isFinite(initial) || initial <= 0)) {
            return 'Initial weight must be positive when provided.';
        }

        const target = Number(form.targetWeightKg);
        if (!Number.isFinite(target) || target <= 0) return 'Target weight must be positive.';

        if (form.initialWeightKg !== '' && Number.isFinite(initial) && target <= initial) {
            return 'Target weight must be greater than initial weight.';
        }

        if (form.waterTemperatureC !== '') {
            const t = Number(form.waterTemperatureC);
            if (!Number.isFinite(t) || t < 1 || t > 45) {
                return 'Water temperature must be between 1 and 45 °C.';
            }
        }

        if (form.targetCpValue !== '') {
            const cp = Number(form.targetCpValue);
            if (!Number.isFinite(cp) || cp <= 0 || cp > 100) {
                return 'Target CP must be between 0.01 and 100.';
            }
        }

        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || unwired) return;
        setError('');

        const validationError = validate();
        if (validationError) { setError(validationError); return; }

        const payload = {
            consumerType: form.consumerType,
            pondId: form.consumerType === 'FISHERY' && form.pondId ? form.pondId : null,
            species: effectiveSpecies,
            numberOfHead: form.numberOfHead === '' ? null : Number(form.numberOfHead),
            initialWeightKg: form.initialWeightKg === '' ? null : Number(form.initialWeightKg),
            targetWeightKg: Number(form.targetWeightKg),
            waterTemperatureC: form.waterTemperatureC === ''
                ? null : Number(form.waterTemperatureC),
            targetCpValue: form.targetCpValue === ''
                ? null : Number(form.targetCpValue),
            formulaTemplateId: null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/forecasts', payload);
            onSaved?.(res.data);
        } catch (err) {
            if (err.response?.status === 501) {
                setUnwired(true);
                setError('');
            } else {
                setError(extractErrorMessage(err, 'Failed to create forecast.'));
            }
        } finally {
            setSubmitting(false);
        }
    };

    const retryAfterUnwired = () => {
        setUnwired(false);
        setError('');
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[540px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Calculator className="h-5 w-5 text-primary-600" />
                        New Feed Demand Forecast
                    </DialogTitle>
                </DialogHeader>

                {unwired ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 text-sm">
                            <div className="flex items-start gap-2">
                                <AlertTriangle className="h-5 w-5 mt-0.5 shrink-0" />
                                <div>
                                    <p className="font-semibold">Feed demand calculator is not wired in</p>
                                    <p className="mt-1 leading-relaxed">
                                        The backend has no <code className="bg-amber-100 px-1 rounded">FeedDemandForecaster</code> implementation
                                        yet. Forecasts cannot be created until your platform administrator provides
                                        Calculator A as a <code className="bg-amber-100 px-1 rounded">@Primary</code> bean.
                                    </p>
                                    <p className="mt-2 text-amber-800">
                                        Existing forecasts (if any) are still viewable from the list page.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <DialogFooter className="flex-col sm:flex-row gap-2">
                            <Button variant="outline" onClick={onClose}>Close</Button>
                            <Button variant="outline" onClick={retryAfterUnwired}>
                                <RefreshCw className="h-4 w-4 mr-1" /> Retry
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && (
                            <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                        )}

                        {/* Consumer type — required, controls species list */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Consumer type</label>
                            <div className="grid grid-cols-2 gap-2">
                                {CONSUMER_TYPES.map((ct) => {
                                    const selected = form.consumerType === ct.value;
                                    return (
                                        <button
                                            key={ct.value}
                                            type="button"
                                            aria-pressed={selected}
                                            onClick={() => handleConsumerTypeChange(ct.value)}
                                            className={`flex flex-col items-start px-3 py-2 rounded-lg border text-left text-sm font-medium transition ${
                                                selected
                                                    ? 'bg-primary-50 border-primary-500 text-primary-900'
                                                    : 'bg-white border-gray-200 text-gray-700 hover:border-gray-300 hover:bg-gray-50'
                                            }`}
                                        >
                                            <span>{ct.label}</span>
                                            <span className="text-[11px] text-muted-foreground font-normal">
                                                {ct.subLabel}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

                        {/* Pond (FISHERY only) — optional, drives backend prefill */}
                        {form.consumerType === 'FISHERY' && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Pond <span className="text-muted-foreground font-normal">optional</span>
                                </label>
                                <select
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={form.pondId}
                                    onChange={(e) => setForm({ ...form, pondId: e.target.value })}
                                >
                                    <option value="">— None —</option>
                                    {ponds.map((p) => (
                                        <option key={p.id} value={p.id}>{p.name}</option>
                                    ))}
                                </select>
                                <p className="text-[11px] text-muted-foreground">
                                    Selecting a pond lets the backend infer head count and initial
                                    weight from live stock and the latest growth sample.
                                </p>
                            </div>
                        )}

                        {/* Species — scoped to consumer type */}
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Species</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.speciesPick}
                                onChange={(e) => setForm({ ...form, speciesPick: e.target.value })}
                            >
                                {speciesOptions.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                            </select>
                            {form.speciesPick === 'OTHER' && (
                                <Input
                                    className="mt-2"
                                    type="text"
                                    maxLength={50}
                                    required
                                    placeholder="e.g. KOI, TURKEY, DUCK"
                                    value={form.customSpecies}
                                    onChange={(e) => setForm({ ...form, customSpecies: e.target.value })}
                                />
                            )}
                        </div>

                        {/* Number of head + initial weight — optional when a pond is selected,
                            required otherwise. Backend prefill uses pond stock when omitted. */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Number of Head
                                    {pondSelected && (
                                        <span className="text-muted-foreground font-normal"> (optional)</span>
                                    )}
                                </label>
                                <Input
                                    type="number"
                                    min="1"
                                    step="1"
                                    required={!pondSelected}
                                    placeholder={pondSelected ? 'auto from pond' : 'e.g. 5000'}
                                    value={form.numberOfHead}
                                    onChange={(e) => setForm({ ...form, numberOfHead: e.target.value })}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Initial Weight (kg)
                                    {pondSelected && (
                                        <span className="text-muted-foreground font-normal"> (optional)</span>
                                    )}
                                </label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="0.0001"
                                    required={!pondSelected}
                                    placeholder={pondSelected ? 'auto from growth sample' : 'e.g. 0.05'}
                                    value={form.initialWeightKg}
                                    onChange={(e) => setForm({ ...form, initialWeightKg: e.target.value })}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Target Weight (kg)</label>
                            <Input
                                type="number"
                                step="any"
                                min="0.0001"
                                required
                                placeholder="e.g. 0.50"
                                value={form.targetWeightKg}
                                onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })}
                            />
                            <p className="text-[11px] text-muted-foreground">
                                Target weight must be greater than initial weight.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Water Temp (°C) <span className="text-muted-foreground font-normal">optional</span>
                                </label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="1"
                                    max="45"
                                    placeholder="e.g. 28.00"
                                    value={form.waterTemperatureC}
                                    onChange={(e) => setForm({ ...form, waterTemperatureC: e.target.value })}
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Leave blank for non-aquatic species.
                                </p>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Target CP (%) <span className="text-muted-foreground font-normal">optional</span>
                                </label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="0.01"
                                    max="100"
                                    placeholder="e.g. 32.00"
                                    value={form.targetCpValue}
                                    onChange={(e) => setForm({ ...form, targetCpValue: e.target.value })}
                                />
                                <p className="text-[11px] text-muted-foreground">
                                    Crude protein target, if species requires it.
                                </p>
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting || unwired}>
                                {submitting ? 'Calculating…' : 'Create Forecast'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}