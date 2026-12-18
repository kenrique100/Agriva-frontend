import { useEffect, useMemo, useState } from 'react';
import { Download, Search, ArrowDownLeft, ArrowUpRight, Wallet, RefreshCw } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatCurrency, formatDate, extractErrorMessage } from '@/utils/formatters';
import { fetchAllFinanceRecords } from '@/utils/financeRecords';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { DataTable, DataTableHeader, DataTableHead, DataTableBody, DataTableRow, DataTableCell } from '@/components/shared/DataTable';
import PaginationControls from '@/components/shared/PaginationControls';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

const PAGE_SIZE = 10;
const COLORS = ['#059669', '#e11d48', '#2563eb'];

const recordDate = (record) => record.date || record.incomeDate || record.expenseDate || record.investmentDate || record.createdAt;
const safeText = (value) => String(value ?? '').toLowerCase();

export default function Transactions() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [search, setSearch] = useState('');
    const [activeType, setActiveType] = useState('ALL');
    const [page, setPage] = useState(0);
    const [exporting, setExporting] = useState(false);

    const loadLedger = async () => {
        setLoading(true);
        setError('');
        try {
            const requests = [
                fetchAllFinanceRecords('/incomes'),
                fetchAllFinanceRecords('/expenses'),
                ...(isMaster ? [fetchAllFinanceRecords('/investments')] : []),
            ];
            const [incomes, expenses, investments = []] = await Promise.all(requests);
            const ledger = [
                ...incomes.map((item) => ({
                    ...item, id: item.id, type: 'INCOME', date: item.incomeDate,
                    amount: Number(item.conversionAvailable === true && item.convertedAmountReceived != null ? item.convertedAmountReceived : item.amountReceived || 0), currency: item.conversionAvailable === true ? (item.displayCurrency || item.currency || 'XAF') : (item.currency || 'XAF'),
                    title: item.reason || 'Income', category: item.category,
                    recordedBy: item.createdByUsername, status: 'Recorded',
                    ref: item.transactionRef || (item.transactionId ? `TX-${item.transactionId.slice(0, 8).toUpperCase()}` : `INC-${String(item.id).slice(0, 8).toUpperCase()}`),
                })),
                ...expenses.map((item) => ({
                    ...item, id: item.id, type: 'EXPENSE', date: item.expenseDate,
                    amount: Number(item.conversionAvailable === true && item.convertedAmountPaid != null ? item.convertedAmountPaid : item.amountPaid || 0), currency: item.conversionAvailable === true ? (item.displayCurrency || item.currency || 'XAF') : (item.currency || 'XAF'),
                    title: item.reason || 'Expense', category: item.category,
                    recordedBy: item.createdByUsername, status: 'Recorded',
                    ref: item.transactionRef || (item.transactionId ? `TX-${item.transactionId.slice(0, 8).toUpperCase()}` : `EXP-${String(item.id).slice(0, 8).toUpperCase()}`),
                })),
                ...investments.map((item) => ({
                    ...item, id: item.id, type: 'INVESTMENT', date: item.investmentDate,
                    amount: Number(item.conversionAvailable === true && item.convertedAmount != null ? item.convertedAmount : item.amount || 0), currency: item.conversionAvailable === true ? (item.displayCurrency || item.currency || 'XAF') : (item.currency || 'XAF'),
                    title: item.description || `Capital from ${item.investorName || 'investor'}`,
                    category: item.type || 'CAPITAL', recordedBy: item.createdByUsername,
                    status: item.active ? 'Active' : 'Inactive',
                    ref: item.transactionRef || (item.transactionId ? `TX-${item.transactionId.slice(0, 8).toUpperCase()}` : `INV-${String(item.id).slice(0, 8).toUpperCase()}`),
                })),
            ];
            ledger.sort((a, b) => new Date(recordDate(b) || 0) - new Date(recordDate(a) || 0));
            setRecords(ledger);
        } catch (err) {
            setError(extractErrorMessage(err, 'Could not load the financial ledger.'));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadLedger();
        const refreshForCurrency = () => loadLedger();
        window.addEventListener('agriva:currency-changed', refreshForCurrency);
        return () => window.removeEventListener('agriva:currency-changed', refreshForCurrency);
    }, [isMaster]);

    const filtered = useMemo(() => {
        const query = search.trim().toLowerCase();
        return records.filter((item) => {
            const matchesType = activeType === 'ALL' || item.type === activeType;
            const matchesSearch = !query || [
                item.title, item.ref, item.recordedBy, item.category, item.supplier,
                item.customerName, item.pondName, item.transactionId,
            ].some((value) => safeText(value).includes(query));
            return matchesType && matchesSearch;
        });
    }, [records, search, activeType]);

    useEffect(() => { setPage(0); }, [search, activeType]);
    const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
    const pageRecords = filtered.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
    const counts = useMemo(() => ({
        INCOME: records.filter((item) => item.type === 'INCOME').length,
        EXPENSE: records.filter((item) => item.type === 'EXPENSE').length,
        INVESTMENT: records.filter((item) => item.type === 'INVESTMENT').length,
    }), [records]);
    const chartData = [
        { name: 'Income', value: counts.INCOME },
        { name: 'Expenses', value: counts.EXPENSE },
        ...(isMaster ? [{ name: 'Investments', value: counts.INVESTMENT }] : []),
    ].filter((item) => item.value > 0);

    const handleExport = async () => {
        setExporting(true);
        try {
            const columns = ['date', 'reference', 'type', 'description', 'category', 'amount', 'currency', 'status', 'recordedBy', 'transactionId'];
            const escapeCsv = (value) => {
                const text = String(value ?? '');
                return `"${text.replace(/"/g, '""')}"`;
            };
            const rows = records.map((item) => [
                recordDate(item), item.ref, item.type, item.title, item.category,
                item.amount, item.currency, item.status, item.recordedBy, item.transactionId,
            ]);
            const csv = [columns, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\\r\\n');
            const response = { data: new Blob([csv], { type: 'text/csv;charset=utf-8;' }) };
            const url = window.URL.createObjectURL(response.data);
            const link = document.createElement('a');
            link.href = url;
            link.download = `transactions_${new Date().toISOString().slice(0, 10)}.csv`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            setError(extractErrorMessage(err, 'Failed to export transactions.'));
        } finally {
            setExporting(false);
        }
    };

    const currencyTotals = useMemo(() => {
        const totals = new Map();
        records.forEach((item) => {
            const current = totals.get(item.currency) || { income: 0, expense: 0, investment: 0 };
            if (item.type === 'INCOME') current.income += item.amount;
            if (item.type === 'EXPENSE') current.expense += item.amount;
            if (item.type === 'INVESTMENT') current.investment += item.amount;
            totals.set(item.currency, current);
        });
        return [...totals.entries()];
    }, [records]);

    return (
        <main className="mx-auto w-full max-w-[1440px] space-y-6 px-3 py-5 sm:px-6 lg:px-8">
            <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">Farm finances</p><h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Transactions</h1><p className="mt-1 text-sm text-slate-500">A complete ledger of income, expenses and investments recorded in Agriva.</p></div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                    <Button variant="outline" onClick={loadLedger} disabled={loading}><RefreshCw className={`mr-2 h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Refresh</Button>
                    <Button onClick={handleExport} disabled={exporting} className="bg-emerald-800 text-white hover:bg-emerald-900"><Download className="mr-2 h-4 w-4" />{exporting ? 'Exporting…' : 'Export CSV'}</Button>
                </div>
            </header>

            {error && <div role="alert" className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between"><span>{error}</span><Button size="sm" variant="outline" onClick={loadLedger}>Try again</Button></div>}

            <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <SummaryCard label="Income records" value={counts.INCOME} icon={ArrowDownLeft} tone="emerald" />
                <SummaryCard label="Expense records" value={counts.EXPENSE} icon={ArrowUpRight} tone="rose" />
                {isMaster && <SummaryCard label="Investment records" value={counts.INVESTMENT} icon={Wallet} tone="blue" />}
            </section>

            {currencyTotals.length > 0 && <section className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {currencyTotals.map(([currency, totals]) => <div key={currency} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="mb-3 flex items-center justify-between"><h2 className="text-sm font-semibold text-slate-900">Ledger totals</h2><Badge variant="outline">{currency}</Badge></div><div className="grid grid-cols-3 gap-2 text-xs"><div><p className="text-slate-500">Income</p><p className="mt-1 break-words font-semibold text-emerald-700">{formatCurrency(totals.income, currency)}</p></div><div><p className="text-slate-500">Expenses</p><p className="mt-1 break-words font-semibold text-rose-700">{formatCurrency(totals.expense, currency)}</p></div><div><p className="text-slate-500">Investments</p><p className="mt-1 break-words font-semibold text-blue-700">{formatCurrency(totals.investment, currency)}</p></div></div></div>)}
            </section>}

            <section className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
                <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:p-5">
                        <div className="flex flex-wrap gap-2">
                            {['ALL', 'INCOME', 'EXPENSE', ...(isMaster ? ['INVESTMENT'] : [])].map((type) => <Button key={type} size="sm" variant={activeType === type ? 'default' : 'outline'} onClick={() => setActiveType(type)} className={activeType === type ? 'bg-emerald-800 text-white hover:bg-emerald-900' : ''}>{type === 'ALL' ? 'All records' : type.charAt(0) + type.slice(1).toLowerCase()}</Button>)}
                        </div>
                        <div className="relative"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search description, reference, category, person…" className="pl-9" /></div>
                        <p className="text-xs text-slate-500">Showing {filtered.length.toLocaleString()} matching records from all available pages.</p>
                    </div>
                    <DataTable>
                        <DataTableHeader><DataTableHead>Date / reference</DataTableHead><DataTableHead>Description</DataTableHead><DataTableHead>Category</DataTableHead><DataTableHead>Recorded by</DataTableHead><DataTableHead align="right">Amount</DataTableHead></DataTableHeader>
                        <DataTableBody>
                            {loading && <DataTableRow><DataTableCell colSpan={5} className="py-10 text-center text-slate-500">Loading all financial records…</DataTableCell></DataTableRow>}
                            {!loading && pageRecords.length === 0 && <DataTableRow><DataTableCell colSpan={5} className="py-10 text-center text-slate-500">No financial records match these filters.</DataTableCell></DataTableRow>}
                            {!loading && pageRecords.map((item) => <DataTableRow key={`${item.type}-${item.id}`}>
                                <DataTableCell><p className="whitespace-nowrap text-sm font-semibold text-slate-900">{formatDate(recordDate(item))}</p><p className="mt-1 text-[11px] text-slate-500">{item.ref}</p></DataTableCell>
                                <DataTableCell><p className="max-w-[240px] break-words text-sm font-medium text-slate-900">{item.title}</p><p className="mt-1 text-[11px] text-slate-500">{item.type} · {item.status}</p></DataTableCell>
                                <DataTableCell><Badge variant="outline">{String(item.category || 'Uncategorised').replace(/_/g, ' ')}</Badge></DataTableCell>
                                <DataTableCell className="text-sm text-slate-600">{item.recordedBy || 'Unknown'}</DataTableCell>
                                <DataTableCell align="right" className={`whitespace-nowrap font-semibold tabular-nums ${item.type === 'INCOME' ? 'text-emerald-700' : item.type === 'EXPENSE' ? 'text-rose-700' : 'text-blue-700'}`}>{item.type === 'EXPENSE' ? '−' : '+'}{formatCurrency(item.amount, item.currency)}</DataTableCell>
                            </DataTableRow>)}
                        </DataTableBody>
                    </DataTable>
                    <div className="border-t border-slate-100 p-3"><PaginationControls pageNumber={page + 1} totalPages={totalPages} hasNext={page + 1 < totalPages} hasPrev={page > 0} onNext={() => setPage((value) => Math.min(totalPages - 1, value + 1))} onPrev={() => setPage((value) => Math.max(0, value - 1))} onPageNumberChange={(value) => setPage(Math.max(0, Math.min(totalPages - 1, value - 1)))} loading={loading} itemCount={pageRecords.length} itemLabel="record" /></div>
                </div>

                <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                    <h2 className="text-sm font-semibold text-slate-900">Record mix</h2><p className="mt-1 text-xs text-slate-500">Number of records by financial type. Values are not combined across currencies.</p>
                    <div className="relative mt-3 h-56">
                        {chartData.length ? <><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={chartData} dataKey="value" nameKey="name" innerRadius={58} outerRadius={82} paddingAngle={3} stroke="none">{chartData.map((item) => <Cell key={item.name} fill={item.name === 'Income' ? COLORS[0] : item.name === 'Expenses' ? COLORS[1] : COLORS[2]} />)}</Pie><Tooltip formatter={(value, name) => [`${value} records`, name]} /></PieChart></ResponsiveContainer><div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center"><span className="text-2xl font-bold text-slate-900">{records.length.toLocaleString()}</span><span className="text-xs text-slate-500">records</span></div></> : <div className="flex h-full items-center justify-center text-sm text-slate-500">No records to chart yet.</div>}
                    </div>
                    <div className="mt-3 space-y-2">{chartData.map((item) => <div key={item.name} className="flex items-center justify-between text-xs"><span className="flex items-center gap-2 text-slate-600"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: item.name === 'Income' ? COLORS[0] : item.name === 'Expenses' ? COLORS[1] : COLORS[2] }} />{item.name}</span><strong className="text-slate-900">{item.value.toLocaleString()}</strong></div>)}</div>
                </aside>
            </section>
        </main>
    );
}

function SummaryCard({ label, value, icon: Icon, tone }) {
    const styles = { emerald: 'bg-emerald-50 text-emerald-700', rose: 'bg-rose-50 text-rose-700', blue: 'bg-blue-50 text-blue-700' };
    return <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center justify-between gap-3"><p className="text-sm text-slate-500">{label}</p><span className={`flex h-9 w-9 items-center justify-center rounded-xl ${styles[tone]}`}><Icon className="h-4 w-4" /></span></div><p className="mt-2 text-2xl font-bold tabular-nums text-slate-950">{value.toLocaleString()}</p></div>;
}
