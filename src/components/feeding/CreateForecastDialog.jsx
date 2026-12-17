import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { usePonds } from '@/hooks/usePonds';
import { useHouseOptions } from '@/hooks/useFeedings';
import { useSpeciesCatalog } from '@/hooks/useFeedingCatalog';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Calculator, RefreshCw } from 'lucide-react';

const CONSUMER_TYPES = [
    { value: 'FISHERY', label: 'Fishery', subLabel: 'Fish pond' },
    { value: 'POULTRY', label: 'Poultry', subLabel: 'Poultry house' },
];

const FALLBACK_SPECIES_BY_CONSUMER = {
    FISHERY: [
        { value: 'TILAPIA', label: 'Tilapia (TILAPIA)' },
        { value: 'CATFISH', label: 'Catfish (CATFISH)' },
        { value: 'CARP', label: 'Carp (CARP)' },
        { value: 'TROUT', label: 'Trout (TROUT)' },
        { value: 'SEABASS', label: 'Seabass (SEABASS)' },
        { value: 'SALMON', label: 'Salmon (SALMON)' },
    ],
    POULTRY: [
        { value: 'BROILER', label: 'Broiler (BROILER)' },
        { value: 'LAYER', label: 'Layer (LAYER)' },
        { value: 'TURKEY', label: 'Turkey (TURKEY)' },
        { value: 'DUCK', label: 'Duck (DUCK)' },
        { value: 'QUAIL', label: 'Quail (QUAIL)' },
        { value: 'CHICKEN', label: 'Chicken (CHICKEN)' },
    ],
};

const PRODUCTION_TYPES_BY_SPECIES = {
    BROILER: ['BROILER'],
    LAYER: ['LAYER'],
    TURKEY: ['MEAT', 'BREEDING'],
    DUCK: ['MEAT', 'EGGS'],
    CHICKEN: ['MEAT', 'EGGS'],
    TILAPIA: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
    CATFISH: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
    CARP: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
    TROUT: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
    SEABASS: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
    SALMON: ['FOOD_FISH', 'BREEDING', 'NURSERY'],
};

const STAGES_BY_SPECIES = {
    TILAPIA: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CATFISH: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CARP: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    TROUT: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    SEABASS: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    SALMON: ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    BROILER: ['STARTER', 'GROWER', 'FINISHER'],
    LAYER: ['STARTER', 'GROWER', 'PRE_LAY', 'LAYER', 'POST_LAY'],
    TURKEY: ['STARTER', 'GROWER', 'FINISHER'],
    DUCK: ['STARTER', 'GROWER', 'FINISHER'],
    QUAIL: ['STARTER', 'GROWER', 'LAYER'],
    CHICKEN: ['STARTER', 'GROWER', 'FINISHER'],
};

const NONE = '__none__';

const initialForm = {
    consumerType: 'FISHERY',
    pondId: '',
    houseId: '',
    speciesPick: 'TILAPIA',
    customSpecies: '',
    numberOfHead: '',
    initialWeightKg: '',
    targetWeightKg: '',
    waterTemperatureC: '',
    targetCpValue: '',
    productionType: NONE,
    growthStage: NONE,
};

export default function CreateForecastDialog({ open, onClose, onSaved }) {
    const [form, setForm] = useState(initialForm);
    const [error, setError] = useState('');
    const [unwired, setUnwired] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const { data: pondsRes } = usePonds({
        page: open && form.consumerType === 'FISHERY' ? 0 : null,
        size: 200,
        includeStock: false,
    });
    const ponds = Array.isArray(pondsRes?.content) ? pondsRes.content : [];

    const { data: housesRes } = useHouseOptions(open && form.consumerType === 'POULTRY');
    const houses = Array.isArray(housesRes?.content) ? housesRes.content : [];

    const { data: speciesCatalog } = useSpeciesCatalog(form.consumerType);

    const speciesOptions = useMemo(() => {
        const fromCatalog = (speciesCatalog || [])
            .filter((s) => s && s.value && s.value !== 'OTHER')
            .map((s) => ({
                value: String(s.value).toUpperCase(),
                label: s.displayName ? `${s.displayName} (${s.value})` : s.value,
            }));
        if (fromCatalog.length > 0) return fromCatalog;
        return FALLBACK_SPECIES_BY_CONSUMER[form.consumerType] || [];
    }, [speciesCatalog, form.consumerType]);

    useEffect(() => {
        if (open) {
            setForm(initialForm);
            setError('');
            setUnwired(false);
        }
    }, [open]);

    useEffect(() => {
        if (!speciesOptions.length) return;
        const stillValid = speciesOptions.some((s) => s.value === form.speciesPick);
        if (!stillValid) {
            setForm((prev) => ({ ...prev, speciesPick: speciesOptions[0].value }));
        }
    }, [speciesOptions, form.speciesPick]);

    const effectiveSpecies = useMemo(() => {
        if (form.speciesPick === 'OTHER') return form.customSpecies.trim().toUpperCase();
        return (form.speciesPick || '').toUpperCase();
    }, [form.speciesPick, form.customSpecies]);

    const productionTypeOptions = PRODUCTION_TYPES_BY_SPECIES[effectiveSpecies] || [];
    const stageOptions = STAGES_BY_SPECIES[effectiveSpecies] || [];

    const handleConsumerTypeChange = (nextType) => {
        const nextOptions = FALLBACK_SPECIES_BY_CONSUMER[nextType] || [];
        const firstNonOther = nextOptions.find((s) => s.value !== 'OTHER')?.value || '';

        setForm((prev) => ({
            ...prev,
            consumerType: nextType,
            speciesPick: firstNonOther,
            customSpecies: '',
            pondId: nextType === 'FISHERY' ? prev.pondId : '',
            houseId: nextType === 'POULTRY' ? prev.houseId : '',
            productionType: NONE,
            growthStage: NONE,
        }));
    };

    const pondSelected = form.consumerType === 'FISHERY' && !!form.pondId;
    const houseSelected = form.consumerType === 'POULTRY' && !!form.houseId;
    const canPrefill = pondSelected || houseSelected;

    const validate = () => {
        if (!form.consumerType) return 'Consumer type is required.';
        if (!effectiveSpecies) return 'Species is required.';

        const head = Number(form.numberOfHead);
        if (!canPrefill) {
            if (!Number.isFinite(head) || head <= 0) return 'Number of head must be positive.';
        } else if (form.numberOfHead !== '' && (!Number.isFinite(head) || head <= 0)) {
            return 'Number of head must be positive when provided.';
        }

        const initial = Number(form.initialWeightKg);
        if (!canPrefill) {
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
            if (!Number.isFinite(t) || t < 1 || t > 45) return 'Water temperature must be between 1 and 45 °C.';
        }
        if (form.targetCpValue !== '') {
            const cp = Number(form.targetCpValue);
            if (!Number.isFinite(cp) || cp <= 0 || cp > 100) return 'Target CP must be between 0.01 and 100.';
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
            houseId: form.consumerType === 'POULTRY' && form.houseId ? form.houseId : null,
            species: effectiveSpecies,
            numberOfHead: form.numberOfHead === '' ? null : Number(form.numberOfHead),
            initialWeightKg: form.initialWeightKg === '' ? null : Number(form.initialWeightKg),
            targetWeightKg: Number(form.targetWeightKg),
            waterTemperatureC: form.waterTemperatureC === '' ? null : Number(form.waterTemperatureC),
            targetCpValue: form.targetCpValue === '' ? null : Number(form.targetCpValue),
            productionType: form.productionType === NONE ? null : form.productionType,
            growthStage: form.growthStage === NONE ? null : form.growthStage,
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

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[560px] max-h-[90vh] overflow-y-auto">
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
                                        The backend has no <code className="bg-amber-100 px-1 rounded">FeedDemandForecaster</code> implementation yet.
                                    </p>
                                </div>
                            </div>
                        </div>
                        <DialogFooter className="flex-col sm:flex-row gap-2">
                            <Button variant="outline" onClick={onClose}>Close</Button>
                            <Button variant="outline" onClick={() => { setUnwired(false); setError(''); }}>
                                <RefreshCw className="h-4 w-4 mr-1" /> Retry
                            </Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && (
                            <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                        )}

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
                                            <span className="text-[11px] text-muted-foreground font-normal">{ct.subLabel}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>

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
                                    {ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                                </select>
                            </div>
                        )}

                        {form.consumerType === 'POULTRY' && (
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Poultry house <span className="text-muted-foreground font-normal">optional</span>
                                </label>
                                <select
                                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                    value={form.houseId}
                                    onChange={(e) => setForm({ ...form, houseId: e.target.value })}
                                >
                                    <option value="">— None —</option>
                                    {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                                </select>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Species</label>
                            <select
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.speciesPick}
                                onChange={(e) => setForm({ ...form, speciesPick: e.target.value, productionType: NONE, growthStage: NONE })}
                            >
                                {speciesOptions.map((s) => (
                                    <option key={s.value} value={s.value}>{s.label}</option>
                                ))}
                                <option value="OTHER">Other — enter manually</option>
                            </select>
                            {form.speciesPick === 'OTHER' && (
                                <Input
                                    className="mt-2"
                                    type="text" maxLength={50} required
                                    placeholder="e.g. KOI, TURKEY, DUCK"
                                    value={form.customSpecies}
                                    onChange={(e) => setForm({ ...form, customSpecies: e.target.value })}
                                />
                            )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Number of Head {canPrefill && <span className="text-muted-foreground font-normal">(optional)</span>}
                                </label>
                                <Input type="number" min="1" step="1" required={!canPrefill}
                                       placeholder={canPrefill ? 'auto from source' : 'e.g. 5000'}
                                       value={form.numberOfHead}
                                       onChange={(e) => setForm({ ...form, numberOfHead: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Initial Weight (kg) {canPrefill && <span className="text-muted-foreground font-normal">(optional)</span>}
                                </label>
                                <Input type="number" step="any" min="0.0001" required={!canPrefill}
                                       placeholder={canPrefill ? 'auto from source' : 'e.g. 0.05'}
                                       value={form.initialWeightKg}
                                       onChange={(e) => setForm({ ...form, initialWeightKg: e.target.value })} />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Target Weight (kg)</label>
                            <Input type="number" step="any" min="0.0001" required
                                   placeholder="e.g. 0.50"
                                   value={form.targetWeightKg}
                                   onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })} />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Production type <span className="text-muted-foreground font-normal">opt.</span></label>
                                <Select value={form.productionType}
                                        onValueChange={(v) => setForm({ ...form, productionType: v })}>
                                    <SelectTrigger><SelectValue placeholder="Select production type" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={NONE}>— None —</SelectItem>
                                        {productionTypeOptions.map((o) => (
                                            <SelectItem key={o} value={o}>{o}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Growth stage <span className="text-muted-foreground font-normal">opt.</span></label>
                                <Select value={form.growthStage}
                                        onValueChange={(v) => setForm({ ...form, growthStage: v })}>
                                    <SelectTrigger><SelectValue placeholder="Select growth stage" /></SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value={NONE}>— None —</SelectItem>
                                        {stageOptions.map((o) => (
                                            <SelectItem key={o} value={o}>{o}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Water Temp (°C) <span className="text-muted-foreground font-normal">optional</span></label>
                                <Input type="number" step="any" min="1" max="45"
                                       placeholder="e.g. 28.00"
                                       value={form.waterTemperatureC}
                                       onChange={(e) => setForm({ ...form, waterTemperatureC: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Target CP (%) <span className="text-muted-foreground font-normal">optional</span></label>
                                <Input type="number" step="any" min="0.01" max="100"
                                       placeholder="e.g. 32.00"
                                       value={form.targetCpValue}
                                       onChange={(e) => setForm({ ...form, targetCpValue: e.target.value })} />
                            </div>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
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