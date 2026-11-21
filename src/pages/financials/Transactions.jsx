import { useState, useMemo, useEffect } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Search } from 'lucide-react';
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';

const PAGE_SIZE = 20;

export default function Transactions() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    const [page, setPage] = useState(0);

    const { data: incomeRes,  loading: incLoad } = useFetch(`/incomes?page=${page}&size=${PAGE_SIZE}`, { keepPreviousData: true });
    const { data: expenseRes, loading: expLoad } = useFetch(`/expenses?page=${page}&size=${PAGE_SIZE}`, { keepPreviousData: true });
    const { data: investRes,  loading: invLoad } = useFetch(isMaster ? `/investments?page=${page}&size=${PAGE_SIZE}` : null, { keepPreviousData: true });

    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('ALL');

    const isLoading = incLoad || expLoad || (isMaster && invLoad);

    useEffect(() => {
        setPage(0);
    }, [search, typeFilter]);

    const totalPages = Math.max(
        1,
        incomeRes?.totalPages ?? 0,
        expenseRes?.totalPages ?? 0,
        isMaster ? (investRes?.totalPages ?? 0) : 0,
    );

    useEffect(() => {
        if (page > 0 && page >= totalPages) {
            setPage(Math.max(0, totalPages - 1));
        }
    }, [page, totalPages]);

    const ledger = useMemo(() => {
        const incomes = incomeRes?.content || [];
        const expenses = expenseRes?.content || [];
        const investments = investRes?.content || [];

        let all = [
            ...incomes.map(i => ({ ...i, type: 'INCOME', date: i.incomeDate, amount: i.amountReceived, title: i.reason })),
            ...expenses.map(e => ({ ...e, type: 'EXPENSE', date: e.expenseDate, amount: e.amountPaid, title: e.reason })),
            ...(isMaster ? investments.map(v => ({ ...v, type: 'INVESTMENT', date: v.investmentDate, amount: v.amount, title: v.investorName })) : [])
        ];

        if (typeFilter !== 'ALL') {
            all = all.filter(item => item.type === typeFilter);
        }
        if (search) {
            const lower = search.toLowerCase();
            all = all.filter(item =>
                item.title.toLowerCase().includes(lower) ||
                item.createdByUsername?.toLowerCase().includes(lower)
            );
        }

        return all.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [incomeRes, expenseRes, investRes, isMaster, typeFilter, search]);

    const hasNext = page + 1 < totalPages;
    const hasPrev = page > 0;

    const goNext = () => { if (hasNext) setPage(p => p + 1); };
    const goPrev = () => { if (hasPrev) setPage(p => Math.max(0, p - 1)); };

    return (
        <div className="space-y-6 p-4 sm:p-6 lg:p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">Unified ledger</h1>
                    <p className="text-sm text-gray-500 mt-1">Track farm income, expenses and investment capital.</p>
                </div>
            </div>

            <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                        placeholder="Search records..."
                        className="pl-9 bg-gray-50 border-transparent focus:bg-white"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    <select
                        className="h-10 px-3 rounded-lg border border-gray-200 bg-white text-sm text-gray-700 outline-none focus:border-[#0D5F3B]"
                        value={typeFilter}
                        onChange={(e) => setTypeFilter(e.target.value)}
                    >
                        <option value="ALL">All types</option>
                        <option value="INCOME">Income</option>
                        <option value="EXPENSE">Expense</option>
                        {isMaster && <option value="INVESTMENT">Investment</option>}
                    </select>
                    <Button variant="outline" className="border-gray-200" onClick={() => { setSearch(''); setTypeFilter('ALL'); }}>
                        Clear filters
                    </Button>
                </div>
            </div>

            <DataTable>
                <DataTableHeader>
                    <DataTableHead>Date</DataTableHead>
                    <DataTableHead>Description</DataTableHead>
                    <DataTableHead>Type</DataTableHead>
                    <DataTableHead>Recorded by</DataTableHead>
                    <DataTableHead align="right">Amount</DataTableHead>
                </DataTableHeader>
                <DataTableBody>
                    {isLoading && ledger.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={5} className="text-center py-8">Loading ledger...</DataTableCell></DataTableRow>
                    ) : ledger.length === 0 ? (
                        <DataTableRow><DataTableCell colSpan={5} className="text-center py-8 text-gray-500">No transactions found matching your filters.</DataTableCell></DataTableRow>
                    ) : ledger.map((item) => (
                        <DataTableRow key={`${item.type}-${item.id}`}>
                            <DataTableCell className="whitespace-nowrap text-gray-500">{formatDate(item.date)}</DataTableCell>
                            <DataTableCell className="font-medium text-gray-900">{item.title}</DataTableCell>
                            <DataTableCell>
                                <span className={`inline-flex items-center px-2 py-1 rounded-md text-xs font-semibold ${
                                    item.type === 'INCOME' ? 'bg-emerald-50 text-emerald-700' :
                                        item.type === 'EXPENSE' ? 'bg-red-50 text-red-700' :
                                            'bg-blue-50 text-blue-700'
                                }`}>
                                    {item.type.charAt(0) + item.type.slice(1).toLowerCase()}
                                </span>
                            </DataTableCell>
                            <DataTableCell className="text-gray-500">{item.createdByUsername || 'System'}</DataTableCell>
                            <DataTableCell align="right" className={`font-bold ${
                                item.type === 'INCOME' ? 'text-emerald-600' :
                                    item.type === 'EXPENSE' ? 'text-red-600' :
                                        'text-blue-600'
                            }`}>
                                {item.type === 'INCOME' ? '+' : item.type === 'EXPENSE' ? '-' : ''}
                                {formatCurrency(item.amount, item.currency)}
                            </DataTableCell>
                        </DataTableRow>
                    ))}
                </DataTableBody>
            </DataTable>

            <PaginationControls
                pageNumber={page + 1}
                totalPages={totalPages}
                hasNext={hasNext}
                hasPrev={hasPrev}
                onNext={goNext}
                onPrev={goPrev}
                onPageNumberChange={(n) => setPage(n - 1)}
                loading={isLoading}
                itemCount={ledger.length}
                itemLabel="entry"
            />
        </div>
    );
}