import { useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { stageForWeight, stageLabel } from '@/utils/fishStages';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, AlertTriangle, Info } from 'lucide-react';
import RecordSheet from './RecordSheet';
import ChipPicker from './ChipPicker';

export default function SampleForm({ open, onClose, onSaved, pondId, pondName, stockRows = [] }) {
    const [species, setSpecies] = useState('');
    const [averageWeightG, setAverageWeightG] = useState('');
    const [sampleSize, setSampleSize] = useState('');
    const [sampledAt, setSampledAt] = useState(todayLocal());
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const availableSpecies = useMemo(
        () => (stockRows || []).filter((s) => Number(s.quantity) > 0),
        [stockRows]
    );

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setSpecies(availableSpecies[0]?.species || '');
            setAverageWeightG('');
            setSampleSize('');
            setSampledAt(todayLocal());
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open, availableSpecies]);

    const stagePreview = stageForWeight(averageWeightG);
    const currentStage = availableSpecies.find((s) => s.species === species)?.stage || null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);
        if (!species) return setError({ message: 'Species is required.' });
        const w = Number(averageWeightG);
        if (!Number.isFinite(w) || w <= 0) return setError({ message: 'Average weight must be greater than 0.' });
        const n = Number(sampleSize);
        if (!Number.isInteger(n) || n <= 0) return setError({ message: 'Sample size must be a whole number greater than 0.' });
        if (isFutureLocal(sampledAt)) return setError({ message: 'Date cannot be in the future.' });

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/samples`, {
                species, averageWeightG: w, sampleSize: n, sampledAt,
            });
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to record sample.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={`Record Sample — ${pondName || ''}`}
            description="Weigh a sample of fish to update the pond average."
        >
            {availableSpecies.length === 0 ? (
                <div className="space-y-4">
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                        <span>This pond has no live stock.</span>
                    </div>
                    <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                    {error && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error.message}</span>
                        </div>
                    )}

                    <ChipPicker
                        label="Species"
                        columns={availableSpecies.length > 1 ? 2 : 1}
                        options={availableSpecies.map((s) => ({
                            value: s.species,
                            label: s.species,
                            subLabel: s.stage ? stageLabel(s.stage) : undefined,
                        }))}
                        value={species}
                        onChange={setSpecies}
                    />

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Average weight (g)</label>
                            <Input
                                type="number" step="any" min="0.01" required
                                inputMode="decimal"
                                value={averageWeightG}
                                onChange={(e) => setAverageWeightG(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Sample size</label>
                            <Input
                                type="number" step="1" min="1" required
                                inputMode="numeric"
                                value={sampleSize}
                                onChange={(e) => setSampleSize(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Sampled on</label>
                        <Input
                            type="date" required max={todayLocal()}
                            value={sampledAt}
                            onChange={(e) => setSampledAt(e.target.value)}
                        />
                    </div>

                    {stagePreview && (
                        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-emerald-900 font-medium">Stage preview:</span>
                                <span className="font-mono text-xs font-bold text-emerald-700">
                                    {stageLabel(stagePreview)}
                                </span>
                            </div>
                            {currentStage && currentStage !== stagePreview && (
                                <p className="text-[11px] text-emerald-800 mt-1">
                                    Current: <strong>{stageLabel(currentStage)}</strong> → <strong>{stageLabel(stagePreview)}</strong>
                                </p>
                            )}
                        </div>
                    )}

                    <div className="rounded-md border bg-muted/40 p-3 text-[11px] text-muted-foreground flex items-start gap-2">
                        <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                            Stage bands: <strong>Fry</strong> &lt; 5 g · <strong>Fingerling</strong> &lt; 50 g ·
                            <strong> Juvenile</strong> &lt; 200 g · <strong>Grower</strong> &lt; 500 g ·
                            <strong> Adult / Finisher</strong> ≥ 500 g.
                        </span>
                    </div>

                    <DialogFooter className="pt-2">
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting || !species} className="min-h-[50px] flex-1 sm:flex-none">
                            {submitting ? 'Recording…' : 'Record Sample'}
                        </Button>
                    </DialogFooter>
                </form>
            )}
        </RecordSheet>
    );
}