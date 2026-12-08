import { useEffect, useRef, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export default function ReasonDialog({
                                         open, title, description, buttonLabel = 'Confirm', destructive = false,
                                         onClose, onConfirm, submitting = false, minLength = 4,
                                     }) {
    const [reason, setReason] = useState('');
    const [error, setError] = useState('');
    const wasOpenRef = useRef(false);

    useEffect(() => {
        if (open && !wasOpenRef.current) {
            setReason('');
            setError('');
        }
        wasOpenRef.current = open;
    }, [open]);

    const handleSubmit = () => {
        if (reason.trim().length < minLength) {
            setError(`Reason must be at least ${minLength} characters.`);
            return;
        }
        onConfirm?.(reason.trim());
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle>{title}</DialogTitle>
                    {description && <DialogDescription>{description}</DialogDescription>}
                </DialogHeader>
                <div className="space-y-3 pt-2">
                    <div className="space-y-1">
                        <label className="text-sm font-medium">Reason</label>
                        <textarea
                            rows={3}
                            maxLength={500}
                            className="w-full rounded-md border border-input px-3 py-2 text-sm resize-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                            value={reason}
                            onChange={(e) => { setReason(e.target.value); setError(''); }}
                            placeholder="e.g. Entered by mistake"
                        />
                        {error && <p className="text-xs text-red-600">{error}</p>}
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button
                        onClick={handleSubmit}
                        disabled={submitting || reason.trim().length < minLength}
                        className={destructive ? 'bg-red-600 hover:bg-red-700 text-white' : ''}
                    >
                        {submitting ? 'Saving…' : buttonLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}