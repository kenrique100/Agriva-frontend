import { useEffect, useState } from 'react';
import { Loader2, XCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function AiForecastRejectionDialog({ open, forecast, onClose, onConfirm, submitting }) {
    const [reason, setReason] = useState('');

    useEffect(() => {
        if (open) setReason('');
    }, [open]);

    if (!forecast) return null;

    const trimmed = reason.trim();
    const valid = trimmed.length >= 4 && trimmed.length <= 500;

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[440px]">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <XCircle className="h-5 w-5 text-red-600" /> Reject AI Forecast
                    </DialogTitle>
                </DialogHeader>

                <div className="space-y-3 pt-2 text-sm">
                    <p className="text-muted-foreground">
                        Rejecting discards this proposal. The record stays for audit, but it cannot be approved later.
                    </p>
                    <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">
                            Reason (4–500 characters)
                        </label>
                        <Input
                            type="text"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            placeholder="e.g. Wrong ingredient mix, need higher protein"
                            maxLength={500}
                            autoFocus
                        />
                        {reason.length > 0 && trimmed.length < 4 && (
                            <p className="text-xs text-red-600">Reason must be at least 4 characters.</p>
                        )}
                    </div>
                </div>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                    <Button
                        onClick={() => onConfirm(trimmed)}
                        disabled={!valid || submitting}
                        variant="destructive"
                    >
                        {submitting && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                        {submitting ? 'Rejecting…' : 'Reject'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}