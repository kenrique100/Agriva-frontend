import { useEffect, useState } from 'react';
import api from '@/services/api.js';
import { extractErrorMessage, formatDateTime } from '@/utils/formatters.js';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog.jsx';
import { Button } from '@/components/ui/button.jsx';
import { Input } from '@/components/ui/input.jsx';
import { PackagePlus } from 'lucide-react';

export default function ReplenishStockDialog({ open, ingredient, onClose, onSaved }) {
    const [quantity, setQuantity] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            setQuantity('');
            setError('');
        }
    }, [open]);

    if (!ingredient) return null;

    const currentQty = Number(ingredient.currentStock?.quantityOnHand ?? 0);
    const unit = ingredient.unit || 'KG';
    const lastReplenished = ingredient.currentStock?.lastReplenishedAt;
    const projectedQty = currentQty + Number(quantity || 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        const num = Number(quantity);
        if (!Number.isFinite(num) || num <= 0) {
            setError('Quantity must be greater than 0.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await api.post(
                `/feeding/ingredients/${ingredient.id}/stock`,
                { quantity: num },
            );
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to replenish stock.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <PackagePlus className="h-5 w-5 text-primary-600" />
                        Replenish Stock — {ingredient.name}
                    </DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="bg-muted/50 border rounded-md p-3 text-sm space-y-1.5">
                        <div className="flex justify-between">
                            <span className="text-muted-foreground">Current stock:</span>
                            <span className="font-semibold">
                                {currentQty.toLocaleString()} {unit}
                            </span>
                        </div>
                        {lastReplenished && (
                            <div className="flex justify-between text-xs">
                                <span className="text-muted-foreground">Last replenished:</span>
                                <span>{formatDateTime(lastReplenished)}</span>
                            </div>
                        )}
                        {ingredient.currentStock?.unit && ingredient.currentStock.unit !== ingredient.unit && (
                            <p className="text-[11px] text-amber-700 pt-1">
                                ⚠ Stock unit ({ingredient.currentStock.unit}) differs from ingredient unit ({ingredient.unit}).
                            </p>
                        )}
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">
                            Quantity to add ({unit})
                        </label>
                        <Input
                            type="number"
                            step="any"
                            min="0.0001"
                            required
                            autoFocus
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="e.g. 500"
                        />
                        <p className="text-[11px] text-muted-foreground">
                            Replenishment is additive — existing stock is not replaced.
                        </p>
                    </div>

                    {quantity && Number(quantity) > 0 && (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3 text-sm">
                            <div className="flex justify-between">
                                <span className="text-emerald-900">Stock after replenish:</span>
                                <span className="font-bold text-emerald-700">
                                    {projectedQty.toLocaleString()} {unit}
                                </span>
                            </div>
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Replenishing…' : 'Replenish'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}