import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shell, AlertCircle, AlertTriangle } from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];
const EGG_SPECIES = new Set(['LAYER', 'DUCK']);

export default function RecordEggsDialog({
                                             open,
                                             onClose,
                                             onSaved,
                                             batch,
                                         }) {
    const [eggsCollected, setEggsCollected] = useState('');
    const [brokenEggs, setBrokenEggs] = useState('');
    const [recordedAt, setRecordedAt] = useState(today());
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const isActive = batch?.status === 'ACTIVE';
    const isEggSpecies = EGG_SPECIES.has(batch?.species);

    useEffect(() => {
        if (open) {
            setEggsCollected('');
            setBrokenEggs('');
            setRecordedAt(today());
            setError('');
        }
    }, [open]);

    const collectedNum = Number(eggsCollected);
    const brokenNum = brokenEggs === '' ? 0 : Number(brokenEggs);
    const brokenExceeds = Number.isFinite(brokenNum)
        && Number.isFinite(collectedNum)
        && brokenNum > collectedNum;

    const validate = () => {
        if (!isActive) return 'Cannot record eggs on a non-ACTIVE batch.';
        if (!isEggSpecies) return `Egg production is only valid for LAYER/DUCK (this is ${batch.species}).`;

        if (!Number.isInteger(collectedNum) || collectedNum < 0) {
            return 'Eggs collected must be a non-negative whole number.';
        }
        if (brokenEggs !== '' && (!Number.isInteger(brokenNum) || brokenNum < 0)) {
            return 'Broken eggs must be a non-negative whole number.';
        }
        if (brokenExceeds) {
            return `Broken eggs (${brokenNum}) cannot exceed eggs collected (${collectedNum}).`;
        }
        if (!recordedAt) return 'Date is required.';
        if (new Date(recordedAt) > new Date()) return 'Date cannot be in the future.';
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        const v = validate();
        if (v) { setError(v); return; }

        const payload = {
            eggsCollected: collectedNum,
            brokenEggs: brokenEggs === '' ? 0 : brokenNum,
            recordedAt,
        };

        setSubmitting(true);
        try {
            const res = await api.post(
                `/poultry/batches/${batch.id}/eggs`,
                payload
            );
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to record egg production.'));
        } finally {
            setSubmitting(false);
        }
    };

    if (!batch) return null;

    const notAllowed = !isActive || !isEggSpecies;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[450px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Shell className="h-5 w-5 text-amber-600" />
                        Record Egg Production
                    </DialogTitle>
                </DialogHeader>

                {notAllowed ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                {!isActive
                                    ? <>Egg production requires an <strong>ACTIVE</strong> batch (current status: <strong>{batch.status}</strong>).</>
                                    : <>Egg production is only valid for <strong>LAYER</strong> and <strong>DUCK</strong> batches. This batch is <strong>{batch.species}</strong>.</>
                                }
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

                        <div className="rounded-md border bg-muted/40 p-3 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Species:</span>
                                <span className="font-medium">{batch.species}</span>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                                <span className="text-muted-foreground">Current birds:</span>
                                <span className="font-medium">
                                    {Number(batch.currentCount).toLocaleString()}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Eggs Collected</label>
                                <Input
                                    type="number"
                                    step="1"
                                    min="0"
                                    required
                                    placeholder="e.g. 400"
                                    value={eggsCollected}
                                    onChange={(e) => setEggsCollected(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">
                                    Broken Eggs <span className="text-muted-foreground font-normal">optional</span>
                                </label>
                                <Input
                                    type="number"
                                    step="1"
                                    min="0"
                                    placeholder="0"
                                    value={brokenEggs}
                                    onChange={(e) => setBrokenEggs(e.target.value)}
                                />
                                {brokenExceeds && (
                                    <p className="text-[11px] text-red-700 font-medium">
                                        Cannot exceed eggs collected
                                    </p>
                                )}
                            </div>
                        </div>

                        {collectedNum > 0 && (
                            <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-900">
                                <div className="flex items-center justify-between">
                                    <span>Net good eggs:</span>
                                    <strong>
                                        {Math.max(0, collectedNum - brokenNum).toLocaleString()}
                                    </strong>
                                </div>
                                {brokenNum > 0 && (
                                    <p className="text-xs text-emerald-800 mt-0.5">
                                        ({collectedNum.toLocaleString()} − {brokenNum.toLocaleString()} broken)
                                    </p>
                                )}
                            </div>
                        )}

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Recorded On</label>
                            <Input
                                type="date"
                                required
                                max={today()}
                                value={recordedAt}
                                onChange={(e) => setRecordedAt(e.target.value)}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting ? 'Recording…' : 'Record Eggs'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}