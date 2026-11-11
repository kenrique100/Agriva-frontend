import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Activity, AlertCircle, AlertTriangle, Lock } from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

export default function RecordPoultryMortalityDialog({
                                                         open,
                                                         onClose,
                                                         onSaved,
                                                         batch,
                                                     }) {
    const [quantity, setQuantity] = useState('');
    const [recordedAt, setRecordedAt] = useState(today());
    const [suspectedCause, setSuspectedCause] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const currentCount = Number(batch?.currentCount ?? 0);
    const isActive = batch?.status === 'ACTIVE';

    useEffect(() => {
        if (open) {
            setQuantity('');
            setRecordedAt(today());
            setSuspectedCause('');
            setError(null);
        }
    }, [open]);

    const qtyNum = Number(quantity);
    const qtyValid = Number.isFinite(qtyNum) && qtyNum > 0;
    const exceeds = qtyValid && qtyNum > currentCount;

    const validate = () => {
        if (!isActive) return 'Cannot record mortality on a non-ACTIVE batch.';
        if (!qtyValid) return 'Quantity must be greater than 0.';
        if (!Number.isInteger(qtyNum)) return 'Quantity must be a whole number of birds.';
        if (!recordedAt) return 'Date is required.';
        if (new Date(recordedAt) > new Date()) return 'Date cannot be in the future.';
        return null;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);

        const v = validate();
        if (v) { setError({ message: v }); return; }

        const payload = {
            quantity: qtyNum,
            recordedAt,
            suspectedCause: suspectedCause.trim() || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post(
                `/poultry/batches/${batch.id}/mortality`,
                payload
            );
            onSaved?.(res.data);
        } catch (err) {
            handleError(err);
        } finally {
            setSubmitting(false);
        }
    };

    const handleError = (err) => {
        const status = err.response?.status;
        const data = err.response?.data;

        if (status === 422 && data?.errors?.batch) {
            setError({
                message: data.message || 'Insufficient poultry stock.',
                details: {
                    requested: data.errors.requested,
                    available: data.errors.available,
                },
            });
            return;
        }

        if (status === 400) {
            setError({ message: data?.message || 'Request rejected by server.' });
            return;
        }

        setError({ message: extractErrorMessage(err, 'Failed to record mortality.') });
    };

    if (!batch) return null;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-red-600" />
                        Record Mortality — {batch.batchCode || `Batch ${batch.id.slice(0, 8)}`}
                    </DialogTitle>
                </DialogHeader>

                {!isActive ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                Mortality can only be recorded on <strong>ACTIVE</strong> batches.
                                Current status: <strong>{batch.status}</strong>.
                            </span>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={onClose}>Close</Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <ErrorPanel error={error} />}

                        <div className="rounded-md border bg-muted/40 p-3 text-sm">
                            <div className="flex items-center justify-between">
                                <span className="text-muted-foreground">Species:</span>
                                <span className="font-medium">{batch.species}</span>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                                <span className="text-muted-foreground">Current count:</span>
                                <span className="font-semibold">{currentCount.toLocaleString()}</span>
                            </div>
                            <div className="flex items-center justify-between mt-1">
                                <span className="text-muted-foreground">Initial count:</span>
                                <span className="text-sm">
                                    {Number(batch.initialCount).toLocaleString()}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Quantity Lost</label>
                                <Input
                                    type="number"
                                    step="1"
                                    min="1"
                                    required
                                    placeholder="e.g. 10"
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                />
                                {exceeds && (
                                    <p className="text-[11px] text-red-700 font-medium flex items-center gap-1">
                                        <AlertCircle className="h-3 w-3" />
                                        Exceeds current count ({currentCount.toLocaleString()})
                                    </p>
                                )}
                            </div>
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
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">
                                Suspected Cause <span className="text-muted-foreground font-normal">optional</span>
                            </label>
                            <textarea
                                rows={2}
                                maxLength={500}
                                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                                placeholder="e.g. Heat stress, suspected disease"
                                value={suspectedCause}
                                onChange={(e) => setSuspectedCause(e.target.value)}
                            />
                        </div>

                        <div className="rounded-md bg-slate-50 border p-2 text-[11px] text-muted-foreground flex items-start gap-2">
                            <Lock className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                            <span>
                                On submit, the batch count is decremented under a pessimistic lock.
                                Concurrent feeds or mortalities serialize safely.
                            </span>
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting}>
                                {submitting ? 'Recording…' : 'Record Mortality'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}

function ErrorPanel({ error }) {
    return (
        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            <p className="font-medium flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                {error.message}
            </p>
            {error.details && (
                <div className="mt-2 text-xs space-y-0.5 border-t border-red-200 pt-2">
                    {error.details.requested != null && (
                        <div><span className="text-red-700">Requested:</span> {error.details.requested}</div>
                    )}
                    {error.details.available != null && (
                        <div><span className="text-red-700">Available:</span> {error.details.available}</div>
                    )}
                </div>
            )}
        </div>
    );
}