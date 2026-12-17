import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { usePonds } from '@/hooks/usePonds';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, Sparkles } from 'lucide-react';
import RecordSheet from '@/components/fishery/RecordSheet';
import ChipPicker from '@/components/fishery/ChipPicker';

const CONSUMER_TYPES = [
    { value: 'FISHERY', label: 'Fishery', subLabel: 'Fish pond' },
    { value: 'POULTRY', label: 'Poultry', subLabel: 'Poultry house' },
];

const SPECIES_BY_TYPE = {
    FISHERY: ['TILAPIA', 'CATFISH', 'CARP', 'TROUT', 'SEABASS'],
    POULTRY: ['BROILER', 'LAYER', 'TURKEY', 'DUCK', 'QUAIL'],
};

const PRODUCTION_TYPES_BY_SPECIES = {
    BROILER: ['BROILER'],
    LAYER: ['LAYER'],
    TURKEY: ['MEAT', 'BREEDING'],
    DUCK: ['MEAT', 'EGGS'],
};

const STAGES_BY_SPECIES = {
    TILAPIA:  ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CATFISH:  ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    CARP:     ['FRY', 'FINGERLING', 'JUVENILE', 'GROWER', 'FINISHER'],
    BROILER:  ['STARTER', 'GROWER', 'FINISHER'],
    LAYER:    ['STARTER', 'GROWER', 'PRE_LAY', 'LAYER', 'POST_LAY'],
    TURKEY:   ['STARTER', 'GROWER', 'FINISHER'],
    DUCK:     ['STARTER', 'GROWER', 'FINISHER'],
    QUAIL:    ['STARTER', 'GROWER', 'LAYER'],
};

export default function CreateAiForecastDialog({ open, onClose, onSaved }) {
    const [consumerType, setConsumerType] = useState('FISHERY');
    const [cohortId, setCohortId] = useState('');
    const [species, setSpecies] = useState('');
    const [productionType, setProductionType] = useState('');
    const [growthStage, setGrowthStage] = useState('');
    const [targetQuantityKg, setTargetQuantityKg] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setConsumerType('FISHERY');
            setCohortId('');
            setSpecies('');
            setProductionType('');
            setGrowthStage('');
            setTargetQuantityKg('');
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open]);

    const { data: pondsRes } = usePonds({ page: 0, size: 200, includeStock: false });
    const ponds = pondsRes?.content ?? [];

    const speciesUpper = species.trim().toUpperCase();
    const speciesSuggestions = SPECIES_BY_TYPE[consumerType] || [];
    const productionTypeSuggestions = PRODUCTION_TYPES_BY_SPECIES[speciesUpper] || [];
    const stageSuggestions = STAGES_BY_SPECIES[speciesUpper] || [];

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        if (!consumerType) return setError({ message: 'Consumer type is required.' });
        if (!species.trim()) return setError({ message: 'Species is required.' });
        if (species.length > 50) return setError({ message: 'Species must be 50 characters or less.' });
        if (productionType.length > 30) return setError({ message: 'Production type must be 30 characters or less.' });
        if (growthStage.length > 30) return setError({ message: 'Growth stage must be 30 characters or less.' });

        const target = Number(targetQuantityKg);
        if (!Number.isFinite(target) || target <= 0) {
            return setError({ message: 'Target quantity must be greater than 0.' });
        }

        const payload = {
            consumerType,
            cohortId: consumerType === 'FISHERY' && cohortId ? cohortId : null,
            species: species.trim().toUpperCase(),
            productionType: productionType.trim() || null,
            growthStage: growthStage.trim() || null,
            targetQuantityKg: target,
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
            description="Ask the AI to propose a feed formulation. Generation runs asynchronously — you'll review the result when it's ready."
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
                    onChange={(v) => {
                        setConsumerType(v);
                        // Reset species + dependents so the user never submits a
                        // mismatched combo (e.g. POULTRY + CATFISH) to the backend.
                        setCohortId('');
                        setSpecies('');
                        setProductionType('');
                        setGrowthStage('');
                    }}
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
                            {ponds.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                        <p className="text-[11px] text-muted-foreground">
                            Linking a pond helps the AI estimate headcount, average weight and biomass.
                        </p>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Species</label>
                    <Input
                        type="text"
                        required
                        list="ai-forecast-species-suggestions"
                        maxLength={50}
                        value={species}
                        onChange={(e) => setSpecies(e.target.value)}
                        placeholder="e.g. TILAPIA"
                        autoFocus
                    />
                    <datalist id="ai-forecast-species-suggestions">
                        {speciesSuggestions.map((s) => <option key={s} value={s} />)}
                    </datalist>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">
                            Production type <span className="text-muted-foreground font-normal">opt.</span>
                        </label>
                        <Input
                            type="text"
                            list="ai-forecast-productiontype-suggestions"
                            maxLength={30}
                            value={productionType}
                            onChange={(e) => setProductionType(e.target.value)}
                            placeholder="e.g. BROILER"
                        />
                        <datalist id="ai-forecast-productiontype-suggestions">
                            {productionTypeSuggestions.map((s) => <option key={s} value={s} />)}
                        </datalist>
                    </div>
                    <div className="space-y-2 min-w-0">
                        <label className="text-sm font-medium">
                            Growth stage <span className="text-muted-foreground font-normal">opt.</span>
                        </label>
                        <Input
                            type="text"
                            list="ai-forecast-stage-suggestions"
                            maxLength={30}
                            value={growthStage}
                            onChange={(e) => setGrowthStage(e.target.value)}
                            placeholder="e.g. GROWER"
                        />
                        <datalist id="ai-forecast-stage-suggestions">
                            {stageSuggestions.map((s) => <option key={s} value={s} />)}
                        </datalist>
                    </div>
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Target quantity (kg)</label>
                    <Input
                        type="number"
                        required
                        step="any"
                        min="0.0001"
                        inputMode="decimal"
                        value={targetQuantityKg}
                        onChange={(e) => setTargetQuantityKg(e.target.value)}
                        placeholder="e.g. 100"
                    />
                    <p className="text-[11px] text-muted-foreground">
                        Total feed quantity you want the AI to formulate.
                    </p>
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                        Cancel
                    </Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <Sparkles className="h-4 w-4 mr-1" />
                        {submitting ? 'Requesting…' : 'Request Forecast'}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}