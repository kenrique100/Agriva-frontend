import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Scale, AlertCircle, AlertTriangle, Info } from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

export default function RecordWeightSampleDialog({
                                                     open,
                                                     onClose,
                                                     onSaved,
                                                     batch,
                                                 }) {
    const [averageWeightG, setAverageWeightG] = useState('');
    const [sampleSize, setSampleSize] = useState('');
    const [sampledAt, setSampledAt] = useState(today());
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const isActive = batch?.status === 'ACTIVE';
    const currentAvg = batch?.averageWeightG != null ? Number(batch.averageWeightG) : null;
    const hasBaseline = batch?.initialAvgWeightG != null;

    useEffect(() => {
        if (open) {
            setAverageWeightG('');
            setSampleSize('');
            setSampledAt(today());
            setError('');
        }
    }, [open]);

    const newAvgNum = Number(averageWeightG);
    const newAvgValid = Number.isFinite(newAvgNum) && newAvgNum > 0;
    const avgDelta = newAvgValid && currentAvg != null ? newAvgNum - currentAvg : null;
    const willSeedBaseline = !hasBaseline && newAvgValid;

    const validate = () => {
        if (!isActive) return 'Cannot record weight samples on a non-ACTIVE batch.';
        if (!newAvgValid) return 'Average weight must be greater than 0.';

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
        setError('');

        const v = validate();
        if (v) { setError(v); return; }

        const payload = {
            averageWeightG: newAvgNum,
            sampleSize: Number(sampleSize),
            sampledAt,
        };

        setSubmitting(true);
        try {
            const res = await api.post(
                `/poultry/batches/${batch.id}/weights`,
                payload
            );
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to record weight sample.'));
        } finally {
            setSubmitting(false);
        }
    };

    if (!batch) return null;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[480px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Scale className="h-5 w-5 text-emerald-600" />
                        Record Weight Sample
                    </DialogTitle>
                </DialogHeader>

                {!isActive ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                Weight samples can only be recorded on <strong>ACTIVE</strong> batches.
                                Current status: <strong>{batch.status}</strong>.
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
                                <span>{error}</span>
                            </div>
                        )}

                        {willSeedBaseline && (
                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900 flex items-start gap-2">
                                <Info className="h-4 w-4 mt-0.5 shrink-0" />
                                <span>
                                    This is the <strong>first</strong> sample for this batch. It will also seed
                                    the FCR baseline (<code className="bg-emerald-100 px-1 rounded">initialAvgWeightG</code>).
                                </span>
                            </div>
                        )}

                        <div className="rounded-md border bg-muted/40 p-3 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Current avg weight:</span>
                                <span className="font-medium">
                                    {currentAvg != null
                                        ? `${currentAvg.toLocaleString()} g`
                                        : '—'}
                                </span>
                            </div>
                            {hasBaseline && (
                                <div className="flex items-center justify-between mt-1">
                                    <span className="text-muted-foreground">Baseline (initial):</span>
                                    <span className="text-sm">
                                        {Number(batch.initialAvgWeightG).toLocaleString()} g
                                    </span>
                                </div>
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Average Weight (g)</label>
                                <Input
                                    type="number"
                                    step="any"
                                    min="0.01"
                                    required
                                    placeholder="e.g. 1200"
                                    value={averageWeightG}
                                    onChange={(e) => setAverageWeightG(e.target.value)}
                                />
                                {avgDelta != null && (
                                    <p className={`text-[11px] font-medium ${
                                        avgDelta > 0 ? 'text-emerald-700' : 'text-red-700'
                                    }`}>
                                        {avgDelta > 0 ? '+' : ''}{avgDelta.toLocaleString(undefined, {
                                        maximumFractionDigits: 2,
                                    })} g vs current
                                    </p>
                                )}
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
                                <p className="text-[11px] text-muted-foreground">
                                    How many birds were weighed
                                </p>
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

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting ? 'Recording…' : 'Record Sample'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}