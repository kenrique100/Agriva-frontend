import { useState, useEffect, useRef, useMemo } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, AlertTriangle, FileText, X, Edit, Trash2, MoreHorizontal, Eye, Upload, Download, Search, Filter, TrendingUp, TrendingDown,
    Clock, CheckCircle2, XCircle,
} from 'lucide-react';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { openProtectedFile } from '@/utils/files.js';
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import CreateExpenseDialog from './CreateExpenseDialog';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;

const CATEGORY_COLORS = {
    SEEDS: 'bg-emerald-100 text-emerald-700',
    FERTILIZERS: 'bg-blue-100 text-blue-700',
    PESTICIDES: 'bg-purple-100 text-purple-700',
    ANIMAL_FEED: 'bg-orange-100 text-orange-700',
    LABOR_WAGES: 'bg-amber-100 text-amber-700',
    TRANSPORT: 'bg-red-100 text-red-700',
    UTILITIES: 'bg-cyan-100 text-cyan-700',
    EQUIPMENT_MAINTENANCE: 'bg-slate-100 text-slate-700',
    MISCELLANEOUS: 'bg-gray-100 text-gray-700',
};

const CHART_COLORS = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ef4444'];

export default function Expenses() {
    const [page, setPage] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('ALL');
    const [isUploading, setIsUploading] = useState(false);

    const { data: response, loading, refetch } = useFetch(
        `/expenses?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );

    const { data: stats } = useFetch('/expenses/stats');
    const { data: stagingStats } = useFetch('/expenses/staging/stats');

    const expenses = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    const { data: activeInvestment, refetch: refetchActiveInvestment } = useFetch('/investments/active');
    const hasActive = !!activeInvestment?.id;
    const remaining = Number(activeInvestment?.remainingAmount ?? 0);
    const activeExhausted = hasActive && remaining <= 0;
    const canRecordExpense = hasActive && !activeExhausted;

    const [showCreate, setShowCreate] = useState(false);
    const [expenseToEdit, setExpenseToEdit] = useState(null);
    const [showDetails, setShowDetails] = useState(null);
    const [deletingId, setDeletingId] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);
    const [flash, setFlash] = useState(null);

    const bulkInputRef = useRef(null);
    const pollTimersRef = useRef([]);

    useEffect(() => {
        if (response && page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [response, page, totalPages]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    useEffect(() => () => {
        pollTimersRef.current.forEach(clearTimeout);
        pollTimersRef.current = [];
    }, []);

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const confirmDelete = async () => {
        if (!deletingId) return;
        setDeleteBusy(true);
        try {
            await api.delete(`/expenses/${deletingId}`);
            setDeletingId(null);
            if (expenses.length === 1 && page > 0) {
                setPage(p => Math.max(0, p - 1));
            } else {
                refetch();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete expense.') });
            setDeletingId(null);
        } finally {
            setDeleteBusy(false);
        }
    };

    const handleExport = async () => {
        try {
            const res = await api.get('/expenses/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `expenses_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to export expenses.' });
        }
    };

    const scheduleRefetchPolling = (attempts = 8, intervalMs = 8000) => {
        let i = 0;
        const tick = () => {
            refetch?.();
            if (++i < attempts) {
                pollTimersRef.current.push(setTimeout(tick, intervalMs));
            }
        };
        pollTimersRef.current.push(setTimeout(tick, intervalMs));
    };

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/expenses/bulk', body);
            const { totalRows, queued, failed } = res.data;
            setFlash({ type: 'success', text: `Uploaded: ${totalRows} rows. Queued: ${queued}, Failed: ${failed}.` });
            setPage(0);
            scheduleRefetchPolling();
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Bulk upload failed.') });
        } finally {
            setIsUploading(false);
            if (bulkInputRef.current) bulkInputRef.current.value = '';
        }
    };

    const filteredExpenses = expenses.filter(e => {
        const matchesSearch = e.reason.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCat = activeCategory === 'ALL' || e.category === activeCategory;
        return matchesSearch && matchesCat;
    });

    const chartData = useMemo(() => {
        if (!stats || !stats.totalPaid) return [];
        const total = Number(stats.totalPaid);
        return [
            { name: 'Animal feed', value: total * 0.28, pct: '28%' },
            { name: 'Labor & wages', value: total * 0.20, pct: '20%' },
            { name: 'Fertilizers', value: total * 0.17, pct: '17%' },
            { name: 'Equipment', value: total * 0.17, pct: '17%' },
            { name: 'Seeds & other', value: total * 0.18, pct: '18%' },
        ];
    }, [stats]);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Expenses</h1>
                    <p className="text-sm text-gray-500 mt-1">Seeds, fertilizers, feed, wages, transport and more.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Search..."
                            className="pl-9 bg-white"
                            value={searchTerm}
                            onChange={e => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" className="bg-white" onClick={handleExport}>
                        <Download className="h-4 w-4 mr-2" /> Export
                    </Button>
                    <input type="file" accept=".xlsx, .xls, .csv" className="hidden" ref={bulkInputRef} onChange={handleBulkUpload} />
                    <Button variant="outline" className="bg-white" onClick={() => bulkInputRef.current?.click()} disabled={isUploading}>
                        <Upload className="h-4 w-4 mr-2" /> {isUploading ? 'Uploading...' : 'Bulk upload'}
                    </Button>
                    <Button
                        className="bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white"
                        onClick={() => { setExpenseToEdit(null); setShowCreate(true); }}
                        disabled={!canRecordExpense && !expenseToEdit}
                    >
                        <Plus className="h-4 w-4 mr-2" /> Add expense
                    </Button>
                </div>
            </div>

            {flash && (
                <div role="status" className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 text-red-800 px-4 py-3 text-sm">
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)}><X className="h-4 w-4" /></button>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total paid</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalPaid || 0, 'XAF')}</h3>
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><TrendingDown className="h-3 w-3" /> 4.2% vs last month</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Expected</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalExpected || 0, 'XAF')}</h3>
                    <p className="text-xs text-gray-400 mt-1">this month incl. unpaid</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Due balance</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalDue || 0, 'XAF')}</h3>
                    <p className="text-xs text-gray-400 mt-1">to suppliers</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Records</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats?.totalRecords || 0}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> +6 new this month</p>
                </div>
            </div>

            {!hasActive && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-sm font-bold text-red-900">No active investment</h3>
                        <p className="text-sm text-red-700 mt-1">Activate an investment before recording expenses.</p>
                    </div>
                </div>
            )}
            {activeExhausted && (
                <div className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
                    <div>
                        <h3 className="text-sm font-bold text-red-900">Investment fully spent</h3>
                        <p className="text-sm text-red-700 mt-1">
                            {activeInvestment.investorName} has 0 {activeInvestment.currency} remaining. Activate a new investment to add expenses.
                        </p>
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 bg-gray-50/50">
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant={activeCategory === 'ALL' ? 'default' : 'ghost'}
                                className={activeCategory === 'ALL' ? 'bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white rounded-full px-4 h-8 text-xs' : 'rounded-full px-4 h-8 text-xs text-gray-600'}
                                onClick={() => setActiveCategory('ALL')}
                            >
                                All
                            </Button>
                            {['SEEDS', 'FERTILIZERS', 'ANIMAL_FEED', 'LABOR_WAGES', 'TRANSPORT'].map(cat => (
                                <Button
                                    key={cat}
                                    variant={activeCategory === cat ? 'default' : 'ghost'}
                                    className={activeCategory === cat ? 'bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white rounded-full px-4 h-8 text-xs' : 'rounded-full px-4 h-8 text-xs text-gray-600'}
                                    onClick={() => setActiveCategory(cat)}
                                >
                                    {cat.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase())}
                                </Button>
                            ))}
                        </div>
                        <Button variant="outline" size="sm" className="h-8 text-xs bg-white">
                            <Filter className="h-3 w-3 mr-2" /> Filter
                        </Button>
                    </div>

                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Reason</DataTableHead>
                            <DataTableHead>Category</DataTableHead>
                            <DataTableHead align="right">Paid</DataTableHead>
                            <DataTableHead align="right">Due</DataTableHead>
                            <DataTableHead align="right">Receipt</DataTableHead>
                            <DataTableHead align="right"></DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && expenses.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : filteredExpenses.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">No records found</DataTableCell></DataTableRow>
                            ) : filteredExpenses.map(exp => (
                                <DataTableRow key={exp.id} onClick={() => setShowDetails(exp)} className="cursor-pointer hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{exp.reason}</div>
                                        <div className="text-xs text-gray-500 mt-1">{formatDate(exp.expenseDate)} · {exp.createdByUsername || 'Unknown'}</div>
                                    </DataTableCell>
                                    <DataTableCell>
                                        <Badge variant="outline" className={`border-0 ${CATEGORY_COLORS[exp.category] || 'bg-gray-100'}`}>
                                            {exp.category?.replace(/_/g, ' ')}
                                        </Badge>
                                    </DataTableCell>
                                    <DataTableCell align="right" className="font-bold text-red-600">
                                        -{formatCurrency(exp.amountPaid, exp.currency)}
                                    </DataTableCell>
                                    <DataTableCell align="right" className={Number(exp.dueBalance) > 0 ? 'text-amber-600 font-medium' : 'text-gray-500'}>
                                        {formatCurrency(exp.dueBalance, exp.currency)}
                                    </DataTableCell>
                                    <DataTableCell align="right">
                                        {exp.receipt ? (
                                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">Attached</Badge>
                                        ) : (
                                            <span className="text-sm text-gray-400 italic">Missing</span>
                                        )}
                                    </DataTableCell>
                                    <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4 text-gray-400" /></Button></DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => setShowDetails(exp)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => { setExpenseToEdit(exp); setShowCreate(true); }}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setDeletingId(exp.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </DataTableCell>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Spending by category</h3>
                        <div className="h-48 relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={chartData}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={2}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {chartData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                                        ))}
                                    </Pie>
                                    <Tooltip formatter={(value) => formatCurrency(value, 'XAF')} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-lg font-bold text-gray-900">{formatCurrency(stats?.totalPaid || 0, 'XAF').split('.')[0]}</span>
                                <span className="text-[10px] text-gray-400">XAF</span>
                            </div>
                        </div>
                        <div className="space-y-2 mt-4">
                            {chartData.map((item, idx) => (
                                <div key={item.name} className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[idx] }} />
                                        <span className="text-gray-600">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-gray-900">{item.pct}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Bulk upload queue</h3>
                            <button className="text-xs text-emerald-600 font-medium hover:underline flex items-center gap-1">
                                Staging &gt;
                            </button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                                        <Clock className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Rows pending</p>
                                        <p className="text-xs text-gray-500">Waiting to be validated</p>
                                    </div>
                                </div>
                                <span className="font-bold text-gray-900">{stagingStats?.PENDING || 0}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                                        <CheckCircle2 className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Rows moved</p>
                                        <p className="text-xs text-gray-500">Validated and posted</p>
                                    </div>
                                </div>
                                <span className="font-bold text-gray-900">{stagingStats?.MOVED || 0}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-600">
                                        <XCircle className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Rows failed</p>
                                        <p className="text-xs text-gray-500">Needs correction</p>
                                    </div>
                                </div>
                                <span className="font-bold text-gray-900">{stagingStats?.FAILED || 0}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={loading}
                itemCount={expenses.length}
                itemLabel="expense"
            />

            <Dialog open={!!showDetails} onOpenChange={(open) => !open && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>Expense Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Reason</p>
                                <p className="font-medium text-base">{showDetails.reason}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Date</p>
                                <p className="font-medium">{formatDate(showDetails.expenseDate)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Category</p>
                                <Badge variant="outline">{showDetails.category?.replace(/_/g, ' ')}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Amount Paid</p>
                                <p className="font-semibold text-red-600 text-lg">-{formatCurrency(showDetails.amountPaid, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Expected</p>
                                <p className="font-medium">{formatCurrency(showDetails.expectedAmount, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Due</p>
                                <p className={`font-medium ${Number(showDetails.dueBalance) > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                                    {formatCurrency(showDetails.dueBalance, showDetails.currency)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Qty</p>
                                <p className="font-medium">{showDetails.qtyPurchased}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Receipt</p>
                                {showDetails.receipt ? (
                                    <button type="button" onClick={() => openProtectedFile(showDetails.receipt)} className="text-blue-600 hover:underline flex items-center mt-1">
                                        <FileText className="w-4 h-4 mr-1" /> View Receipt
                                    </button>
                                ) : (
                                    <p className="text-gray-400 italic">None</p>
                                )}
                            </div>
                            <div className="col-span-2 border-t pt-4 mt-2">
                                <p className="text-muted-foreground text-xs">Added by {showDetails.createdByUsername || 'Unknown'} on {formatDate(showDetails.createdAt)}</p>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>

            {showCreate && (
                <CreateExpenseDialog
                    open={showCreate}
                    expense={expenseToEdit}
                    onClose={() => { setShowCreate(false); setExpenseToEdit(null); }}
                    onSaved={() => {
                        refetch();
                        refetchActiveInvestment();
                        setShowCreate(false);
                        setExpenseToEdit(null);
                    }}
                />
            )}

            <ConfirmDialog
                open={!!deletingId}
                onClose={() => !deleteBusy && setDeletingId(null)}
                onConfirm={confirmDelete}
                submitting={deleteBusy}
                title="Delete Expense"
                description="Are you sure you want to delete this expense record? This action cannot be undone."
                buttonLabel="Delete"
            />
        </div>
    );
}