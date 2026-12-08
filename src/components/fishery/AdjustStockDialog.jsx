import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, SlidersHorizontal } from 'lucide-react';

export default function AdjustStockDialog({ open, onClose, onSaved, pondId, stockRow }) {
    const [mode, setMode] = useState('new'); // 'new' | 'delta'
    const [value, setValue] = useState('');
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setMode('new');
            setValue('');
            setReason('');
            setError('');
        }
        wasOpenRef.current = open;
    }, [open]);

    const current = Number(stockRow?.quantity ?? 0);
    const num = Number(value);
    const delta = mode === 'new' ? (Number.isFinite(num) ? num - current : 0) : (Number.isFinite(num) ? num : 0);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');
        if (!Number.isFinite(num)) return setError('Enter a valid number.');
        if (mode === 'new' && num < 0) return setError('Quantity cannot be negative.');
        if (mode === 'delta' && num === 0) return setError('Delta must not be zero.');
        if (reason.trim().length < 4) return setError('Reason must be at least 4 characters.');

        const payload = {
            species: stockRow.species,
            reason: reason.trim(),
            expectedVersion: stockRow.version ?? undefined,
        };
        if (mode === 'new') payload.newQuantity = num;
        else payload.deltaQuantity = num;

        setSubmitting(true);
        try {
            await api.post(`/fishery/ponds/${pondId}/stock/adjust`, payload);
            onSaved?.();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to adjust stock.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[460px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <SlidersHorizontal className="h-5 w-5 text-gray-600" />
                        Adjust {stockRow?.species}
                    </DialogTitle>
                    <DialogDescription>
                        Current: <strong>{current.toLocaleString()}</strong> fish. Corrections are logged for audit.
                    </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-2">
                    {error && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error}</span>
                        </div>
                    )}

                    <div className="flex gap-2">
                        <button type="button" onClick={() => { setMode('new'); setValue(''); }}
                                className={`flex-1 px-3 py-2 rounded-md text-sm font-medium border ${mode === 'new' ? 'bg-primary-50 border-primary-500 text-primary-900' : 'bg-white border-gray-200 text-gray-700'}`}>
                            Set new total
                        </button>
                        <button type="button" onClick={() => { setMode('delta'); setValue(''); }}
                                className={`flex-1 px-3 py-2 rounded-md text-sm font-medium border ${mode === 'delta' ? 'bg-primary-50 border-primary-500 text-primary-900' : 'bg-white border-gray-200 text-gray-700'}`}>
                            Adjust by delta
                        </button>
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">
                            {mode === 'new' ? 'New total (fish)' : 'Delta (fish)'}
                        </label>
                        <Input
                            type="number"
                            step="1"
                            min={mode === 'new' ? 0 : undefined}
                            value={value}
                            onChange={(e) => setValue(e.target.value)}
                            placeholder={mode === 'new' ? String(current) : 'e.g. -50 or 25'}
                            autoFocus
                        />
                        {Number.isFinite(num) && (
                            <p className="text-xs text-muted-foreground">
                                New total after adjustment: <strong>{(mode === 'new' ? num : current + num).toLocaleString()}</strong>
                            </p>
                        )}
                    </div>

                    <div className="space-y-1">
                        <label className="text-sm font-medium">Reason</label>
                        <Input
                            type="text" maxLength={500}
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. physical inventory count"
                        />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>
                            {submitting ? 'Saving…' : 'Adjust'}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}