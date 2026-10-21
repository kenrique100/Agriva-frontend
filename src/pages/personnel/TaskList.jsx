import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFetch } from '@/hooks/useFetch';
import { useOwnPersonnel } from '@/hooks/usePersonnel';
import { formatDate } from '@/utils/formatters';
import { Plus, Play, Square, RotateCcw, Send, X as XIcon, CheckCircle2, XCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';
import TaskTimerBadge from '@/components/personnel/TaskTimerBadge';
import TaskCreateDialog from './TaskCreateDialog';
import TaskValidationDialog from './TaskValidationDialog';
import api from '@/services/api';
import { extractErrorMessage } from '@/utils/formatters';

export default function TaskList() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const { data: ownProfile } = useOwnPersonnel();
    const ownPersonnelId = ownProfile?.personnel?.id;

    const { data: response, loading, refetch } = useFetch('/tasks');
    const tasks = response?.content || [];

    const [showCreate, setShowCreate] = useState(false);
    const [validatingTask, setValidatingTask] = useState(null);
    const [flash, setFlash] = useState(null);

    const doAction = async (taskId, action) => {
        try {
            await api.put(`/tasks/${taskId}/action`, { action });
            setFlash({ type: 'success', text: `Task ${action.toLowerCase()} succeeded` });
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Action failed') });
        }
    };

    const canAct = (t) => {
        if (isMaster) return true;
        return t.personnelId === ownPersonnelId;
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight">Tasks</h2>
                    <p className="text-sm text-gray-500 mt-1">
                        {isMaster ? 'Assign, validate, and track tasks across your farm.' : 'Start, stop, and submit your assigned tasks.'}
                    </p>
                </div>
                {isMaster && (
                    <Button onClick={() => setShowCreate(true)} className="bg-primary-600 hover:bg-primary-700 w-full sm:w-auto">
                        <Plus className="w-4 h-4 mr-2" /> New Task
                    </Button>
                )}
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${
                    flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'
                }`}>
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><XIcon className="h-4 w-4" /></button>
                </div>
            )}

            <div className="rounded-md border bg-white shadow-sm overflow-x-auto">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Task</TableHead>
                            <TableHead>Assignee</TableHead>
                            <TableHead>Deadline</TableHead>
                            <TableHead>Time</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Actions</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8">Loading...</TableCell></TableRow>
                        ) : tasks.length === 0 ? (
                            <TableRow><TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No tasks</TableCell></TableRow>
                        ) : tasks.map(t => (
                            <TableRow key={t.id}>
                                <TableCell className="font-medium">
                                    {t.title}
                                    <div className="text-xs text-gray-500 truncate max-w-[200px]">{t.description}</div>
                                </TableCell>
                                <TableCell className="text-sm">{t.personnelName || '—'}</TableCell>
                                <TableCell className="text-sm">{formatDate(t.deadline)}</TableCell>
                                <TableCell>
                                    <div className="text-sm">{t.actualHours?.toFixed(1) || '0'} / {t.expectedHours || '—'} h</div>
                                    {t.status === 'IN_PROGRESS' && <TaskTimerBadge startTime={t.lastResumeTime} />}
                                </TableCell>
                                <TableCell><TaskStatusBadge status={t.status} isValidated={t.isValidated} /></TableCell>
                                <TableCell className="text-right">
                                    <div className="flex justify-end gap-1">
                                        {canAct(t) && t.status === 'PENDING' && (
                                            <Button variant="ghost" size="icon" title="Start" onClick={() => doAction(t.id, 'START')}>
                                                <Play className="h-4 w-4 text-emerald-600" />
                                            </Button>
                                        )}
                                        {canAct(t) && t.status === 'IN_PROGRESS' && !t.isSubmitted && (
                                            <Button variant="ghost" size="icon" title="Stop" onClick={() => doAction(t.id, 'STOP')}>
                                                <Square className="h-4 w-4 text-amber-600" />
                                            </Button>
                                        )}
                                        {canAct(t) && t.status === 'STOPPED' && (
                                            <Button variant="ghost" size="icon" title="Continue" onClick={() => doAction(t.id, 'CONTINUE')}>
                                                <RotateCcw className="h-4 w-4 text-blue-600" />
                                            </Button>
                                        )}
                                        {canAct(t) && t.status === 'IN_PROGRESS' && !t.isSubmitted && (
                                            <Button variant="ghost" size="icon" title="Submit" onClick={() => doAction(t.id, 'SUBMIT')}>
                                                <Send className="h-4 w-4 text-primary-600" />
                                            </Button>
                                        )}
                                        {isMaster && t.isSubmitted && t.status === 'IN_PROGRESS' && (
                                            <Button variant="ghost" size="icon" title="Validate" onClick={() => setValidatingTask(t)}>
                                                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                            </Button>
                                        )}
                                        {isMaster && !['COMPLETED','CANCELLED','UNCOMPLETED'].includes(t.status) && (
                                            <Button variant="ghost" size="icon" title="Cancel" onClick={() => doAction(t.id, 'CANCEL')}>
                                                <XCircle className="h-4 w-4 text-red-500" />
                                            </Button>
                                        )}
                                    </div>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>

            {showCreate && <TaskCreateDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
            {validatingTask && (
                <TaskValidationDialog open={!!validatingTask} onClose={() => setValidatingTask(null)}
                                      task={validatingTask} onSaved={() => { refetch(); setValidatingTask(null); }} />
            )}
        </div>
    );
}