import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { formatDate } from '@/utils/formatters';
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';

export default function TaskDetailsDialog({ open, onClose, task }) {
    if (!task) return null;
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
                            <p className="font-medium text-gray-900">{task.personnelName}</p>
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
                            <p className="font-medium text-gray-900">{task.actualHours?.toFixed(1) || '0'} h</p>
                        </div>
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs uppercase font-semibold mb-2">Status</p>
                        <TaskStatusBadge status={task.status} isValidated={task.isValidated} />
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}