import { useState } from 'react';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { CheckCircle2, XCircle } from "lucide-react";

export default function TaskValidationDialog({ open, onClose, task, onSaved }) {
    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);

    const handle = async (approve) => {
        setSubmitting(true);
        setError('');
        try {
            await api.post(`/tasks/${task.id}/validate`, { approve });
            onSaved();
        } catch (err) {
            setError(extractErrorMessage(err, 'Validation failed'));
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={(o) => !submitting && !o && onClose()}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader><DialogTitle>Validate Task</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-4">
                    <div className="bg-gray-50 rounded-lg p-4">
                        <p className="font-medium text-gray-900">{task.title}</p>
                        <p className="text-sm text-gray-500 mt-1">by {task.personnelName}</p>
                        <p className="text-sm text-gray-600 mt-2">
                            Time tracked: <strong>{task.actualHours?.toFixed(1) || '0'}h</strong> of {task.expectedHours || '—'}h expected
                        </p>
                    </div>
                    {error && <div className="text-red-600 text-sm bg-red-50 p-2 rounded">{error}</div>}

                    <DialogFooter className="flex-col sm:flex-row gap-2">
                        <Button variant="outline" onClick={onClose} disabled={submitting}>Cancel</Button>
                        <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50"
                                onClick={() => handle(false)} disabled={submitting}>
                            <XCircle className="h-4 w-4 mr-1" /> Reject
                        </Button>
                        <Button className="bg-primary-600 hover:bg-primary-700"
                                onClick={() => handle(true)} disabled={submitting}>
                            <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}