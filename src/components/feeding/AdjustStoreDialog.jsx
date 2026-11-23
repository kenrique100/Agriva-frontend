import { useEffect, useState } from 'react';
import { useAdjustStore, useApplyStoreDelta } from '@/hooks/useProductions';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Warehouse } from 'lucide-react';

export default function AdjustStoreDialog({ open, store, onClose, onSaved }) {
    const { adjust: adjustAbsolute, submitting: submittingAbs, error: errAbs } = useAdjustStore();
    const { apply: adjustDelta, submitting: submittingDelta, error: errDelta } = useApplyStoreDelta();
    const submitting = submittingAbs || submittingDelta;
    const apiError = errAbs || errDelta;

    const [mode, setMode] = useState('ABSOLUTE'); // 'ABSOLUTE' | 'DELTA'
    const [quantity, setQuantity] = useState('');
    const [delta, setDelta] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) {
            setMode('ABSOLUTE');
            setQuantity('');
            setDelta('');
            setReason('');
            setError('');
        }
    }, [open]);

    const currentQty = Number(store?.quantityOnHandKg ?? 0);
    const version = store?.version;

    const targetQty = mode === 'ABSOLUTE'
        ? (quantity === '' ? null : Number(quantity))
        : (delta === '' ? null : currentQty + Number(delta));

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (reason.trim().length < 4) return setError('Reason must be at least 4 characters.');

        if (mode === 'ABSOLUTE') {
            if (targetQty == null || !Number.isFinite(targetQty) || targetQty < 0) {
                return setError('Quantity must be ≥ 0.');
            }
            try {
                const saved = await adjustAbsolute({
                    quantityOnHandKg: targetQty,
                    reason: reason.trim(),
                    expectedVersion: version ?? undefined,
                });
                onSaved?.(saved);
            } catch (err) {
                setError(extractErrorMessage(err, 'Failed to adjust store.'));
            }
            return;
        }

        // DELTA mode
        const deltaNum = delta === '' ? null : Number(delta);
        if (deltaNum == null || !Number.isFinite(deltaNum) || deltaNum === 0) {
            return setError('Delta must be a non-zero number.');
        }
        if (targetQty != null && targetQty < 0) {
            return setError('Adjustment would make the store negative.');
        }
        try {
            const saved = await adjustDelta({ deltaKg: deltaNum, reason: reason.trim() });
            onSaved?.(saved);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to apply adjustment.'));
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Warehouse className="h-5 w-5 text-primary-600" />
                        Adjust Farm Feed Store
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {(error || apiError) && (
                        <div className="text-sm bg-red-50 text-red-700 border border-red-200 rounded p-2">
                            {error || apiError}
                        </div>
                    )}

                    <div className="bg-muted/50 border rounded-md p-3 text-sm flex justify-between">
                        <span className="text-muted-foreground">Current balance:</span>
                        <span className="font-semibold">{currentQty.toLocaleString()} kg</span>
                    </div>

                    <div className="flex gap-2">
                        <button type="button" onClick={() => setMode('ABSOLUTE')}
                                className={`flex-1 h-9 rounded-md text-sm font-medium border ${mode === 'ABSOLUTE'
                                    ? 'bg-[#0B4E2E] text-white border-[#0B4E2E]'
                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
                            Set to value
                        </button>
                        <button type="button" onClick={() => setMode('DELTA')}
                                className={`flex-1 h-9 rounded-md text-sm font-medium border ${mode === 'DELTA'
                                    ? 'bg-[#0B4E2E] text-white border-[#0B4E2E]'
                                    : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'}`}>
                            Apply delta
                        </button>
                    </div>

                    {mode === 'ABSOLUTE' ? (
                        <div className="space-y-1">
                            <label className="text-sm font-medium">New balance (kg)</label>
                            <Input type="number" step="any" min="0" value={quantity}
                                   onChange={(e) => setQuantity(e.target.value)} autoFocus />
                        </div>
                    ) : (
                        <div className="space-y-1">
                            <label className="text-sm font-medium">Delta (kg) — negative for loss</label>
                            <Input type="number" step="any" value={delta}
                                   onChange={(e) => setDelta(e.target.value)}
                                   placeholder="e.g. -50 or 25" autoFocus />
                        </div>
                    )}

                    {targetQty != null && (
                        <div className="rounded-md bg-emerald-50 border border-emerald-200 p-3 text-sm">
                            <div className="flex justify-between text-emerald-900">
                                <span>New balance will be:</span>
                                <span className="font-bold">{Math.max(0, targetQty).toLocaleString()} kg</span>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Reason</label>
                        <Input value={reason} onChange={(e) => setReason(e.target.value)}
                               placeholder="e.g. physical inventory / spillage" />
                    </div>

                    <p className="text-[11px] text-gray-500">
                        Every adjustment is written to the audit trail with your user id.
                    </p>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Saving…' : 'Apply'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}