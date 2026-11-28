import { useState, useEffect, useRef, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFetch } from '@/hooks/useFetch';
import { formatDate, extractErrorMessage } from '@/utils/formatters';
import {
    Plus, Play, Pause, RotateCcw, Send, X as XIcon,
    CheckCircle2, XCircle, Upload, Search, Filter, Edit, Timer,
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import TaskStatusBadge from '@/components/personnel/TaskStatusBadge';
import TaskCreateDialog from './TaskCreateDialog';
import TaskEditDialog from './TaskEditDialog';
import TaskValidationDialog from './TaskValidationDialog';
import TaskDetailsDialog from './TaskDetailsDialog';
import api from '@/services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;

const CHART_COLORS = {
    PENDING: '#9ca3af',
    IN_PROGRESS: '#3b82f6',
    PAUSED: '#a78bfa',
    STOPPED: '#f97316',
    SUBMITTED: '#f59e0b',
    COMPLETED: '#10b981',
    UNCOMPLETED: '#ef4444',
    CANCELLED: '#6b7280',
};

const TABS = [
    { id: 'ALL', label: 'All' },
    { id: 'PENDING', label: 'Pending' },
    { id: 'IN_PROGRESS', label: 'In progress' },
    { id: 'SUBMITTED', label: 'Submitted' },
    { id: 'COMPLETED', label: 'Completed' },
    { id: 'CANCELLED', label: 'Cancelled' },
];

const FINAL_STATES = ['COMPLETED', 'CANCELLED', 'UNCOMPLETED', 'SUBMITTED'];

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

export default function TaskList() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [activeTab, setActiveTab] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);

    const { data: response, loading, refetch } = useFetch('/tasks?size=500');
    const allTasks = response?.content || [];

    const [showCreate, setShowCreate] = useState(false);
    const [editingTask, setEditingTask] = useState(null);
    const [validatingTask, setValidatingTask] = useState(null);
    const [detailsTask, setDetailsTask] = useState(null);
    const [cancelingId, setCancelingId] = useState(null);
    const [cancelBusy, setCancelBusy] = useState(false);
    const [flash, setFlash] = useState(null);
    const [uploading, setUploading] = useState(false);
    const bulkInputRef = useRef(null);

    // Single 1-second ticker shared by every IN_PROGRESS countdown.
    const [nowMs, setNowMs] = useState(() => Date.now());
    useEffect(() => {
        const hasActive = allTasks.some(t => t.status === 'IN_PROGRESS');
        if (!hasActive) return;
        const id = setInterval(() => setNowMs(Date.now()), 1000);
        return () => clearInterval(id);
    }, [allTasks]);

    const stats = useMemo(() => {
        const open = allTasks.filter(t => t.status === 'PENDING').length;
        const inProgress = allTasks.filter(t => t.status === 'IN_PROGRESS').length;
        const awaiting = allTasks.filter(t => t.status === 'SUBMITTED').length;
        const hours = allTasks.reduce((sum, t) => sum + (t.actualHours || 0), 0);
        const today = new Date();
        const overdue = allTasks.filter(t =>
            !FINAL_STATES.includes(t.status)
            && t.deadline
            && new Date(t.deadline) < today
        ).length;
        return { open, inProgress, awaiting, hours, overdue };
    }, [allTasks]);

    const filteredTasks = useMemo(() => {
        let result = allTasks;
        if (activeTab !== 'ALL') {
            result = result.filter(t => t.status === activeTab);
        }
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            result = result.filter(t =>
                t.title.toLowerCase().includes(lower)
                || (t.personnelName && t.personnelName.toLowerCase().includes(lower))
            );
        }
        return result;
    }, [allTasks, activeTab, searchTerm]);

    const totalPages = Math.ceil(filteredTasks.length / PAGE_SIZE) || 1;
    const paginatedTasks = filteredTasks.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    useEffect(() => { setPage(0); }, [activeTab, searchTerm]);

    // Clamp page if the filter/total shrinks below the current page.
    useEffect(() => {
        if (page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [page, totalPages]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const doAction = async (taskId, action) => {
        try {
            await api.put(`/tasks/${taskId}/action`, { action });
            setFlash({ type: 'success', text: `Task ${action.toLowerCase()} succeeded` });
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Action failed') });
        }
    };

    const confirmCancel = async () => {
        if (!cancelingId) return;
        setCancelBusy(true);
        try {
            await api.put(`/tasks/${cancelingId}/action`, { action: 'CANCEL' });
            setFlash({ type: 'success', text: 'Task cancelled and permanently removed' });
            setCancelingId(null);
            if (paginatedTasks.length === 1 && page > 0) {
                setPage(p => Math.max(0, p - 1));
            }
            refetch();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Action failed') });
        } finally {
            setCancelBusy(false);
        }
    };

    const handleBulk = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/tasks/bulk', body);
            const { totalRows, queued, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded ${totalRows} rows — queued ${queued}, failed ${failed}` });
            setTimeout(refetch, 5000);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed') });
        } finally {
            setUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const chartData = useMemo(() => {
        const counts = {};
        allTasks.forEach(t => { counts[t.status] = (counts[t.status] || 0) + 1; });
        return Object.keys(CHART_COLORS)
            .map(status => ({
                name: status.replace(/_/g, ' ').toLowerCase(),
                value: counts[status] || 0,
                color: CHART_COLORS[status],
            }))
            .filter(d => d.value > 0);
    }, [allTasks]);

    const needsValidation = allTasks.filter(t => t.status === 'SUBMITTED').slice(0, 5);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">Tasks</h2>
                    <p className="text-sm text-gray-500 mt-1">Assign work, track time and validate completed tasks.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input placeholder="Search..." className="pl-9 bg-white" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                    </div>
                    {isMaster && (
                        <>
                            <input type="file" accept=".xlsx,.xls" hidden ref={bulkInputRef} onChange={handleBulk} />
                            <Button variant="outline" className="bg-white" onClick={() => bulkInputRef.current?.click()} disabled={uploading}>
                                <Upload className="w-4 h-4 mr-2" /> {uploading ? 'Uploading…' : 'Bulk upload'}
                            </Button>
                            <Button onClick={() => setShowCreate(true)} className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white">
                                <Plus className="w-4 h-4 mr-2" /> New task
                            </Button>
                        </>
                    )}
                </div>
            </div>

            <div className="flex overflow-x-auto border-b border-gray-200">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`whitespace-nowrap py-3 px-4 text-sm font-medium border-b-2 transition-colors ${
                            activeTab === tab.id ? 'border-[#0B4E2E] text-[#0B4E2E]' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {flash && (
                <div className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><XIcon className="h-4 w-4" /></button>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Open tasks</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.open}</h3>
                    {stats.overdue > 0 ? (
                        <p className="text-xs text-red-500 mt-1 font-medium bg-red-50 inline-block px-1.5 rounded">
                            {stats.overdue} overdue <span className="text-gray-400 font-normal">need attention</span>
                        </p>
                    ) : (
                        <p className="text-xs text-gray-400 mt-1">nothing overdue</p>
                    )}
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">In progress</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.inProgress}</h3>
                    <p className="text-xs text-gray-400 mt-1">timers running <span className="text-gray-300">·</span> right now</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Awaiting validation</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.awaiting}</h3>
                    <p className="text-xs text-gray-400 mt-1">submitted <span className="text-gray-300">·</span> by staff</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Hours logged</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.hours.toFixed(0)} h</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">↑ 7% <span className="text-gray-400 font-normal">this month</span></p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                        <h3 className="font-bold text-gray-900">Task board</h3>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" className="h-8 text-xs bg-white">
                                <Filter className="h-3 w-3 mr-2" /> Filter
                            </Button>
                        </div>
                    </div>

                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Task</DataTableHead>
                            <DataTableHead>Deadline</DataTableHead>
                            <DataTableHead>Hours</DataTableHead>
                            <DataTableHead>Validated</DataTableHead>
                            <DataTableHead>Status</DataTableHead>
                            <DataTableHead align="right">Actions</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && allTasks.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : paginatedTasks.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">No tasks found</DataTableCell></DataTableRow>
                            ) : paginatedTasks.map(t => {
                                const remainingMs = computeRemainingMs(t, nowMs);
                                const isOvertime = remainingMs != null && remainingMs < 0;
                                return (
                                    <DataTableRow
                                        key={t.id}
                                        onClick={() => setDetailsTask(t)}
                                        className="hover:bg-gray-50 transition-colors cursor-pointer"
                                    >
                                        <DataTableCell>
                                            <div className="font-semibold text-gray-900">{t.title}</div>
                                            <div className="text-xs text-gray-500 mt-0.5">
                                                {t.personnelName} <span className="text-gray-300">·</span> {t.description || 'No description'}
                                            </div>
                                        </DataTableCell>
                                        <DataTableCell className="text-sm text-gray-600 whitespace-nowrap">{formatDate(t.deadline)}</DataTableCell>
                                        <DataTableCell className="text-sm text-gray-600 whitespace-nowrap">
                                            <div>{t.actualHours?.toFixed(1) || '0'} / {t.expectedHours || '—'} h</div>
                                            {remainingMs != null && (
                                                <div className={`text-xs font-mono mt-0.5 flex items-center gap-1 ${isOvertime ? 'text-red-600' : 'text-emerald-600'}`}>
                                                    <Timer className="h-3 w-3" />
                                                    {formatRemaining(remainingMs)}
                                                </div>
                                            )}
                                        </DataTableCell>
                                        <DataTableCell>
                                            <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold ${t.isValidated ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'}`}>
                                                {t.isValidated ? 'Yes' : 'No'}
                                            </span>
                                        </DataTableCell>
                                        <DataTableCell><TaskStatusBadge status={t.status} isValidated={false} /></DataTableCell>
                                        <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                            <div className="flex justify-end gap-1 flex-wrap">
                                                {t.status === 'PENDING' && (
                                                    <Button variant="ghost" size="icon" title="Start" onClick={() => doAction(t.id, 'START')}>
                                                        <Play className="h-4 w-4 text-emerald-600" />
                                                    </Button>
                                                )}
                                                {t.status === 'IN_PROGRESS' && (
                                                    <>
                                                        <Button variant="ghost" size="icon" title="Pause" onClick={() => doAction(t.id, 'PAUSE')}>
                                                            <Pause className="h-4 w-4 text-amber-600" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" title="Submit" onClick={() => doAction(t.id, 'SUBMIT')}>
                                                            <Send className="h-4 w-4 text-primary-600" />
                                                        </Button>
                                                    </>
                                                )}
                                                {t.status === 'PAUSED' && (
                                                    <>
                                                        <Button variant="ghost" size="icon" title="Resume" onClick={() => doAction(t.id, 'RESUME')}>
                                                            <Play className="h-4 w-4 text-emerald-600" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" title="Submit" onClick={() => doAction(t.id, 'SUBMIT')}>
                                                            <Send className="h-4 w-4 text-primary-600" />
                                                        </Button>
                                                    </>
                                                )}
                                                {t.status === 'STOPPED' && (
                                                    <>
                                                        <Button variant="ghost" size="icon" title="Continue" onClick={() => doAction(t.id, 'CONTINUE')}>
                                                            <RotateCcw className="h-4 w-4 text-blue-600" />
                                                        </Button>
                                                        <Button variant="ghost" size="icon" title="Submit" onClick={() => doAction(t.id, 'SUBMIT')}>
                                                            <Send className="h-4 w-4 text-primary-600" />
                                                        </Button>
                                                    </>
                                                )}
                                                {isMaster && t.status === 'SUBMITTED' && (
                                                    <Button variant="ghost" size="icon" title="Validate" onClick={() => setValidatingTask(t)}>
                                                        <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                                                    </Button>
                                                )}
                                                {isMaster && (
                                                    <Button variant="ghost" size="icon" title="Edit" onClick={() => setEditingTask(t)}>
                                                        <Edit className="h-4 w-4 text-blue-600" />
                                                    </Button>
                                                )}
                                                {isMaster && !FINAL_STATES.includes(t.status) && (
                                                    <Button variant="ghost" size="icon" title="Cancel & delete" onClick={() => setCancelingId(t.id)}>
                                                        <XCircle className="h-4 w-4 text-red-500" />
                                                    </Button>
                                                )}
                                            </div>
                                        </DataTableCell>
                                    </DataTableRow>
                                );
                            })}
                        </DataTableBody>
                    </DataTable>

                    <div className="mt-auto border-t border-gray-100 p-4">
                        <PaginationControls
                            pageNumber={page + 1} totalPages={totalPages} hasNext={hasNext} hasPrev={hasPrev}
                            onNext={goNext} onPrev={goPrev} onPageNumberChange={(n) => setPage(n - 1)}
                            loading={loading} itemCount={paginatedTasks.length} itemLabel="task"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">By status</h3>
                        <div className="h-48 relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                                        {chartData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                                    </Pie>
                                    <Tooltip formatter={(value) => `${value} tasks`} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-xl font-bold text-gray-900">{allTasks.length}</span>
                                <span className="text-[10px] text-gray-400 uppercase tracking-widest">Tasks</span>
                            </div>
                        </div>
                        <div className="space-y-2 mt-4">
                            {chartData.map((item) => (
                                <div key={item.name} className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                                        <span className="text-gray-600 capitalize">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-gray-900">
                                        {allTasks.length > 0 ? Math.round((item.value / allTasks.length) * 100) : 0}%
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Needs validation</h3>
                        </div>
                        <div className="space-y-4">
                            {needsValidation.length === 0 ? (
                                <p className="text-xs text-gray-500">No tasks pending validation.</p>
                            ) : needsValidation.map(t => (
                                <div key={t.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600 font-bold text-xs uppercase">
                                            {t.title.charAt(0)}
                                        </div>
                                        <div>
                                            <p className="text-xs font-semibold text-gray-900 truncate max-w-[120px]">{t.title}</p>
                                            <p className="text-[10px] text-gray-500">{t.personnelName} · {t.actualHours?.toFixed(1)}h logged</p>
                                        </div>
                                    </div>
                                    <Button variant="ghost" size="sm" className="h-7 text-xs font-semibold text-[#0B4E2E] hover:bg-gray-50" onClick={() => setValidatingTask(t)}>
                                        Review
                                    </Button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>

            {showCreate && (
                <TaskCreateDialog
                    open={showCreate}
                    onClose={() => setShowCreate(false)}
                    onSaved={() => { refetch(); setShowCreate(false); }}
                />
            )}
            {editingTask && (
                <TaskEditDialog
                    open={!!editingTask}
                    task={editingTask}
                    onClose={() => setEditingTask(null)}
                    onSaved={() => { refetch(); setEditingTask(null); }}
                />
            )}
            {validatingTask && (
                <TaskValidationDialog
                    open={!!validatingTask}
                    onClose={() => setValidatingTask(null)}
                    task={validatingTask}
                    onSaved={() => { refetch(); setValidatingTask(null); }}
                />
            )}
            {detailsTask && (
                <TaskDetailsDialog
                    open={!!detailsTask}
                    onClose={() => setDetailsTask(null)}
                    task={detailsTask}
                />
            )}

            <ConfirmDialog
                open={!!cancelingId}
                onClose={() => !cancelBusy && setCancelingId(null)}
                onConfirm={confirmCancel}
                submitting={cancelBusy}
                title="Cancel & delete task"
                description="This will permanently remove the task from the database and it will no longer appear anywhere. This cannot be undone. Only the farm master can perform this action."
                buttonLabel="Cancel & delete"
            />
        </div>
    );
}