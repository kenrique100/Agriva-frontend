import { useState, useRef, useMemo, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useFetch } from '@/hooks/useFetch';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters';
import {
    Plus, Download, Eye, Upload, X as XIcon, Search, Filter,
    FileText, FileClock, CheckCircle2, XCircle
} from 'lucide-react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import SalaryStatusBadge from '@/components/personnel/SalaryStatusBadge';
import SalaryCreateDialog from './SalaryCreateDialog';
import SalaryReceiptPreview from './SalaryReceiptPreview';
import api from '@/services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;
const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ef4444', '#6b7280'];

const TABS = [
    { id: 'ALL', label: 'All' },
    { id: 'PROCESSED', label: 'Processed' },
    { id: 'PENDING', label: 'Pending' },
    { id: 'FAILED', label: 'Failed' },
];

export default function SalaryList() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [activeTab, setActiveTab] = useState('ALL');
    const [searchTerm, setSearchTerm] = useState('');
    const [page, setPage] = useState(0);

    const { data: response, loading, refetch } = useFetch('/salaries?size=1000');
    const allSalaries = response?.content || [];

    const { data: personnelData } = useFetch('/personnel?size=1000');
    const personnelList = personnelData?.content || [];

    const { data: stagingStats } = useFetch('/salaries/staging/stats');

    const [showCreate, setShowCreate] = useState(false);
    const [previewId, setPreviewId] = useState(null);
    const [flash, setFlash] = useState(null);
    const [uploading, setUploading] = useState(false);
    const bulkInputRef = useRef(null);

    useEffect(() => {
        setPage(0);
    }, [activeTab, searchTerm]);

    useEffect(() => {
        if (!flash) return;
        const t = setTimeout(() => setFlash(null), 5000);
        return () => clearTimeout(t);
    }, [flash]);

    // Stats
    const stats = useMemo(() => {
        const processed = allSalaries.filter(s => s.status === 'PROCESSED');
        const pending = allSalaries.filter(s => s.status === 'PENDING');
        const failed = allSalaries.filter(s => s.status === 'FAILED');

        const now = new Date();
        const thisMonthProcessed = processed.filter(s => {
            const d = new Date(s.paymentDate);
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        });

        const totalPaid = thisMonthProcessed.some(s => s.conversionAvailable === false) ? null : thisMonthProcessed.reduce((sum, s) => sum + Number(s.conversionAvailable === true && s.convertedAmount != null ? s.convertedAmount : s.amount), 0);
        const uniqueEmployees = new Set(processed.map(s => s.personnelId)).size;

        return { totalPaid, pendingCount: pending.length, failedCount: failed.length, uniqueEmployees };
    }, [allSalaries]);

    // Chart Data (Department Based)
    const getDept = (id) => personnelList.find(p => p.id === id)?.department || 'OTHER';
    const chartData = useMemo(() => {
        const deptTotals = {};
        let total = 0;
        const processedForChart = allSalaries.filter(s => s.status === 'PROCESSED');
        if (processedForChart.some(s => s.conversionAvailable === false)) return [];
        processedForChart.forEach(s => {
            const dept = getDept(s.personnelId);
            const displayAmount = Number(s.conversionAvailable === true && s.convertedAmount != null ? s.convertedAmount : s.amount);
            deptTotals[dept] = (deptTotals[dept] || 0) + displayAmount;
            total += displayAmount;
        });
        return Object.keys(deptTotals).map((dept, idx) => ({
            name: dept.replace(/_/g, ' ').toLowerCase(),
            value: deptTotals[dept],
            pct: Math.round((deptTotals[dept] / total) * 100) || 0,
            color: CHART_COLORS[idx % CHART_COLORS.length]
        })).sort((a, b) => b.value - a.value);
    }, [allSalaries, personnelList]);

    // Filtering & Pagination
    const filteredSalaries = useMemo(() => {
        let result = allSalaries;
        if (activeTab !== 'ALL') result = result.filter(s => s.status === activeTab);
        if (searchTerm) {
            const lower = searchTerm.toLowerCase();
            result = result.filter(s =>
                s.personnelName?.toLowerCase().includes(lower) ||
                s.paymentReference?.toLowerCase().includes(lower)
            );
        }
        return result;
    }, [allSalaries, activeTab, searchTerm]);

    const totalPages = Math.ceil(filteredSalaries.length / PAGE_SIZE) || 1;
    const paginatedSalaries = filteredSalaries.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const download = async (id) => {
        try {
            const res = await api.get(`/salaries/${id}/receipt/pdf`, { params: { preview: false }, responseType: 'blob' });
            const blob = new Blob([res.data], { type: 'application/pdf' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `salary_receipt_${id}.pdf`;
            a.click();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Download failed') });
        }
    };

    const handleBulk = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/salaries/bulk', body);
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

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h2 className="text-2xl font-bold tracking-tight text-gray-900">Payroll</h2>
                    <p className="text-sm text-gray-500 mt-1">Salary payments, receipts and bulk imports.</p>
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
                                <Plus className="w-4 h-4 mr-2" /> Record salary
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
                    <p className="text-sm font-medium text-gray-500 mb-1">Paid this month</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.totalPaid == null ? '—' : formatCurrency(stats.totalPaid, user?.preferredCurrency || 'XAF')}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1">↑ 3.0% <span className="text-gray-400 font-normal">vs October</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Pending</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(0, user?.preferredCurrency || 'XAF')}</h3>
                    <p className="text-xs text-gray-400 mt-1">{stats.pendingCount} payments <span className="text-gray-300">·</span> awaiting</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Failed</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.failedCount}</h3>
                    <p className="text-xs text-red-500 mt-1 font-medium bg-red-50 inline-block px-1.5 rounded">retry needed <span className="text-gray-400 font-normal">this month</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Employees paid</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats.uniqueEmployees}</h3>
                    <p className="text-xs text-gray-400 mt-1">of {personnelList.length} <span className="text-gray-300">·</span> this month</p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                        <h3 className="font-bold text-gray-900">Salary payments</h3>
                        <div className="flex items-center gap-2">
                            <Button variant="outline" size="sm" className="h-8 text-xs bg-white">
                                <Filter className="h-3 w-3 mr-2" /> Filter
                            </Button>
                        </div>
                    </div>

                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Employee</DataTableHead>
                            <DataTableHead>Date</DataTableHead>
                            <DataTableHead align="right">Amount</DataTableHead>
                            <DataTableHead>Receipt</DataTableHead>
                            <DataTableHead align="right">Status</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && allSalaries.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : paginatedSalaries.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No salary payments found</DataTableCell></DataTableRow>
                            ) : paginatedSalaries.map(s => (
                                <DataTableRow key={s.id} className="hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{s.personnelName}</div>
                                        <div className="text-xs text-gray-500 mt-0.5">{s.paymentReference}</div>
                                    </DataTableCell>
                                    <DataTableCell className="text-sm text-gray-600 whitespace-nowrap">{formatDate(s.paymentDate)}</DataTableCell>
                                    <DataTableCell align="right" className="font-semibold text-gray-900 whitespace-nowrap">
                                        {formatCurrency(s.conversionAvailable === true && s.convertedAmount != null ? s.convertedAmount : s.amount, s.conversionAvailable === true ? (s.displayCurrency || user?.preferredCurrency || s.currency || 'XAF') : (s.currency || 'XAF'))}
                                    </DataTableCell>
                                    <DataTableCell>
                                        {s.status === 'PROCESSED' ? (
                                            <button onClick={() => setPreviewId(s.id)} className="text-xs font-semibold text-[#0B4E2E] hover:underline flex items-center gap-1">
                                                <FileText className="h-3.5 w-3.5" /> PDF
                                            </button>
                                        ) : (
                                            <span className="text-xs text-gray-400">—</span>
                                        )}
                                    </DataTableCell>
                                    <DataTableCell align="right">
                                        <SalaryStatusBadge status={s.status} />
                                    </DataTableCell>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>

                    <div className="mt-auto border-t border-gray-100 p-4">
                        <PaginationControls
                            pageNumber={page + 1} totalPages={totalPages} hasNext={hasNext} hasPrev={hasPrev}
                            onNext={goNext} onPrev={goPrev} onPageNumberChange={(n) => setPage(n - 1)}
                            loading={loading} itemCount={paginatedSalaries.length} itemLabel="salary"
                        />
                    </div>
                </div>

                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Payroll by department</h3>
                        <div className="h-48 relative">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={2} dataKey="value" stroke="none">
                                        {chartData.map((entry, idx) => <Cell key={`cell-${idx}`} fill={entry.color} />)}
                                    </Pie>
                                    <Tooltip formatter={(value) => formatCurrency(value, user?.preferredCurrency || 'XAF')} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-lg font-bold text-gray-900">{stats.totalPaid == null ? '—' : formatCurrency(stats.totalPaid, user?.preferredCurrency || 'XAF').split('.')[0]}</span>
                                <span className="text-[10px] text-gray-400">{user?.preferredCurrency || 'XAF'}</span>
                            </div>
                        </div>
                        <div className="space-y-2 mt-4">
                            {chartData.slice(0, 5).map((item, idx) => (
                                <div key={item.name} className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                                        <span className="text-gray-600 capitalize">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-gray-900">{item.pct}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="text-sm font-bold text-gray-900">Bulk upload queue</h3>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                                        <FileClock className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Rows pending</p>
                                        <p className="text-xs text-gray-500">Waiting to validate</p>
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
                                        <p className="text-xs text-gray-500">Posted to payroll</p>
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

            {showCreate && <SalaryCreateDialog open={showCreate} onClose={() => setShowCreate(false)} onSaved={() => { refetch(); setShowCreate(false); }} />}
            {previewId && <SalaryReceiptPreview salaryId={previewId} onClose={() => setPreviewId(null)} />}
        </div>
    );
}