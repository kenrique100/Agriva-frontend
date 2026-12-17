import { useEffect, useState } from 'react';
import { useWriteOffIngredientStock } from '@/hooks/useIngredients';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PackageX } from 'lucide-react';

export default function WriteOffStockDialog({ open, ingredient, onClose, onSaved }) {
    const { writeOff, submitting, error: apiError } = useWriteOffIngredientStock();
    const [quantity, setQuantity] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');

    useEffect(() => { if (open) { setQuantity(''); setReason(''); setError(''); } }, [open]);
    if (!ingredient) return null;

    const currentQty = Number(ingredient.currentStock?.quantityOnHand ?? 0);
    const unit = ingredient.unit || 'KG';
    const version = ingredient.currentStock?.version;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        const q = Number(quantity);
        if (!Number.isFinite(q) || q <= 0) return setError('Quantity must be > 0.');
        if (q > currentQty) return setError(`Cannot write off more than ${currentQty} ${unit}.`);
        if (reason.trim().length < 4) return setError('Reason must be at least 4 characters.');
        try {
            const updated = await writeOff(ingredient.id, {
                quantity: q,
                reason: reason.trim(),
                expectedVersion: version ?? undefined,
            });
            onSaved?.(updated);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to write off stock.'));
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <PackageX className="h-5 w-5 text-red-600" />
                        Write Off Stock — {ingredient.name}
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
                        <label className="text-sm font-medium">Quantity to write off ({unit})</label>
                        <Input type="number" step="any" min="0.0001" value={quantity}
                               onChange={(e) => setQuantity(e.target.value)} autoFocus />
                    </div>
                    <div className="space-y-1">
                        <label className="text-sm font-medium">Reason</label>
                        <Input value={reason} onChange={(e) => setReason(e.target.value)}
                               placeholder="e.g. spillage, expired, physical damage" />
                    </div>
                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={submitting} variant="destructive">
                            {submitting ? 'Writing off…' : 'Write off'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}