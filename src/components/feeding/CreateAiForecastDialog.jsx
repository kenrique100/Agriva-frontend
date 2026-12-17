import { useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { usePonds } from '@/hooks/usePonds';
import { useHouseOptions } from '@/hooks/useFeedings';
import { useSpeciesCatalog } from '@/hooks/useFeedingCatalog';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertCircle, Sparkles } from 'lucide-react';
import RecordSheet from '@/components/fishery/RecordSheet';
import ChipPicker from '@/components/fishery/ChipPicker';

const CONSUMER_TYPES = [
    { value: 'FISHERY', label: 'Fishery', subLabel: 'Fish pond' },
    { value: 'POULTRY', label: 'Poultry', subLabel: 'Poultry house' },
];

const FALLBACK_SPECIES_BY_TYPE = {
    FISHERY: ['TILAPIA', 'CATFISH', 'CARP', 'TROUT', 'SEABASS', 'SALMON'],
    POULTRY: ['BROILER', 'LAYER', 'TURKEY', 'DUCK', 'QUAIL', 'CHICKEN'],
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
    TILAPIA:  ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CATFISH:  ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CARP:     ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    TROUT:    ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    SEABASS:  ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    SALMON:   ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    BROILER:  ['STARTER', 'GROWER', 'FINISHER'],
    LAYER:    ['STARTER', 'GROWER', 'PRE_LAY', 'LAYER', 'POST_LAY'],
    TURKEY:   ['STARTER', 'GROWER', 'FINISHER'],
    DUCK:     ['STARTER', 'GROWER', 'FINISHER'],
    QUAIL:    ['STARTER', 'GROWER', 'LAYER'],
    CHICKEN:  ['STARTER', 'GROWER', 'FINISHER'],
};

const NONE = '__none__';

export default function CreateAiForecastDialog({ open, onClose, onSaved }) {
    const [consumerType, setConsumerType] = useState('FISHERY');
    const [cohortId, setCohortId] = useState('');
    const [species, setSpecies] = useState('');
    const [numberOfHead, setNumberOfHead] = useState('');
    const [initialWeightKg, setInitialWeightKg] = useState('');
    const [targetWeightKg, setTargetWeightKg] = useState('');
    const [waterTemperatureC, setWaterTemperatureC] = useState('');
    const [targetCpValue, setTargetCpValue] = useState('');
    const [productionType, setProductionType] = useState(NONE);
    const [growthStage, setGrowthStage] = useState(NONE);
    const [formulationName, setFormulationName] = useState('');
    const [productionDate, setProductionDate] = useState(todayIso());
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const { data: speciesCatalog } = useSpeciesCatalog(consumerType);

    const speciesSuggestions = useMemo(() => {
        const fromCatalog = (speciesCatalog || [])
            .filter((s) => s && s.value && s.value !== 'OTHER')
            .map((s) => String(s.value).toUpperCase());
        if (fromCatalog.length > 0) return fromCatalog;
        return FALLBACK_SPECIES_BY_TYPE[consumerType] || [];
    }, [speciesCatalog, consumerType]);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setConsumerType('FISHERY');
            setCohortId('');
            setSpecies('');
            setNumberOfHead('');
            setInitialWeightKg('');
            setTargetWeightKg('');
            setWaterTemperatureC('');
            setTargetCpValue('');
            setProductionType(NONE);
            setGrowthStage(NONE);
            setFormulationName('');
            setProductionDate(todayIso());
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open]);

    useEffect(() => {
        if (open && !species && speciesSuggestions.length > 0) {
            setSpecies(speciesSuggestions[0]);
        }
    }, [open, species, speciesSuggestions]);

    const { data: pondsRes } = usePonds({
        page: open && consumerType === 'FISHERY' ? 0 : null,
        size: 200,
        includeStock: false,
    });
    const ponds = Array.isArray(pondsRes?.content) ? pondsRes.content : [];

    const { data: housesRes } = useHouseOptions(open && consumerType === 'POULTRY');
    const houses = Array.isArray(housesRes?.content) ? housesRes.content : [];

    const speciesUpper = species.trim().toUpperCase();
    const productionTypeOptions = PRODUCTION_TYPES_BY_SPECIES[speciesUpper] || [];
    const stageOptions = STAGES_BY_SPECIES[speciesUpper] || [];

    const handleConsumerTypeChange = (v) => {
        setConsumerType(v);
        setCohortId('');
        setSpecies('');
        setProductionType(NONE);
        setGrowthStage(NONE);
    };

    const handleSpeciesChange = (v) => {
        setSpecies(v);
        setProductionType(NONE);
        setGrowthStage(NONE);
    };

    const hasSource = !!cohortId;
    const canPrefill = consumerType === 'FISHERY' ? !!cohortId : !!cohortId;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        if (!species.trim()) return setError({ message: 'Species is required.' });
        if (species.length > 50) return setError({ message: 'Species must be 50 characters or less.' });

        const head = numberOfHead === '' ? null : Number(numberOfHead);
        const initial = initialWeightKg === '' ? null : Number(initialWeightKg);
        const target = Number(targetWeightKg);

        if (!canPrefill) {
            if (!Number.isFinite(head) || head <= 0) return setError({ message: 'Number of head must be positive.' });
            if (!Number.isFinite(initial) || initial <= 0) return setError({ message: 'Initial weight must be positive.' });
        } else {
            if (numberOfHead !== '' && (!Number.isFinite(head) || head <= 0))
                return setError({ message: 'Number of head must be positive when provided.' });
            if (initialWeightKg !== '' && (!Number.isFinite(initial) || initial <= 0))
                return setError({ message: 'Initial weight must be positive when provided.' });
        }

        if (!Number.isFinite(target) || target <= 0) return setError({ message: 'Target weight must be positive.' });
        if (initial != null && target <= initial) return setError({ message: 'Target weight must be greater than initial weight.' });

        if (waterTemperatureC !== '') {
            const t = Number(waterTemperatureC);
            if (!Number.isFinite(t) || t < 1 || t > 45) return setError({ message: 'Water temperature must be between 1 and 45 °C.' });
        }
        if (targetCpValue !== '') {
            const cp = Number(targetCpValue);
            if (!Number.isFinite(cp) || cp <= 0 || cp > 100) return setError({ message: 'Target CP must be between 0.01 and 100.' });
        }

        const payload = {
            consumerType,
            cohortId: cohortId || null,
            species: speciesUpper,
            numberOfHead: head,
            initialWeightKg: initial,
            targetWeightKg: target,
            waterTemperatureC: waterTemperatureC === '' ? null : Number(waterTemperatureC),
            targetCpValue: targetCpValue === '' ? null : Number(targetCpValue),
            productionType: productionType === NONE ? null : productionType,
            growthStage: growthStage === NONE ? null : growthStage,
            formulationName: formulationName.trim() || null,
            productionDate: productionDate || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/formulation-forecasts', payload);
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to request AI forecast.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title="Request AI Formulation Forecast"
            description="Enter the production context. Growth stages and feed requirements are computed by the demand model, then AI proposes ingredient proportions within available stock."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>{error.message}</span>
                    </div>
                )}

                <ChipPicker
                    label="Consumer type"
                    columns={2}
                    options={CONSUMER_TYPES}
                    value={consumerType}
                    onChange={handleConsumerTypeChange}
                />

                {consumerType === 'FISHERY' && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Pond <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={cohortId}
                            onChange={(e) => setCohortId(e.target.value)}
                        >
                            <option value="">— None —</option>
                            {ponds.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                        </select>
                        <p className="text-[11px] text-muted-foreground">
                            Selecting a pond infers head count and initial weight from live stock and latest growth sample.
                        </p>
                    </div>
                )}

                {consumerType === 'POULTRY' && (
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Poultry house <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={cohortId}
                            onChange={(e) => setCohortId(e.target.value)}
                        >
                            <option value="">— None —</option>
                            {houses.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
                        </select>
                        <p className="text-[11px] text-muted-foreground">
                            Selecting a house infers head count and initial weight from active batches.
                        </p>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Species</label>
                    <Select value={species} onValueChange={handleSpeciesChange}>
                        <SelectTrigger><SelectValue placeholder="Select species" /></SelectTrigger>
                        <SelectContent>
                            {speciesSuggestions.map((s) => (
                                <SelectItem key={s} value={s}>{s}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Number of Head {canPrefill && <span className="text-muted-foreground font-normal">(optional)</span>}
                        </label>
                        <Input type="number" min="1" step="1"
                               placeholder={canPrefill ? 'auto from source' : 'e.g. 2000'}
                               value={numberOfHead}
                               onChange={(e) => setNumberOfHead(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Initial Weight (kg) {canPrefill && <span className="text-muted-foreground font-normal">(optional)</span>}
                        </label>
                        <Input type="number" step="any" min="0.0001"
                               placeholder={canPrefill ? 'auto from source' : 'e.g. 0.01'}
                               value={initialWeightKg}
                               onChange={(e) => setInitialWeightKg(e.target.value)} />
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Target Weight (kg)</label>
                    <Input type="number" step="any" min="0.0001" required
                           placeholder="e.g. 2.0"
                           value={targetWeightKg}
                           onChange={(e) => setTargetWeightKg(e.target.value)} />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Production type <span className="text-muted-foreground font-normal">opt.</span></label>
                        <Select value={productionType} onValueChange={setProductionType}>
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
                        <Select value={growthStage} onValueChange={setGrowthStage}>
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Water Temp (°C) <span className="text-muted-foreground font-normal">opt.</span></label>
                        <Input type="number" step="any" min="1" max="45"
                               placeholder="e.g. 26.0"
                               value={waterTemperatureC}
                               onChange={(e) => setWaterTemperatureC(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Target CP (%) <span className="text-muted-foreground font-normal">opt.</span></label>
                        <Input type="number" step="any" min="0.01" max="100"
                               placeholder="e.g. 35.5"
                               value={targetCpValue}
                               onChange={(e) => setTargetCpValue(e.target.value)} />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Formulation name <span className="text-muted-foreground font-normal">opt.</span></label>
                        <Input type="text" maxLength={100}
                               placeholder="e.g. Catfish Growth Formula 3"
                               value={formulationName}
                               onChange={(e) => setFormulationName(e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium">Date <span className="text-muted-foreground font-normal">opt.</span></label>
                        <Input type="date" value={productionDate}
                               max={todayIso()}
                               onChange={(e) => setProductionDate(e.target.value)} />
                    </div>
                </div>

                <p className="text-[11px] text-muted-foreground">
                    Max 3 AI forecast requests per farm per day. Feed production is limited by the ingredients currently in stock.
                </p>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <Sparkles className="h-4 w-4 mr-1" />
                        {submitting ? 'Requesting…' : 'Request Forecast'}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}

function todayIso() {
    return new Date().toISOString().slice(0, 10);
}