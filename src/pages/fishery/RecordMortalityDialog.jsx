import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Activity, AlertCircle, AlertTriangle, ExternalLink,
} from 'lucide-react';

const today = () => new Date().toISOString().split('T')[0];

export default function RecordMortalityDialog({
                                                  open,
                                                  onClose,
                                                  onSaved,
                                                  pondId,
                                                  pondName,
                                                  stockRows = [],
                                              }) {
    const [species, setSpecies] = useState('');
    const [quantity, setQuantity] = useState('');
    const [recordedAt, setRecordedAt] = useState(today());
    const [suspectedCause, setSuspectedCause] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Only species with live stock can be subject to mortality
    const availableSpecies = useMemo(
        () => stockRows.filter((s) => Number(s.quantity) > 0),
        [stockRows]
    );

    useEffect(() => {
        if (open) {
            setSpecies(availableSpecies[0]?.species || '');
            setQuantity('');
            setRecordedAt(today());
            setSuspectedCause('');
            setError(null);
        }
    }, [open, availableSpecies]);

    const selectedStock = availableSpecies.find((s) => s.species === species);
    const availableCount = Number(selectedStock?.quantity ?? 0);
    const qtyNum = Number(quantity);
    const qtyValid = Number.isFinite(qtyNum) && qtyNum > 0;
    const exceeds = qtyValid && qtyNum > availableCount;

    const validate = () => {
        if (!species) return 'Species is required.';
        if (!qtyValid) return 'Quantity must be greater than 0.';
        if (!Number.isInteger(qtyNum)) return 'Quantity must be a whole number of fish.';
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
            species,
            quantity: qtyNum,
            recordedAt,
            suspectedCause: suspectedCause.trim() || null,
        };

        setSubmitting(true);
        try {
            const res = await api.post(`/fishery/ponds/${pondId}/mortality`, payload);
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

        if (status === 422 && data?.errors?.species) {
            setError({
                message: data.message || 'Insufficient pond stock.',
                details: {
                    species: data.errors.species,
                    requested: data.errors.requested,
                    available: data.errors.available,
                },
            });
            return;
        }

        setError({ message: extractErrorMessage(err, 'Failed to record mortality.') });
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5 text-red-600" />
                        Record Mortality — {pondName}
                    </DialogTitle>
                </DialogHeader>

                {availableSpecies.length === 0 ? (
                    <div className="pt-4 space-y-4">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                This pond has no live stock to record mortality against. Add stock
                                first from the Stock tab.
                            </span>
                        </div>
                        <DialogFooter>
                            <Button variant="outline" onClick={onClose}>Close</Button>
                        </DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        {error && <ErrorPanel error={error} />}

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
                                        {s.species} — {Number(s.quantity).toLocaleString()} in stock
                                    </option>
                                ))}
                            </select>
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
                                {selectedStock && (
                                    <p className="text-[11px] text-muted-foreground">
                                        Available: <strong>{availableCount.toLocaleString()}</strong>
                                    </p>
                                )}
                                {exceeds && (
                                    <p className="text-[11px] text-red-700 font-medium flex items-center gap-1">
                                        <AlertCircle className="h-3 w-3" />
                                        Exceeds available stock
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
                                placeholder="e.g. Low oxygen after heavy rain, suspected disease"
                                value={suspectedCause}
                                onChange={(e) => setSuspectedCause(e.target.value)}
                            />
                        </div>

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={submitting || !species}>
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
                    {error.details.species && (
                        <div><span className="text-red-700">Species:</span> {error.details.species}</div>
                    )}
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