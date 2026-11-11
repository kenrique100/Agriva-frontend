import { useEffect, useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, X } from 'lucide-react';
import BatchStatusBadge from '@/components/poultry/BatchStatusBadge';

const STATUS_OPTIONS = [
    {
        value: 'ACTIVE',
        description: 'Flock is currently housed — contributes to house headcount.',
    },
    {
        value: 'CLOSED',
        description: 'Flock harvested or moved out — excluded from headcount.',
    },
    {
        value: 'CULLED',
        description: 'Flock culled — excluded from headcount.',
    },
];

export default function ChangeBatchStatusDialog({ open, batch, onClose, onSaved }) {
    const [status, setStatus] = useState('ACTIVE');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open && batch) {
            setStatus(batch.status || 'ACTIVE');
            setError('');
        }
    }, [open, batch]);

    if (!batch) return null;

    const noChange = status === batch.status;

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting || noChange) return;
        setError('');

        setSubmitting(true);
        try {
            const res = await api.patch(`/poultry/batches/${batch.id}/status`, { status });
            onSaved?.(res.data);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to update status.'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader>
                    <DialogTitle>Change Batch Status</DialogTitle>
                </DialogHeader>

                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && (
                        <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>
                    )}

                    <div className="rounded-md border bg-muted/30 p-3 text-sm">
                        <div className="flex justify-between items-center">
                            <span className="text-muted-foreground">Batch:</span>
                            <span className="font-medium">
                                {batch.batchCode || batch.id.slice(0, 8)}
                            </span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-muted-foreground">Species:</span>
                            <span className="font-medium">{batch.species}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                            <span className="text-muted-foreground">Current status:</span>
                            <BatchStatusBadge status={batch.status} />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">New Status</label>
                        <div className="space-y-2">
                            {STATUS_OPTIONS.map((opt) => {
                                const active = status === opt.value;
                                const isCurrent = batch.status === opt.value;
                                return (
                                    <label
                                        key={opt.value}
                                        className={`flex items-start gap-3 rounded-md border p-3 cursor-pointer transition-colors ${
                                            active
                                                ? 'border-primary-600 bg-primary-50 ring-1 ring-primary-200'
                                                : 'border-input hover:bg-muted/50'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="batch-status"
                                            value={opt.value}
                                            checked={active}
                                            onChange={(e) => setStatus(e.target.value)}
                                            className="mt-1 accent-primary-600"
                                        />
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <BatchStatusBadge status={opt.value} />
                                                {isCurrent && (
                                                    <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                                        (current)
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                {opt.description}
                                            </p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                    </div>

                    {status === 'CULLED' && (
                        <div className="rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-900 flex items-start gap-2">
                            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                            <span>
                                Culling the flock removes it from house headcount. Historical records and
                                weight samples remain but the batch can no longer record new events in most
                                workflows.
                            </span>
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>
                            <X className="h-4 w-4 mr-1" /> Cancel
                        </Button>
                        <Button type="submit" disabled={submitting || noChange}>
                            {submitting
                                ? 'Updating…'
                                : noChange
                                    ? 'No change'
                                    : `Mark as ${status}`}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}