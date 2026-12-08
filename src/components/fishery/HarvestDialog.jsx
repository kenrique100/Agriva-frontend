import { useEffect, useMemo, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { useWithdrawal } from '@/hooks/useWithdrawal';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, AlertTriangle, Package } from 'lucide-react';

export default function HarvestDialog({ open, onClose, onSaved, pondId, pondName, stockRows = [] }) {
    const [species, setSpecies] = useState('');
    const [quantity, setQuantity] = useState('');
    const [totalWeightKg, setTotalWeightKg] = useState('');
    const [harvestedAt, setHarvestedAt] = useState(todayLocal());
    const [buyer, setBuyer] = useState('');
    const [notes, setNotes] = useState('');
    const [overrideWithdrawal, setOverrideWithdrawal] = useState(false);
    const [overrideReason, setOverrideReason] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const { data: withdrawal } = useWithdrawal(open ? pondId : null);
    const inWithdrawal = !!withdrawal?.inWithdrawal;
    const withdrawalEndsOn = withdrawal?.endsOn;

    const availableSpecies = useMemo(
        () => (stockRows || []).filter((s) => Number(s.quantity) > 0),
        [stockRows]
    );

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setSpecies(availableSpecies[0]?.species || '');
            setQuantity('');
            setTotalWeightKg('');
            setHarvestedAt(todayLocal());
            setBuyer('');
            setNotes('');
            setOverrideWithdrawal(false);
            setOverrideReason('');
            setError('');
        }
        wasOpenRef.current = open;
    }, [open, availableSpecies]);

    const selected = availableSpecies.find((s) => s.species === species);
    const available = Number(selected?.quantity ?? 0);
    const qtyNum = Number(quantity);
    const validQty = Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= available;
    const canSubmit = validQty
        && (!inWithdrawal || (overrideWithdrawal && overrideReason.trim().length >= 4));

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        if (!species) return setError('Species is required.');
        if (!validQty) return setError(`Quantity must be between 1 and ${available}.`);
        if (isFutureLocal(harvestedAt)) return setError('Date cannot be in the future.');
        if (inWithdrawal && !overrideWithdrawal) return setError('Withdrawal is active. Override or wait until it ends.');
        if (inWithdrawal && overrideReason.trim().length < 4) return setError('Override reason must be at least 4 characters.');

        setSubmitting(true);
        try {
            const payload = {
                species, quantity: qtyNum,
                totalWeightKg: totalWeightKg === '' ? null : Number(totalWeightKg),
                harvestedAt,
                buyer: buyer.trim() || null,
                notes: notes.trim() || null,
                overrideWithdrawal: inWithdrawal && overrideWithdrawal,
                overrideReason: inWithdrawal && overrideWithdrawal ? overrideReason.trim() : null,
            };
            const res = await api.post(`/fishery/ponds/${pondId}/harvests`, payload);
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to record harvest.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Package className="h-5 w-5 text-amber-600" />
                        Harvest — {pondName}
                    </DialogTitle>
                    <DialogDescription>Record fish taken out of this pond.</DialogDescription>
                </DialogHeader>

                {availableSpecies.length === 0 ? (
                    <div className="space-y-4 py-2">
                        <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>This pond has no live stock to harvest.</span>
                        </div>
                        <DialogFooter><Button variant="outline" onClick={onClose}>Close</Button></DialogFooter>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                        {inWithdrawal && (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
                                <div className="flex items-start gap-2">
                                    <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
                                    <div>
                                        <p className="font-medium">Withdrawal active until {withdrawalEndsOn}.</p>
                                        <p className="text-xs mt-1">Harvesting during withdrawal is a food-safety violation unless explicitly authorised.</p>
                                    </div>
                                </div>
                            </div>
                        )}

                        {error && (
                            <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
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
                                        {s.species} — {Number(s.quantity).toLocaleString()} available
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Quantity (fish)</label>
                                <Input
                                    type="number" step="1" min="1" max={available} required
                                    value={quantity}
                                    onChange={(e) => setQuantity(e.target.value)}
                                />
                                <p className="text-[11px] text-muted-foreground">Max: {available.toLocaleString()}</p>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Total weight (kg)</label>
                                <Input
                                    type="number" step="any" min="0.001"
                                    value={totalWeightKg}
                                    onChange={(e) => setTotalWeightKg(e.target.value)}
                                    placeholder="optional"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input
                                    type="date" required max={todayLocal()}
                                    value={harvestedAt}
                                    onChange={(e) => setHarvestedAt(e.target.value)}
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Buyer</label>
                                <Input
                                    type="text" maxLength={100}
                                    value={buyer}
                                    onChange={(e) => setBuyer(e.target.value)}
                                    placeholder="optional"
                                />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Notes</label>
                            <Input
                                type="text" maxLength={500}
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="optional"
                            />
                        </div>

                        {inWithdrawal && (
                            <div className="space-y-2 rounded-md border border-amber-200 bg-amber-50 p-3">
                                <label className="flex items-start gap-2 text-sm font-medium text-amber-900">
                                    <input
                                        type="checkbox"
                                        className="mt-0.5"
                                        checked={overrideWithdrawal}
                                        onChange={(e) => setOverrideWithdrawal(e.target.checked)}
                                    />
                                    <span>Override withdrawal (requires reason)</span>
                                </label>
                                {overrideWithdrawal && (
                                    <Input
                                        type="text" maxLength={500}
                                        value={overrideReason}
                                        onChange={(e) => setOverrideReason(e.target.value)}
                                        placeholder="Reason (min 4 chars, logged)"
                                    />
                                )}
                            </div>
                        )}

                        <DialogFooter>
                            <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                            <Button type="submit" disabled={submitting || !canSubmit}>
                                {submitting ? 'Recording…' : 'Record Harvest'}
                            </Button>
                        </DialogFooter>
                    </form>
                )}
            </DialogContent>
        </Dialog>
    );
}