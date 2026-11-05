import { useState, useEffect } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const ACTIVITY_TYPES = ['IRRIGATION', 'FERTILIZER', 'PESTICIDE', 'WEEDING', 'PLANTING', 'SCOUTING', 'OTHER'];

export default function LogActivityDialog({ open, onClose, cycleId, onSaved, activity }) {
    const [form, setForm] = useState({ activityType: 'IRRIGATION', activityDate: new Date().toISOString().split('T')[0], notes: '' });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (open) {
            if (activity) {
                setForm({
                    activityType: activity.activityType,
                    activityDate: activity.activityDate,
                    notes: activity.notes || '',
                });
            } else {
                setForm({ activityType: 'IRRIGATION', activityDate: new Date().toISOString().split('T')[0], notes: '' });
            }
            setError('');
        }
    }, [open, activity]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                activityType: form.activityType,
                activityDate: form.activityDate,
                notes: form.notes || null,
            };

            if (activity) {
                await api.put(`/crops/cycles/${cycleId}/activities/${activity.id}`, payload);
            } else {
                await api.post(`/crops/cycles/${cycleId}/activities`, payload);
            }
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, `Failed to ${activity ? 'update' : 'log'} activity`));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[400px]">
                <DialogHeader>
                    <DialogTitle>{activity ? 'Edit Activity' : 'Log Field Activity'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Activity Type</label>
                        <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.activityType} onChange={e => setForm({ ...form, activityType: e.target.value })}>
                            {ACTIVITY_TYPES.map(t => <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>)}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Date</label>
                        <Input type="date" required value={form.activityDate} onChange={e => setForm({ ...form, activityDate: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Notes</label>
                        <Input value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Details..." />
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}