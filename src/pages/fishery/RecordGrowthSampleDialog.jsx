import { useEffect, useMemo, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TrendingUp, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

/** Client-side preview of the stage band the backend will derive. */
function previewStage(avgWeightG) {
    const w = Number(avgWeightG);
    if (!Number.isFinite(w) || w <= 0) return null;
    if (w < 50)  return 'FINGERLING';
    if (w < 200) return 'JUVENILE';
    if (w < 500) return 'GROWER';
    return 'ADULT';
}

export default function RecordGrowthSampleDialog({
                                                     open,
                                                     onClose,
                                                     onSaved,
                                                     pondId,
                                                     pondName,
                                                     stockRows = [],
                                                 }) {
    const [species, setSpecies] = useState('');
    const [averageWeightG, setAverageWeightG] = useState('');
    const [sampleSize, setSampleSize] = useState('');
    const [sampledAt, setSampledAt] = useState(today());
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const availableSpecies = useMemo(
        () => stockRows.filter((s) => Number(s.quantity) > 0),
        [stockRows]
    );

    useEffect(() => {
        if (open) {
            setSpecies(availableSpecies[0]?.species || '');
            setAverageWeightG('');
            setSampleSize('');
            setSampledAt(today());
            setError(null);
        }
    }, [open, availableSpecies]);

    const stagePreview = previewStage(averageWeightG);
    const currentStage = availableSpecies.find((s) => s.species === species)?.stage || null;

    const validate = () => {
        if (!species) return 'Species is required.';

        const w = Number(averageWeightG);
        if (!Number.isFinite(w) || w <= 0) return 'Average weight must be greater than 0.';

        const n = Number(sampleSize);
        if (!Number.isFinite(n) || n <= 0) return 'Sample size must be greater than 0.';
        if (!Number.isInteger(n)) return 'Sample size must be a whole number.';

        if (!sampledAt) return 'Date is required.';
        if (new Date(sampledAt) > new Date()) return 'Date cannot be in the future.';
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        const v = validate();
        if (v) { setError({ message: v }); return; }

        const payload = {
            species,
            averageWeightG: Number(averageWeightG),
            sampleSize: Number(sampleSize),
            sampledAt,
        };

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/samples`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to record growth sample.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <TrendingUp className="h-5 w-5 text-emerald-600" />
                        Record Growth Sample — {pondName}
                    </DialogTitle>
                </DialogHeader>

                {availableSpecies.length === 0 ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                This pond has no live stock to sample. Add stock first from the Stock tab.
                            </span>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={onClose}>Close</Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                                <span>{error.message}</span>
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Species</label>
                            <select
                                required
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={species}
                                onChange={(e) => setSpecies(e.target.value)}
                            >
                                {availableSpecies.map((s) => (
                                    <option key={s.id} value={s.species}>
                                        {s.species}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Average Weight (g)</label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="0.01"
                                    required
                                    placeholder="e.g. 250"
                                    value={averageWeightG}
                                    onChange={(e) => setAverageWeightG(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Sample Size</label>
                                <Input
                                    type="number"
                                    step="1"
                                    min="1"
                                    required
                                    placeholder="e.g. 50"
                                    value={sampleSize}
                                    onChange={(e) => setSampleSize(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Sampled On</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={sampledAt}
                                onChange={(e) => setSampledAt(e.target.value)}
                            />
                        </div>

                        {/* Stage preview */}
                        {stagePreview && (
                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm">
                                <div className="flex items-center justify-between">
                                    <span className="text-emerald-900 font-medium">Stage preview:</span>
                                    <span className="font-mono text-xs font-bold text-emerald-700">
                                        {stagePreview}
                                    </span>
                                </div>
                                {currentStage && currentStage !== stagePreview && (
                                    <p className="text-[11px] text-emerald-800 mt-1">
                                        Current stage on this species is <strong>{currentStage}</strong> —
                                        this sample will shift it to <strong>{stagePreview}</strong>.
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="rounded-md border bg-muted/40 p-3 text-[11px] text-muted-foreground flex items-start gap-2">
                            <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                            <span>
                                Stage bands derived from average weight:
                                {' '}<strong>FINGERLING</strong> &lt; 50g · <strong>JUVENILE</strong> &lt; 200g
                                · <strong>GROWER</strong> &lt; 500g · <strong>ADULT</strong> ≥ 500g.
                            </span>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting || !species}>
                                {submitting ? 'Recording…' : 'Record Sample'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}