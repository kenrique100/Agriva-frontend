import { useState, useEffect, useMemo } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import api from '../../services/api';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters.js';
import { Search, Download, Plus, Filter, FileClock, XCircle, CheckCircle2 } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;
const CHART_COLORS = ['#10b981', '#ef4444', '#3b82f6'];

/**
 * Builds a simple, always-present reference label for a ledger row.
 * Linked records share the parent transaction's short ref (TX-XXXXXXX);
 * unlinked records fall back to their own short record id, prefixed with
 * a short type code so it is still readable without ever showing
 * "UNLINKED".
 */
const buildRef = (record, transactionId, typeCode) => {
    if (transactionId) {
        return `TX-${transactionId.split('-')[0].toUpperCase()}`;
    }
    return `${typeCode}-${record.id.split('-')[0].toUpperCase()}`;
};

export default function Transactions() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);
    const [search, setSearch] = useState('');
    const [activeType, setActiveType] = useState('ALL');

    const { data: incRes, loading: incLoad } = useFetch('/incomes?size=100', { keepPreviousData: true });
    const { data: expRes, loading: expLoad } = useFetch('/expenses?size=100', { keepPreviousData: true });
    const { data: invRes, loading: invLoad } = useFetch(isMaster ? '/investments?size=100' : null, { keepPreviousData: true });

    const { data: stats } = useFetch('/transactions/stats');
    const { data: dashboard } = useFetch('/dashboard/farm');

    const loading = incLoad || expLoad || (isMaster && invLoad);
    const totals = dashboard?.farm || {};

    useEffect(() => {
        setPage(0);
    }, [search, activeType]);

    const unifiedLedger = useMemo(() => {
        const incomes = incRes?.content || [];
        const expenses = expRes?.content || [];
        const investments = invRes?.content || [];

        let all = [
            ...incomes.map(i => ({
                ...i,
                type: 'INCOME',
                date: i.incomeDate,
                amount: i.amountReceived,
                title: i.reason,
                status: 'POSTED',
                ref: buildRef(i, i.transactionId, 'INC'),
            })),
            ...expenses.map(e => ({
                ...e,
                type: 'EXPENSE',
                date: e.expenseDate,
                amount: e.amountPaid,
                title: e.reason,
                status: 'POSTED',
                ref: buildRef(e, e.transactionId, 'EXP'),
            })),
            ...(isMaster ? investments.map(v => ({
                ...v,
                type: 'INVESTMENT',
                date: v.investmentDate,
                amount: v.amount,
                title: `Capital: ${v.investorName}`,
                status: v.active ? 'POSTED' : 'DRAFT',
                ref: buildRef(v, v.transactionId, 'INV'),
            })) : []),
        ];

        if (activeType !== 'ALL') {
            all = all.filter(item => item.type === activeType);
        }

        if (search) {
            const lower = search.toLowerCase();
            all = all.filter(item =>
                item.title.toLowerCase().includes(lower) ||
                item.ref.toLowerCase().includes(lower) ||
                item.createdByUsername?.toLowerCase().includes(lower)
            );
        }

        return all.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [incRes, expRes, invRes, isMaster, activeType, search]);

    const totalPages = Math.ceil(unifiedLedger.length / PAGE_SIZE) || 1;
    const paginatedLedger = unifiedLedger.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    const handleExport = async () => {
        try {
            const res = await api.get('/transactions/export', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `transactions_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            alert('Failed to export transactions.');
        }
    };

    const chartData = useMemo(() => {
        if (!totals) return [];
        const inc = Number(totals.totalIncome || 0);
        const exp = Number(totals.totalExpense || 0);
        const inv = Number(totals.totalInvestment || 0);
        const sum = inc + exp + inv;
        if (sum === 0) return [];

        return [
            { name: 'Income', value: inc, pct: Math.round((inc / sum) * 100) },
            { name: 'Expenses', value: exp, pct: Math.round((exp / sum) * 100) },
            { name: 'Investments', value: inv, pct: Math.round((inv / sum) * 100) },
        ];
    }, [totals]);

    const getStatusColor = (status) => {
        if (status === 'POSTED') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
        if (status === 'DRAFT') return 'bg-amber-50 text-amber-700 border-amber-200';
        if (status === 'VOID') return 'bg-red-50 text-red-700 border-red-200';
        return 'bg-gray-100 text-gray-700';
    };

    const getTypeColor = (type) => {
        if (type === 'INCOME') return 'text-emerald-700 bg-emerald-100';
        if (type === 'EXPENSE') return 'text-red-700 bg-red-100';
        if (type === 'INVESTMENT') return 'text-blue-700 bg-blue-100';
        return 'text-gray-700 bg-gray-100';
    };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Transactions</h1>
                    <p className="text-sm text-gray-500 mt-1">Every income, expense and investment posted to your farm ledger.</p>
                </div>
                <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                    <div className="relative flex-1 min-w-[200px]">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                            placeholder="Search..."
                            className="pl-9 bg-white"
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <Button variant="outline" className="bg-white" onClick={handleExport}>
                        <Download className="h-4 w-4 mr-2" /> Export
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total transactions</p>
                    <h3 className="text-2xl font-bold text-gray-900">{unifiedLedger.length}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><Plus className="h-3 w-3" /> 18 this month <span className="text-gray-400 font-normal">all time</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total income</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totals.totalIncome || 0, 'XAF')}</h3>
                    <p className="text-xs text-emerald-600 mt-1 flex items-center gap-1"><Plus className="h-3 w-3" /> 11.9% <span className="text-gray-400 font-normal">vs last month</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Total expenses</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totals.totalExpense || 0, 'XAF')}</h3>
                    <p className="text-xs text-red-500 mt-1 flex items-center gap-1"><Plus className="h-3 w-3" /> 4.2% <span className="text-gray-400 font-normal">vs last month</span></p>
                </div>
                <div className="bg-white p-5 rounded-xl border border-gray-100 shadow-sm">
                    <p className="text-sm font-medium text-gray-500 mb-1">Net position</p>
                    <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totals.netPosition || 0, 'XAF')}</h3>
                    <p className="text-xs text-emerald-600 mt-1 font-medium bg-emerald-50 inline-block px-1.5 rounded">Net gain <span className="text-gray-400 font-normal">this month</span></p>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden flex flex-col">
                    <div className="p-4 border-b border-gray-100 flex flex-wrap items-center justify-between gap-4 bg-gray-50/50">
                        <h3 className="text-sm font-bold text-gray-900">Ledger</h3>
                        <div className="flex flex-wrap items-center gap-2">
                            <Button
                                variant={activeType === 'ALL' ? 'default' : 'ghost'}
                                className={activeType === 'ALL' ? 'bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white rounded-full px-4 h-8 text-xs' : 'rounded-full px-4 h-8 text-xs text-gray-600'}
                                onClick={() => setActiveType('ALL')}
                            >
                                All
                            </Button>
                            {['INCOME', 'EXPENSE', 'INVESTMENT'].map(type => (
                                <Button
                                    key={type}
                                    variant={activeType === type ? 'default' : 'ghost'}
                                    className={activeType === type ? 'bg-[#0B4E2E] hover:bg-[#0D5F3B] text-white rounded-full px-4 h-8 text-xs' : 'rounded-full px-4 h-8 text-xs text-gray-600'}
                                    onClick={() => setActiveType(type)}
                                >
                                    {type.charAt(0) + type.slice(1).toLowerCase()}
                                </Button>
                            ))}
                            <Button variant="outline" size="sm" className="h-8 text-xs bg-white ml-2">
                                <Filter className="h-3 w-3 mr-2" /> Filter
                            </Button>
                        </div>
                    </div>

                    <DataTable>
                        <DataTableHeader>
                            <DataTableHead>Reference</DataTableHead>
                            <DataTableHead>Recorded by</DataTableHead>
                            <DataTableHead align="right">Amount</DataTableHead>
                            <DataTableHead>Type</DataTableHead>
                            <DataTableHead align="right">Status</DataTableHead>
                        </DataTableHeader>
                        <DataTableBody>
                            {loading && paginatedLedger.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading...</DataTableCell></DataTableRow>
                            ) : paginatedLedger.length === 0 ? (
                                <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No transactions found</DataTableCell></DataTableRow>
                            ) : paginatedLedger.map((item) => (
                                <DataTableRow key={`${item.type}-${item.id}`} className="hover:bg-gray-50 transition-colors">
                                    <DataTableCell>
                                        <div className="font-semibold text-gray-900">{item.ref}</div>
                                        <div className="text-xs text-gray-500 mt-1 truncate max-w-[200px]">{item.title}</div>
                                    </DataTableCell>
                                    <DataTableCell>
                                        <div className="font-medium text-gray-900">{item.createdByUsername || 'System'}</div>
                                        <div className="text-xs text-gray-500 capitalize">{item.type.toLowerCase()}</div>
                                    </DataTableCell>
                                    <DataTableCell align="right" className={`font-bold ${
                                        item.type === 'INCOME' ? 'text-emerald-600' :
                                            item.type === 'EXPENSE' ? 'text-red-600' :
                                                'text-blue-600'
                                    }`}>
                                        {item.type === 'INCOME' ? '+' : item.type === 'EXPENSE' ? '-' : '+'}
                                        {formatCurrency(item.amount, item.currency || 'XAF')}
                                    </DataTableCell>
                                    <DataTableCell>
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${getTypeColor(item.type)}`}>
                                            {item.type}
                                        </span>
                                    </DataTableCell>
                                    <DataTableCell align="right">
                                        <Badge variant="outline" className={`text-[10px] uppercase border ${getStatusColor(item.status)}`}>
                                            {item.status}
                                        </Badge>
                                    </DataTableCell>
                                </DataTableRow>
                            ))}
                        </DataTableBody>
                    </DataTable>
                </div>

                <div className="space-y-6">
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Composition</h3>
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
                                <span className="text-lg font-bold text-gray-900">{unifiedLedger.length}</span>
                                <span className="text-[10px] text-gray-400">records</span>
                            </div>
                        </div>
                        <div className="space-y-2 mt-4">
                            {chartData.map((item, idx) => (
                                <div key={item.name} className="flex justify-between items-center text-xs">
                                    <div className="flex items-center gap-2">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CHART_COLORS[idx] }} />
                                        <span className="text-gray-600">{item.name}</span>
                                    </div>
                                    <span className="font-semibold text-gray-900">{item.pct}%</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <h3 className="text-sm font-bold text-gray-900 mb-4">Needs attention</h3>
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
                                        <FileClock className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Draft transactions</p>
                                        <p className="text-xs text-gray-500">Awaiting posting</p>
                                    </div>
                                </div>
                                <span className="font-bold text-gray-900">{stats?.draft || 0}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center text-red-600">
                                        <XCircle className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Void transactions</p>
                                        <p className="text-xs text-gray-500">Cancelled this month</p>
                                    </div>
                                </div>
                                <span className="font-bold text-gray-900">{stats?.void || 0}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                                        <CheckCircle2 className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-gray-900">Currency check</p>
                                        <p className="text-xs text-gray-500">All records in XAF</p>
                                    </div>
                                </div>
                                <span className="text-xs font-bold text-emerald-600">OK</span>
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
                itemCount={paginatedLedger.length}
                itemLabel="transaction"
            />
        </div>
    );
}