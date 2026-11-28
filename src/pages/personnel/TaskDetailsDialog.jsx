import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from '@/utils/formatters';
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';
import { Timer } from 'lucide-react';

function computeRemainingMs(task, nowMs) {
    if (task.status !== 'IN_PROGRESS') return null;
    if (!task.expectedHours || task.expectedHours <= 0) return null;
    if (!task.lastResumeTime) return null;

    const resumeMs = new Date(task.lastResumeTime).getTime();
    if (!Number.isFinite(resumeMs)) return null;

    const expectedMs = task.expectedHours * 3600000;
    const workedMs = (task.totalWorkedMinutes || 0) * 60000;
    const currentSegmentMs = Math.max(0, nowMs - resumeMs);
    return expectedMs - workedMs - currentSegmentMs;
}

function formatRemaining(ms) {
    if (ms == null) return '—';
    const abs = Math.abs(ms);
    const h = Math.floor(abs / 3600000);
    const m = Math.floor((abs % 3600000) / 60000);
    const s = Math.floor((abs % 60000) / 1000);
    const core = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    return ms < 0 ? `-${core}` : core;
}

export default function TaskDetailsDialog({ open, onClose, task }) {
    const [nowMs, setNowMs] = useState(() => Date.now());

    // Ticker only runs while the dialog is open on an IN_PROGRESS task.
    useEffect(() => {
        if (!task || task.status !== 'IN_PROGRESS') return;
        const id = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(id);
    }, [task]);

    if (!task) return null;

    const remainingMs = computeRemainingMs(task, nowMs);
    const isOvertime = remainingMs != null && remainingMs < 0;

    return (
        <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
            <DialogContent className="sm:max-w-[450px]">
                <DialogHeader><DialogTitle>Task Details</DialogTitle></DialogHeader>
                <div className="space-y-5 py-4 text-sm">
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Title</p>
                        <p className="font-semibold text-base text-gray-900">{task.title}</p>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Description</p>
                        <p className="text-gray-700 leading-relaxed">{task.description || 'No description provided.'}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Assignee</p>
                            <p className="font-medium text-gray-900">{task.personnelName || '—'}</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Deadline</p>
                            <p className="font-medium text-gray-900">{formatDate(task.deadline)}</p>
                        </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Expected Hours</p>
                            <p className="font-medium text-gray-900">{task.expectedHours || '—'} h</p>
                        </div>
                        <div>
                            <p className="text-muted-foreground text-xs uppercase font-semibold mb-1">Actual Hours</p>
                            <p className="font-medium text-gray-900">{(task.actualHours ?? 0).toFixed(1)} h</p>
                        </div>
                    </div>

                    {remainingMs != null && (
                        <div className={`rounded-lg p-3 flex items-center gap-2 ${
                            isOvertime
                                ? 'bg-red-50 border border-red-200'
                                : 'bg-emerald-50 border border-emerald-200'
                        }`}>
                            <Timer className={`h-4 w-4 ${isOvertime ? 'text-red-600' : 'text-emerald-600'}`} />
                            <div>
                                <p className={`text-xs font-semibold uppercase ${isOvertime ? 'text-red-700' : 'text-emerald-700'}`}>
                                    {isOvertime ? 'Overtime' : 'Time remaining'}
                                </p>
                                <p className={`text-lg font-mono font-bold ${isOvertime ? 'text-red-700' : 'text-emerald-700'}`}>
                                    {formatRemaining(remainingMs)}
                                </p>
                            </div>
                        </div>
                    )}

                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold mb-2">Status</p>
                        <TaskStatusBadge status={task.status} isValidated={task.isValidated} />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}