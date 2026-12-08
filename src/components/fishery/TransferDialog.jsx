import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { usePonds } from '@/hooks/usePonds';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, ArrowRightLeft } from 'lucide-react';
import Stepper from './Stepper';

export default function TransferDialog({ open, onClose, onSaved, pondId, stockRow }) {
    const [toPondId, setToPondId] = useState('');
    const [quantity, setQuantity] = useState('');
    const [averageWeightG, setAverageWeightG] = useState('');
    const [occurredOn, setOccurredOn] = useState(todayLocal());
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const { data: pondsRes } = usePonds({ page: 0, size: 100, includeStock: false });
    const otherPonds = (pondsRes?.content || []).filter((p) => p.id !== pondId && p.active !== false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setToPondId('');
            setQuantity('');
            setAverageWeightG(stockRow?.averageWeightG != null ? String(stockRow.averageWeightG) : '');
            setOccurredOn(todayLocal());
            setReason('');
            setError('');
        }
        wasOpenRef.current = open;
    }, [open, stockRow]);

    const available = Number(stockRow?.quantity ?? 0);
    const qtyNum = Number(quantity);
    const valid = toPondId && Number.isInteger(qtyNum) && qtyNum > 0 && qtyNum <= available;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        if (!toPondId) return setError('Please select a destination pond.');
        if (!valid) return setError(`Quantity must be a whole number between 1 and ${available}.`);
        if (isFutureLocal(occurredOn)) return setError('Date cannot be in the future.');

        setSubmitting(true);
        try {
            await api.post(`/fishery/ponds/${pondId}/transfers`, {
                toPondId, species: stockRow.species, quantity: qtyNum,
                averageWeightG: averageWeightG === '' ? null : Number(averageWeightG),
                occurredOn, reason: reason.trim() || null,
            });
            onSaved?.();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to transfer stock.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <ArrowRightLeft className="h-5 w-5 text-violet-600" />
                        Transfer {stockRow?.species}
                    </DialogTitle>
                    <DialogDescription>
                        Move fish from this pond to another active pond on the farm.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {error && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
                        </div>
                    )}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Destination pond</label>
                        <select
                            required
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={toPondId}
                            onChange={(e) => setToPondId(e.target.value)}
                        >
                            <option value="">— Select a pond —</option>
                            {otherPonds.map((p) => (
                                <option key={p.id} value={p.id}>{p.name}</option>
                            ))}
                        </select>
                    </div>

                    <Stepper
                        label="Quantity"
                        value={quantity}
                        onChange={setQuantity}
                        min={1}
                        max={available}
                        step={1}
                        unit="fish"
                    />

                    <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Avg weight (g)</label>
                            <Input
                                type="number" step="any" min="0.01"
                                value={averageWeightG}
                                onChange={(e) => setAverageWeightG(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Date</label>
                            <Input
                                type="date" max={todayLocal()}
                                value={occurredOn}
                                onChange={(e) => setOccurredOn(e.target.value)}
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Reason <span className="text-muted-foreground font-normal">optional</span>
                        </label>
                        <Input
                            type="text" maxLength={500}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. split overcrowded pond"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting || !valid}>
                            {submitting ? 'Transferring…' : 'Transfer'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}