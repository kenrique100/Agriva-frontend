import { useEffect, useRef, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { todayLocal, isFutureLocal } from '@/utils/dates';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { AlertCircle, Utensils } from 'lucide-react';
import RecordSheet from './RecordSheet';

export default function FeedForm({ open, onClose, onSaved, pondId, pondName }) {
    const [quantityKg, setQuantityKg] = useState('');
    const [fedAt, setFedAt] = useState(todayLocal());
    const [notes, setNotes] = useState('');
    const [error, setError] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const wasOpenRef = useRef(false);
    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setQuantityKg('');
            setFedAt(todayLocal());
            setNotes('');
            setError(null);
        }
        wasOpenRef.current = open;
    }, [open]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError(null);
        const kg = Number(quantityKg);
        if (!Number.isFinite(kg) || kg <= 0) return setError({ message: 'Quantity must be greater than 0.' });
        if (isFutureLocal(fedAt)) return setError({ message: 'Date cannot be in the future.' });

        setSubmitting(true);
        try {
            const res = await api.post('/feeding/feedings', {
                consumerType: 'FISHERY',
                consumerId: pondId,
                quantityKg: kg,
                fedAt,
                notes: notes.trim() || undefined,
            });
            onSaved?.(res.data);
        } catch (err) {
            setError({ message: extractErrorMessage(err, 'Failed to record feeding.') });
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <RecordSheet
            open={open}
            onOpenChange={(o) => !submitting && !o && onClose()}
            title={`Feed — ${pondName || ''}`}
            description="Record feed given to this pond."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800 flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" /><span>{error.message}</span>
                    </div>
                )}

                <div className="space-y-2">
                    <label className="text-sm font-medium">Quantity (kg)</label>
                    <Input
                        type="number" step="any" min="0.001" required
                        inputMode="decimal"
                        value={quantityKg}
                        onChange={(e) => setQuantityKg(e.target.value)}
                        placeholder="e.g. 12.5"
                        autoFocus
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">Date</label>
                    <Input
                        type="date" required max={todayLocal()}
                        value={fedAt}
                        onChange={(e) => setFedAt(e.target.value)}
                    />
                </div>

                <div className="space-y-2">
                    <label className="text-sm font-medium">
                        Notes <span className="text-muted-foreground font-normal">optional</span>
                    </label>
                    <Input
                        type="text" maxLength={500}
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="e.g. morning feeding"
                    />
                </div>

                <DialogFooter className="pt-2">
                    <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button type="submit" disabled={submitting} className="min-h-[50px] flex-1 sm:flex-none">
                        <Utensils className="h-4 w-4 mr-1" />
                        {submitting ? 'Saving…' : 'Record Feed'}
                    </Button>
                </DialogFooter>
            </form>
        </RecordSheet>
    );
}