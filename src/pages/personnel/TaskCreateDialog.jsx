import { useState } from 'react';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function TaskCreateDialog({ open, onClose, onSaved }) {
    const { data: personnelPage } = useFetch('/personnel?size=100');
    const personnel = personnelPage?.content || [];

    const [form, setForm] = useState({
        personnelId: '', title: '', description: '', deadline: '', expectedHours: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError('');
        try {
            const payload = {
                personnelId: form.personnelId,
                title: form.title,
                description: form.description || null,
                deadline: form.deadline,
                expectedHours: form.expectedHours ? parseInt(form.expectedHours, 10) : null,
            };
            await api.post('/tasks', payload);
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to create task'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle>Create Task</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Assignee</label>
                        <select required className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                                value={form.personnelId} onChange={e => setForm({ ...form, personnelId: e.target.value })}>
                            <option value="">Select personnel…</option>
                            {personnel.map(p => (
                                <option key={p.id} value={p.id}>{p.name} ({p.department?.replace(/_/g, ' ') || '—'})</option>
                            ))}
                        </select>
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Title</label>
                        <Input type="text" required value={form.title}
                               onChange={e => setForm({ ...form, title: e.target.value })} />
                    </div>

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Description</label>
                        <textarea className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]"
                                  value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Deadline</label>
                            <Input type="date" required value={form.deadline}
                                   onChange={e => setForm({ ...form, deadline: e.target.value })} />
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Expected Hours</label>
                            <Input type="number" min="1" value={form.expectedHours}
                                   onChange={e => setForm({ ...form, expectedHours: e.target.value })} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Creating…' : 'Create'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}