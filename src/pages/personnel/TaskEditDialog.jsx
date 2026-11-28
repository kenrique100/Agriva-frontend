import { useState, useEffect } from 'react';
import api from '@/services/api';
import { useFetch } from '@/hooks/useFetch';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function TaskEditDialog({ open, task, onClose, onSaved }) {
    const { data: personnelPage } = useFetch('/personnel?size=100');
    const personnel = personnelPage?.content || [];

    const [form, setForm] = useState({
        personnelId: '', title: '', description: '', deadline: '', expectedHours: '',
    });
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        if (!task) return;
        setForm({
            personnelId: task.personnelId || '',
            title: task.title || '',
            description: task.description || '',
            deadline: task.deadline ? String(task.deadline).slice(0, 10) : '',
            expectedHours: task.expectedHours != null ? String(task.expectedHours) : '',
        });
        setError('');
    }, [task]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;
        setError('');

        if (!form.title.trim()) { setError('Title is required.'); return; }
        if (form.expectedHours !== '') {
            const n = parseInt(form.expectedHours, 10);
            if (!Number.isFinite(n) || n < 1) { setError('Expected hours must be at least 1.'); return; }
        }

        // Diff against the original task — only send what actually changed.
        const origTitle       = task.title || '';
        const origDesc        = task.description || '';
        const origDeadline    = task.deadline ? String(task.deadline).slice(0, 10) : '';
        const origExpected    = task.expectedHours != null ? String(task.expectedHours) : '';
        const origPersonnelId = task.personnelId || '';

        const payload = {};

        if (form.title.trim() !== origTitle) {
            payload.title = form.title.trim();
        }
        if ((form.description || '') !== origDesc) {
            payload.description = form.description || null;
        }
        // Only send deadline if a value is present AND different.
        // Empty string → omit → backend leaves the existing deadline intact.
        if (form.deadline && form.deadline !== origDeadline) {
            payload.deadline = form.deadline;
        }
        if (form.expectedHours !== origExpected) {
            payload.expectedHours = form.expectedHours === '' ? null : parseInt(form.expectedHours, 10);
        }
        // Same reasoning as deadline — only send personnelId if present AND changed.
        if (form.personnelId && form.personnelId !== origPersonnelId) {
            payload.personnelId = form.personnelId;
        }

        if (Object.keys(payload).length === 0) {
            setError('No changes to save.');
            return;
        }

        setSubmitting(true);
        try {
            await api.patch(`/tasks/${task.id}`, payload);
            onSaved?.();
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to update task'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[500px]">
                <DialogHeader><DialogTitle>Edit Task</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <div className="space-y-2">
                        <label className="text-sm font-medium">Assignee</label>
                        <select
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                            value={form.personnelId}
                            onChange={e => setForm({ ...form, personnelId: e.target.value })}
                        >
                            <option value="">Keep current assignee…</option>
                            {personnel.map(p => (
                                <option key={p.id} value={p.id}>
                                    {p.name} ({p.department?.replace(/_/g, ' ') || '—'})
                                </option>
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
                        <textarea
                            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm min-h-[80px]"
                            value={form.description}
                            onChange={e => setForm({ ...form, description: e.target.value })}
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Deadline</label>
                            <Input type="date" value={form.deadline}
                                   onChange={e => setForm({ ...form, deadline: e.target.value })} />
                            {!form.deadline && (
                                <p className="text-xs text-gray-500">Leave blank to keep current deadline.</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <label className="text-sm font-medium">Expected Hours</label>
                            <Input type="number" min="1" value={form.expectedHours}
                                   onChange={e => setForm({ ...form, expectedHours: e.target.value })} />
                        </div>
                    </div>

                    <DialogFooter>
                        <Button type="button" variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button type="submit" disabled={submitting}>{submitting ? 'Saving…' : 'Save changes'}</Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}