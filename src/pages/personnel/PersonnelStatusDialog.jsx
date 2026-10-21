import { useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const STATUSES = ['ACTIVE', 'INACTIVE', 'ON_LEAVE', 'SUSPENDED', 'TERMINATED'];

export default function PersonnelStatusDialog({ open, onClose, personnelId, currentStatus, onSaved }) {
    const [status, setStatus] = useState(currentStatus || 'ACTIVE');
    const [leaveStartDate, setLeaveStartDate] = useState('');
    const [expectedReturnDate, setExpectedReturnDate] = useState('');
    const [suspensionHours, setSuspensionHours] = useState('');
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = { status };
            if (status === 'ON_LEAVE') {
                payload.leaveStartDate = leaveStartDate;
                payload.expectedReturnDate = expectedReturnDate;
            } else if (status === 'SUSPENDED') {
                if (!suspensionHours) throw new Error('Suspension duration required');
                payload.suspensionDuration = `PT${suspensionHours}H`;
            }
            await api.patch(`/personnel/${personnelId}/status`, payload);
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to change status'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader><DialogTitle>Change Personnel Status</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">New Status</label>
                        <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={status} onChange={e => setStatus(e.target.value)}>
                            {STATUSES.map(s => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
                        </select>
                    </div>

                    {status === 'ON_LEAVE' && (
                        <>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Leave Start Date</label>
                                <Input type="date" required value={leaveStartDate} onChange={e => setLeaveStartDate(e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Expected Return Date</label>
                                <Input type="date" required value={expectedReturnDate} onChange={e => setExpectedReturnDate(e.target.value)} />
                            </div>
                        </>
                    )}

                    {status === 'SUSPENDED' && (
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Suspension Duration (hours, max 720 = 30 days)</label>
                            <Input type="number" min="1" max="720" required value={suspensionHours}
                                   onChange={e => setSuspensionHours(e.target.value)} placeholder="e.g. 48" />
                        </div>
                    )}

                    {status === 'TERMINATED' && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded text-sm text-red-900">
                            Terminated personnel are purged from the system after 72 hours. This cannot be undone.
                        </div>
                    )}

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Updating…' : 'Update Status'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}