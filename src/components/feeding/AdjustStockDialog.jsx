import { useEffect, useState } from 'react';
import { useAdjustIngredientStock } from '@/hooks/useIngredients';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SlidersHorizontal } from 'lucide-react';

export default function AdjustStockDialog({ open, ingredient, onClose, onSaved }) {
    const { adjust, submitting, error: apiError } = useAdjustIngredientStock();
    const [quantity, setQuantity] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    useEffect(() => {
        if (open) { setQuantity(''); setReason(''); setError(''); }
    }, [open]);

    if (!ingredient) return null;

    const currentQty = Number(ingredient.currentStock?.quantityOnHand ?? 0);
    const unit = ingredient.unit || 'KG';
    const version = ingredient.currentStock?.version;
    const target = quantity === '' ? null : Number(quantity);
    const delta = target != null ? target - currentQty : null;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        if (target == null || !Number.isFinite(target) || target < 0) {
            return setError('Enter a valid quantity ≥ 0.');
        }
        if (reason.trim().length < 4) {
            return setError('Reason must be at least 4 characters.');
        }
        try {
            const updated = await adjust(ingredient.id, {
                quantityOnHand: target,
                reason: reason.trim(),
                expectedVersion: version ?? undefined,
            });
            onSaved?.(updated);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to adjust stock.'));
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <SlidersHorizontal className="h-5 w-5 text-primary-600" />
                        Adjust Stock — {ingredient.name}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {(error || apiError) && (
                        <div className="text-sm bg-red-50 text-red-700 border border-red-200 rounded p-2">
                            {error || apiError}
                        </div>
                    )}

                    <div className="bg-muted/50 border rounded-md p-3 text-sm flex justify-between">
                        <span className="text-muted-foreground">Current stock:</span>
                        <span className="font-semibold">{currentQty.toLocaleString()} {unit}</span>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Set stock to ({unit})</label>
                        <Input type="number" step="any" min="0" value={quantity}
                               onChange={(e) => setQuantity(e.target.value)} autoFocus />
                    </div>

                    {delta != null && (
                        <div className={`rounded-md p-3 text-sm border ${delta === 0
                            ? 'bg-gray-50 border-gray-200 text-gray-700'
                            : delta > 0
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                : 'bg-amber-50 border-amber-200 text-amber-800'}`}>
                            <div className="flex justify-between">
                                <span>Change:</span>
                                <span className="font-bold">
                                    {delta > 0 ? '+' : ''}{delta.toLocaleString()} {unit}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Reason</label>
                        <Input value={reason} onChange={(e) => setReason(e.target.value)}
                               placeholder="e.g. physical inventory count Q4" />
                    </div>

                    <p className="text-[11px] text-gray-500">
                        This writes an audit-trail entry (previous → new). Use “Replenish”
                        for routine stock additions; use this to correct drift.
                    </p>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Saving…' : 'Set stock'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}