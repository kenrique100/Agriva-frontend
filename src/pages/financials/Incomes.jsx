import { useState, useEffect, useRef, useMemo } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import {
    Plus, Edit, Trash2, FileText, X, CheckCircle2, AlertCircle,
    MoreHorizontal, Eye, Upload, Download, Search, Filter, TrendingUp, TrendingDown,
    Clock, XCircle,
} from 'lucide-react';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { openProtectedFile } from '@/utils/files.js';
import { CURRENCIES } from '@/utils/currencies.js';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import ConfirmDialog from '@/components/ui/confirm-dialog';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;

const CATEGORIES = ["CROP_SALES", "FISH_SALES", "TABLE_BIRD_SALES", "FEED_SALES", "SUBSIDY", "GRANT", "MISCELLANEOUS"];
const ALLOWED_TYPES = ".pdf,.docx,.png,.jpeg,.jpg";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

const CATEGORY_COLORS = {
    CROP_SALES: 'bg-emerald-100 text-emerald-700',
    FISH_SALES: 'bg-blue-100 text-blue-700',
    TABLE_BIRD_SALES: 'bg-orange-100 text-orange-700',
    FEED_SALES: 'bg-slate-100 text-slate-700',
    SUBSIDY: 'bg-purple-100 text-purple-700',
    GRANT: 'bg-purple-100 text-purple-700',
    MISCELLANEOUS: 'bg-gray-100 text-gray-700',
};

const CHART_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6'];

const initialFormState = {
    reason: '', quantity: 1, amountReceived: '', expectedAmount: '',
    unitPrice: '', quantityUnit: '', quantityWeightKg: '', customerName: '',
    // Source-tracking fields — preserved across edits, not shown in UI.
    // Populated only by linked incomes (harvest events, etc.).
    sourceType: '', sourceId: '', pondId: '',
    receipt: '', category: 'MISCELLANEOUS', incomeDate: '', currency: 'XAF',
};

const buildPayload = (formData, transactionId) => {
    const quantity = Number(formData.quantity);
    const amountReceived = Number(formData.amountReceived);
    const expectedAmount = Number(formData.expectedAmount);
    const unitPrice = formData.unitPrice === '' || formData.unitPrice == null ? null : Number(formData.unitPrice);
    const quantityWeightKg = formData.quantityWeightKg === '' || formData.quantityWeightKg == null ? null : Number(formData.quantityWeightKg);

    if (!Number.isFinite(quantity) || quantity < 1) throw new Error('Quantity must be at least 1.');
    if (!Number.isFinite(amountReceived) || amountReceived <= 0) throw new Error('Amount received must be greater than 0.');
    if (!Number.isFinite(expectedAmount) || expectedAmount <= 0) throw new Error('Expected amount must be greater than 0.');
    if (!formData.reason.trim()) throw new Error('Reason is required.');
    if (!formData.incomeDate) throw new Error('Date is required.');
    if (unitPrice != null && (!Number.isFinite(unitPrice) || unitPrice < 0)) throw new Error('Unit price must be a valid non-negative number.');
    if (quantityWeightKg != null && (!Number.isFinite(quantityWeightKg) || quantityWeightKg < 0)) throw new Error('Total weight must be a valid non-negative number.');

    const sourceType = formData.sourceType?.trim() || null;
    const sourceId = formData.sourceId?.trim() || null;
    if (Boolean(sourceType) !== Boolean(sourceId)) {
        throw new Error('Source type and source ID must be provided together.');
    }

    return {
        reason: formData.reason.trim(),
        quantity,
        amountReceived,
        expectedAmount,
        unitPrice,
        quantityUnit: formData.quantityUnit?.trim() || null,
        quantityWeightKg,
        customerName: formData.customerName?.trim() || null,
        receipt: formData.receipt ? formData.receipt : null,
        category: formData.category,
        incomeDate: formData.incomeDate,
        currency: formData.currency,
        transactionId: transactionId ?? null,
        sourceType,
        sourceId,
        pondId: formData.pondId?.trim() || null,
    };
};

export default function Incomes() {
    const [page, setPage] = useState(0);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('ALL');

    const { data: response, loading, refetch } = useFetch(
        `/incomes?page=${page}&size=${PAGE_SIZE}`,
        { keepPreviousData: true }
    );

    const { data: stats } = useFetch('/incomes/stats');
    const { data: stagingStats } = useFetch('/incomes/staging/stats');

    const incomes = response?.content || [];
    const hasNext = response?.hasNext === true;
    const hasPrev = response?.hasPrevious === true;
    const totalPages = response?.totalPages ?? 1;

    const [showModal, setShowModal] = useState(false);
    const [showDetails, setShowDetails] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editingTransactionId, setEditingTransactionId] = useState(null);
    const [formData, setFormData] = useState(initialFormState);
    const [receiptFile, setReceiptFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [flash, setFlash] = useState(null);

    const [deletingId, setDeletingId] = useState(null);
    const [deleteBusy, setDeleteBusy] = useState(false);

    const fileInputRef = useRef(null);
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

    const openCreateModal = () => {
        setEditingId(null);
        setEditingTransactionId(null);
        setFormData({ ...initialFormState });
        setReceiptFile(null);
        setShowModal(true);
    };

    const openEditModal = (income) => {
        setEditingId(income.id);
        setEditingTransactionId(income.transactionId ?? null);
        setFormData({
            ...initialFormState,
            reason: income.reason,
            quantity: income.quantity,
            amountReceived: income.amountReceived,
            expectedAmount: income.expectedAmount,
            unitPrice: income.unitPrice ?? '',
            quantityUnit: income.quantityUnit ?? '',
            quantityWeightKg: income.quantityWeightKg ?? '',
            customerName: income.customerName ?? '',
            receipt: income.receipt || '',
            category: income.category,
            incomeDate: income.incomeDate,
            currency: income.currency || 'XAF',
            // Preserve source link across edits
            sourceType: income.sourceType ?? '',
            sourceId: income.sourceId ?? '',
            pondId: income.pondId ?? '',
        });
        setReceiptFile(null);
        setShowModal(true);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) { setReceiptFile(null); return; }
        if (file.size > MAX_FILE_SIZE) {
            setFlash({ type: 'error', text: `File is too large (max ${MAX_FILE_SIZE / 1024 / 1024} MB).` });
            e.target.value = '';
            setReceiptFile(null);
            return;
        }
        setReceiptFile(file);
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (submitting) return;

        let payload;
        try { payload = buildPayload(formData, editingTransactionId); }
        catch (ve) { setFlash({ type: 'error', text: ve.message }); return; }

        setSubmitting(true);
        try {
            const body = new FormData();
            body.append('request', new Blob([JSON.stringify(payload)], { type: 'application/json' }));
            if (receiptFile) body.append('file', receiptFile);

            if (editingId) {
                await api.put(`/incomes/${editingId}`, body);
                setFlash({ type: 'success', text: 'Income updated.' });
                refetch?.();
            } else {
                await api.post('/incomes', body);
                setFlash({ type: 'success', text: 'Income submitted. It will appear shortly.' });
                setPage(0);
                scheduleRefetchPolling();
            }
            setShowModal(false);
            setFormData({ ...initialFormState });
            setReceiptFile(null);
            setEditingId(null);
            setEditingTransactionId(null);
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to save income.') });
        } finally {
            setSubmitting(false);
        }
    };

    const handleBulkUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsUploading(true);
        const body = new FormData();
        body.append('file', file);
        try {
            const res = await api.post('/incomes/bulk', body);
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

    const confirmDelete = async () => {
        if (!deletingId) return;
        setDeleteBusy(true);
        try {
            await api.delete(`/incomes/${deletingId}`);
            setDeletingId(null);
            if (incomes.length === 1 && page > 0) {
                setPage(p => Math.max(0, p - 1));
            } else {
                refetch?.();
            }
        } catch (err) {
            setFlash({ type: 'error', text: extractErrorMessage(err, 'Failed to delete.') });
            setDeletingId(null);
        } finally {
            setDeleteBusy(false);
        }
    };

    const handleExport = async () => {
        try {
            const res = await api.get('/incomes/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `incomes_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setFlash({ type: 'error', text: 'Failed to export incomes.' });
        }
    };

    const filteredIncomes = incomes.filter(i => {
        const matchesSearch = i.reason.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCat = activeCategory === 'ALL' || i.category === activeCategory;
        return matchesSearch && matchesCat;
    });

    const chartData = useMemo(() => {
        if (!stats || !stats.totalReceived) return [];
        const total = Number(stats.totalReceived);
        return [
            { name: 'Crop sales', value: total * 0.45, pct: '45%' },
            { name: 'Fish sales', value: total * 0.22, pct: '22%' },
            { name: 'Table birds', value: total * 0.18, pct: '18%' },
            { name: 'Grants', value: total * 0.15, pct: '15%' },
        ];
    }, [stats]);

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Income</h1>
                    <p className="text-sm text-gray-500 mt-1">Crop, fish, bird and feed sales, subsidies and grants.</p>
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
                        onClick={openCreateModal}
                    >
                        <Plus className="h-4 w-4 mr-2" /> Add income
                    </Button>
                </div>
            </div>

            {flash && (
                <div role="status" className={`flex items-start gap-2 rounded-md border px-4 py-3 text-sm ${flash.type === 'success' ? 'border-green-200 bg-green-50 text-green-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
                    {flash.type === 'success' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
                    <span className="flex-1">{flash.text}</span>
                    <button onClick={() => setFlash(null)} className="text-current/70 hover:text-current"><X className="h-4 w-4" /></button>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total received</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalReceived || 0, 'XAF')}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> 11.9% vs last month</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Expected</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalExpected || 0, 'XAF')}</h3>
                    <p className="text-xs text-gray-400 mt-1">this month incl. unpaid</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Due balance</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(stats?.totalDue || 0, 'XAF')}</h3>
                    <p className="text-xs text-red-500 mt-1 font-medium bg-red-50 inline-block px-1.5 rounded">owed to you · 3 buyers</p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Records</p>
                    <h3 className="text-2xl font-bold text-gray-900">{stats?.totalRecords || 0}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><TrendingUp className="h-3 w-3" /> +9 new this month</p>
                </div>
            </div>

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
                            {['CROP_SALES', 'FISH_SALES', 'TABLE_BIRD_SALES', 'FEED_SALES', 'GRANT'].map(cat => (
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
                            <DataTableHead align="right">Received</DataTableHead>
                            <DataTableHead align="right">Due</DataTableHead>
                            <DataTableHead align="right">Receipt</DataTableHead>
                            <DataTableHead align="right"></DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && incomes.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : filteredIncomes.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={6} className="text-center py-8 text-gray-500">No records found</DataTableCell></DataTableRow>
                            ) : filteredIncomes.map(inc => (
                                <DataTableRow key={inc.id} onClick={() => setShowDetails(inc)} className="cursor-pointer hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{inc.reason}</div>
                                        <div className="text-xs text-gray-500 mt-1">{formatDate(inc.incomeDate)} · {inc.createdByUsername || 'Unknown'}</div>
                                    </DataTableCell>
                                    <DataTableCell>
                                        <Badge variant="outline" className={`border-0 ${CATEGORY_COLORS[inc.category] || 'bg-gray-100'}`}>
                                            {inc.category?.replace(/_/g, ' ')}
                                        </Badge>
                                    </DataTableCell>
                                    <DataTableCell align="right" className="font-bold text-emerald-600">
                                        +{formatCurrency(inc.amountReceived, inc.currency)}
                                    </DataTableCell>
                                    <DataTableCell align="right" className={Number(inc.dueBalance) > 0 ? 'text-red-500 font-medium' : 'text-gray-500'}>
                                        {formatCurrency(inc.dueBalance, inc.currency)}
                                    </DataTableCell>
                                    <DataTableCell align="right">
                                        {inc.receipt ? (
                                            <Badge variant="secondary" className="bg-emerald-50 text-emerald-700 border-emerald-200">Attached</Badge>
                                        ) : (
                                            <span className="text-sm text-gray-400 italic">Missing</span>
                                        )}
                                    </DataTableCell>
                                    <DataTableCell align="right" onClick={e => e.stopPropagation()}>
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4 text-gray-400" /></Button></DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => setShowDetails(inc)}><Eye className="h-4 w-4 mr-2" /> View</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => openEditModal(inc)}><Edit className="h-4 w-4 mr-2" /> Edit</DropdownMenuItem>
                                                <DropdownMenuItem onClick={() => setDeletingId(inc.id)} className="text-red-600"><Trash2 className="h-4 w-4 mr-2" /> Delete</DropdownMenuItem>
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
                        <h3 className="text-sm font-bold text-gray-900 mb-4">By category</h3>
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
                                <span className="text-lg font-bold text-gray-900">{formatCurrency(stats?.totalReceived || 0, 'XAF').split('.')[0]}</span>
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
                itemCount={incomes.length}
                itemLabel="record"
            />

            <Dialog open={!!showDetails} onOpenChange={(open) => !open && setShowDetails(null)}>
                <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader><DialogTitle>Income Details</DialogTitle></DialogHeader>
                    {showDetails && (
                        <div className="grid grid-cols-2 gap-4 py-4 text-sm">
                            <div className="col-span-2">
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Reason</p>
                                <p className="font-medium text-base">{showDetails.reason}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Date</p>
                                <p className="font-medium">{formatDate(showDetails.incomeDate)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Category</p>
                                <Badge variant="outline">{showDetails.category?.replace(/_/g, ' ')}</Badge>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Amount Received</p>
                                <p className="font-semibold text-emerald-600 text-lg">+{formatCurrency(showDetails.amountReceived, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Expected Amount</p>
                                <p className="font-medium">{formatCurrency(showDetails.expectedAmount, showDetails.currency)}</p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Due Balance</p>
                                <p className={`font-medium ${Number(showDetails.dueBalance) > 0 ? 'text-amber-600' : 'text-green-600'}`}>
                                    {formatCurrency(showDetails.dueBalance, showDetails.currency)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-xs uppercase font-semibold">Qty</p>
                                <p className="font-medium">{showDetails.quantity}</p>
                            </div>
                            {showDetails.unitPrice != null && (
                                <div>
                                    <p className="text-muted-foreground text-xs uppercase font-semibold">Unit Price</p>
                                    <p className="font-medium">{formatCurrency(showDetails.unitPrice, showDetails.currency)}</p>
                                </div>
                            )}
                            {showDetails.quantityUnit && (
                                <div>
                                    <p className="text-muted-foreground text-xs uppercase font-semibold">Unit</p>
                                    <p className="font-medium">{showDetails.quantityUnit}</p>
                                </div>
                            )}
                            {showDetails.customerName && (
                                <div className="col-span-2">
                                    <p className="text-muted-foreground text-xs uppercase font-semibold">Customer</p>
                                    <p className="font-medium">{showDetails.customerName}</p>
                                </div>
                            )}
                            {showDetails.pondName && (
                                <div className="col-span-2">
                                    <p className="text-muted-foreground text-xs uppercase font-semibold">Pond</p>
                                    <p className="font-medium">{showDetails.pondName}</p>
                                </div>
                            )}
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

            <Dialog open={showModal} onOpenChange={(open) => { if (!submitting) setShowModal(open); }}>
                <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
                    <DialogHeader><DialogTitle>{editingId ? 'Edit Income' : 'Add New Income'}</DialogTitle></DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Reason / Source</label>
                                <Input type="text" required value={formData.reason} onChange={e => setFormData({ ...formData, reason: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Date</label>
                                <Input type="date" required value={formData.incomeDate} onChange={e => setFormData({ ...formData, incomeDate: e.target.value })} />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Category</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                                    {CATEGORIES.map(c => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                                </select>
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Currency</label>
                                <select className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm" value={formData.currency} onChange={e => setFormData({ ...formData, currency: e.target.value })}>
                                    {CURRENCIES.map(c => <option key={c.code} value={c.code}>{c.code} - {c.label}</option>)}
                                </select>
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Qty</label>
                                <Input type="number" min="1" required value={formData.quantity} onChange={e => setFormData({ ...formData, quantity: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Amount Rec.</label>
                                <Input type="number" step="0.01" min="0.01" required value={formData.amountReceived} onChange={e => setFormData({ ...formData, amountReceived: e.target.value })} />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium">Exp. Amount</label>
                                <Input type="number" step="0.01" min="0.01" required value={formData.expectedAmount} onChange={e => setFormData({ ...formData, expectedAmount: e.target.value })} />
                            </div>
                        </div>

                        {/* Sale details (optional) — matches bulk upload template fields */}
                        <div className="border-t pt-4 space-y-4">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Sale details (optional)</p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Unit price</label>
                                    <Input
                                        type="number" step="0.01" min="0" inputMode="decimal"
                                        value={formData.unitPrice}
                                        onChange={e => setFormData({ ...formData, unitPrice: e.target.value })}
                                        placeholder="e.g. 600"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Customer name</label>
                                    <Input
                                        type="text" maxLength={120}
                                        value={formData.customerName}
                                        onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                                        placeholder="e.g. Local buyer"
                                    />
                                </div>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Quantity unit</label>
                                    <Input
                                        type="text" maxLength={30}
                                        value={formData.quantityUnit}
                                        onChange={e => setFormData({ ...formData, quantityUnit: e.target.value })}
                                        placeholder="e.g. KG, L, pieces"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium">Total weight (kg)</label>
                                    <Input
                                        type="number" step="0.01" min="0" inputMode="decimal"
                                        value={formData.quantityWeightKg}
                                        onChange={e => setFormData({ ...formData, quantityWeightKg: e.target.value })}
                                        placeholder="e.g. 25"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <label className="text-sm font-medium">Receipt (max 10 MB)</label>
                            <Input type="file" ref={fileInputRef} accept={ALLOWED_TYPES} onChange={handleFileChange} disabled={submitting} className="cursor-pointer" />
                            {receiptFile && (
                                <div className="flex justify-between items-center text-xs bg-muted p-2 rounded">
                                    <span className="truncate">{receiptFile.name}</span>
                                    <button type="button" onClick={() => { setReceiptFile(null); if (fileInputRef.current) fileInputRef.current.value = ''; }}>
                                        <X className="h-4 w-4 text-red-500" />
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 pt-4">
                            <Button type="button" variant="outline" onClick={() => setShowModal(false)} disabled={submitting}>Cancel</Button>
                            <Button type="submit" disabled={submitting}>{submitting ? 'Saving...' : 'Save'}</Button>
                        </div>
                    </form>
                </DialogContent>
            </Dialog>

            <ConfirmDialog
                open={!!deletingId}
                onClose={() => !deleteBusy && setDeletingId(null)}
                onConfirm={confirmDelete}
                submitting={deleteBusy}
                title="Delete Income"
                description="Are you sure you want to delete this income record? This action cannot be undone."
                buttonLabel="Delete"
            />
        </div>
    );
}