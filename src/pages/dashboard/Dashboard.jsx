import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '@/context/AuthContext';
import { useFeatureFlags } from '@/context/FeatureFlagContext';
import {
    Plus, Sprout, Fish, Egg, CheckSquare, AlertCircle,
    ArrowUpRight, ArrowDownRight, RefreshCw,
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Button } from '@/components/ui/button';
import StatCard from '@/components/feeding/StatCard.jsx';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const number = (value) => Number(value || 0);
const monthKey = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

function buildMonthlySeries(incomes = [], expenses = [], displayCurrency = 'XAF') {
    const validIncomes = incomes.map((item) => {
        const date = new Date(item.incomeDate || item.createdAt);
        const converted = item.conversionAvailable === true && item.convertedAmountReceived != null;
        const sameCurrency = String(item.currency || '').toUpperCase() === String(displayCurrency).toUpperCase();
        const amount = converted ? item.convertedAmountReceived : sameCurrency ? item.amountReceived : null;
        return { date, amount };
    }).filter((item) => !Number.isNaN(item.date.getTime()) && item.amount != null);

    const validExpenses = expenses.map((item) => {
        const date = new Date(item.expenseDate || item.createdAt);
        const converted = item.conversionAvailable === true && item.convertedAmountPaid != null;
        const sameCurrency = String(item.currency || '').toUpperCase() === String(displayCurrency).toUpperCase();
        const amount = converted ? item.convertedAmountPaid : sameCurrency ? item.amountPaid : null;
        return { date, amount };
    }).filter((item) => !Number.isNaN(item.date.getTime()) && item.amount != null);

    const allDates = [...validIncomes, ...validExpenses].map((item) => item.date);
    if (allDates.length === 0) return [];

    // Anchor the six-month window to the latest recorded activity when the farm's
    // newest records are older than the current month; otherwise recent history vanishes.
    const latestRecord = new Date(Math.max(...allDates.map((date) => date.getTime())));
    const currentMonth = new Date();
    const anchor = latestRecord.getFullYear() < currentMonth.getFullYear()
        || (latestRecord.getFullYear() === currentMonth.getFullYear() && latestRecord.getMonth() < currentMonth.getMonth() - 1)
        ? latestRecord : currentMonth;

    const months = Array.from({ length: 6 }, (_, index) => {
        const date = new Date(anchor.getFullYear(), anchor.getMonth() - (5 - index), 1);
        return {
            key: monthKey(date),
            name: MONTHS[date.getMonth()],
            year: date.getFullYear(),
            income: 0,
            expense: 0,
        };
    });
    const byMonth = new Map(months.map((month) => [month.key, month]));

    validIncomes.forEach(({ date, amount }) => {
        const month = byMonth.get(monthKey(date));
        if (month) month.income += number(amount);
    });
    validExpenses.forEach(({ date, amount }) => {
        const month = byMonth.get(monthKey(date));
        if (month) month.expense += number(amount);
    });
    return months;
}

function Panel({ title, subtitle, action, children, className = '' }) {
    return (
        <section className={`min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}>
            <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
                    {subtitle && <p className="mt-1 text-xs text-slate-500">{subtitle}</p>}
                </div>
                {action}
            </div>
            <div className="p-4 sm:p-5">{children}</div>
        </section>
    );
}

export default function Dashboard() {
    const { user } = useAuth();
    const { isEnabled } = useFeatureFlags();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';
    const fisheryEnabled = isEnabled('fishery');
    const poultryEnabled = isEnabled('poultry');

    const { data: dashboardData, loading: loadingDash, error: dashError } = useFetch('/dashboard/me');
    const { data: activeInvestment } = useFetch(isMaster ? '/investments/active' : null);
    const { data: incomeRes, loading: loadingIncome } = useFetch('/incomes?size=10');
    const { data: expenseRes, loading: loadingExpense } = useFetch('/expenses?size=10');
    const { data: transactionsRes, loading: loadingTransactions, error: transactionsError } = useFetch('/transactions?size=5');
    const { data: productivityRes } = useFetch('/dashboard/productivity');
    const { data: tasksRes } = useFetch('/tasks?size=5');
    const { data: fisherySummary } = useFetch(fisheryEnabled ? '/fishery/summary' : null);
    const { data: housesRes } = useFetch(poultryEnabled ? '/poultry/houses?size=1' : null);

    const farmTotals = dashboardData?.farm;
    const personalTotals = dashboardData?.personal;
    const workingCurrency = farmTotals?.displayCurrency || user?.preferredCurrency || 'XAF';
    const userName = user?.username || user?.email?.split('@')[0] || 'Farmer';
    const mixedCurrency = farmTotals?.conversionAvailable === false || (farmTotals?.conversionAvailable == null && farmTotals?.mixedCurrency === true);
    const farmIncome = farmTotals?.conversionAvailable === false ? null : (farmTotals?.convertedTotalIncome ?? farmTotals?.totalIncome);
    const farmExpense = farmTotals?.conversionAvailable === false ? null : (farmTotals?.convertedTotalExpense ?? farmTotals?.totalExpense);
    const farmInvestment = farmTotals?.conversionAvailable === false ? null : (farmTotals?.convertedTotalInvestment ?? farmTotals?.totalInvestment);
    const personalIncome = personalTotals?.conversionAvailable === false ? null : (personalTotals?.convertedTotalIncome ?? personalTotals?.totalIncome);
    const fmtMaybe = (value) => value == null ? '—' : formatCurrency(value, workingCurrency);
    const netPosition = mixedCurrency
        ? null
        : (farmTotals?.convertedNetPosition ?? farmTotals?.netPosition ?? (farmIncome != null && farmExpense != null ? number(farmIncome) - number(farmExpense) : null));

    const { chartData, recentTransactions } = useMemo(() => {
        const incomeItems = (incomeRes?.content || []).map((item) => ({
            id: `income-${item.id}`,
            sourceId: item.id,
            type: 'INCOME',
            title: item.reason || item.category || 'Income',
            date: item.incomeDate || item.createdAt,
            amount: item.convertedAmountReceived ?? item.amountReceived,
            currency: item.displayCurrency || item.currency,
            conversionAvailable: item.conversionAvailable,
            createdBy: item.createdByUsername,
        }));
        const expenseItems = (expenseRes?.content || []).map((item) => ({
            id: `expense-${item.id}`,
            sourceId: item.id,
            type: 'EXPENSE',
            title: item.reason || item.category || 'Expense',
            date: item.expenseDate || item.createdAt,
            amount: item.convertedAmountPaid ?? item.amountPaid,
            currency: item.displayCurrency || item.currency,
            conversionAvailable: item.conversionAvailable,
            createdBy: item.createdByUsername,
        }));
        const financialItems = [...incomeItems, ...expenseItems]
            .filter((item) => item.date)
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .slice(0, 5);

        // Income and expense records are the source of truth for recent activity.
        // The ledger endpoint can be empty for older records that have not been backfilled.
        const ledgerItems = (transactionsRes?.content || []).map((item) => ({
            id: item.id,
            type: item.primaryType || 'TRANSACTION',
            title: item.transactionRef || item.notes || 'Transaction',
            date: item.occurredAt || item.createdAt,
            amount: item.convertedTotalAmount ?? item.totalAmount,
            currency: item.displayCurrency,
            conversionAvailable: item.conversionAvailable,
            createdBy: item.createdByUsername,
        }));
        return {
            chartData: buildMonthlySeries(incomeRes?.content || [], expenseRes?.content || [], workingCurrency),
            recentTransactions: financialItems.length > 0 ? financialItems : ledgerItems.slice(0, 5),
        };
    }, [transactionsRes, incomeRes, expenseRes, workingCurrency]);

    const productivity = productivityRes?.users || [];
    const tasks = tasksRes?.content || [];

    if (loadingDash && !dashboardData) {
        return (
            <main className="mx-auto w-full max-w-[1600px] space-y-6 px-4 py-6 sm:px-6 lg:px-8" aria-busy="true">
                <div className="h-24 animate-pulse rounded-2xl bg-slate-100" />
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{[1,2,3,4].map((n) => <div key={n} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}</div>
                <div className="grid grid-cols-1 gap-5 xl:grid-cols-3"><div className="h-80 animate-pulse rounded-2xl bg-slate-100 xl:col-span-2" /><div className="h-80 animate-pulse rounded-2xl bg-slate-100" /></div>
            </main>
        );
    }

    if (dashError || !dashboardData) {
        return (
            <main className="mx-auto mt-8 max-w-xl rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600"><AlertCircle className="h-6 w-6" /></span>
                <h1 className="mt-4 text-lg font-semibold text-slate-900">Dashboard unavailable</h1>
                <p className="mt-2 text-sm leading-6 text-slate-600">{typeof dashError === 'string' ? dashError : 'We could not retrieve your farm overview. Check your connection and try again.'}</p>
                <Button className="mt-5" variant="outline" onClick={() => window.location.reload()}><RefreshCw className="mr-2 h-4 w-4" />Reload dashboard</Button>
            </main>
        );
    }

    return (
        <main className="mx-auto w-full max-w-[1600px] space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8">
            <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-emerald-50/70 p-4 shadow-sm sm:p-6 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">{isMaster ? 'Farm overview' : 'Personal workspace'}</p>
                    <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">Good to see you, {userName}</h1>
                    <p className="mt-1.5 max-w-2xl text-sm leading-6 text-slate-600">A clear view of your farm finances, daily operations and team activity.</p>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                    <Link to="/incomes"><Button variant="outline" className="w-full border-slate-300 bg-white sm:w-auto"><Plus className="mr-2 h-4 w-4" />New income</Button></Link>
                    <Link to="/expenses"><Button variant="accent" className="w-full sm:w-auto"><Plus className="mr-2 h-4 w-4" />New expense</Button></Link>
                </div>
            </header>

            {mixedCurrency && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950" role="status">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                    <div><p className="font-semibold">Multiple currencies in your records</p><p className="mt-0.5 text-xs leading-5">{farmTotals?.mixedCurrencyReason || 'Totals are not combined across different currencies. Review individual transactions before comparing amounts.'}</p></div>
                </div>
            )}

            <section aria-label="Financial summary" className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Total income" value={fmtMaybe(farmIncome)} trend="Recorded farm income" trendUp />
                <StatCard title="Total expenses" value={fmtMaybe(farmExpense)} trend="Recorded farm expenses" trendUp={false} />
                {isMaster
                    ? <StatCard title="Investments" value={fmtMaybe(farmInvestment)} trend="Recorded farm investment" />
                    : <StatCard title="Your personal income" value={fmtMaybe(personalIncome)} trend="Your contributions" />}
                <StatCard title="Net position" value={netPosition == null ? '—' : fmtMaybe(netPosition)} trend={mixedCurrency ? 'Not comparable across currencies' : 'Income less expenses'} trendUp={netPosition == null ? undefined : netPosition >= 0} />
            </section>

            <div className="grid min-w-0 grid-cols-1 gap-5 xl:grid-cols-3">
                <div className="min-w-0 space-y-5 xl:col-span-2">
                    <Panel title="Income and expenses" subtitle="Monthly totals from the latest income and expense records available in your selected currency.">
                        <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />Income</span>
                            <span className="inline-flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-amber-500" />Expenses</span>
                            {(loadingIncome || loadingExpense) && <span className="text-slate-400">Loading financial records…</span>}{!loadingIncome && incomeRes?.content?.length === 0 && <span className="text-slate-400">No income records returned</span>}{!loadingExpense && expenseRes?.content?.length === 0 && <span className="text-slate-400">No expense records returned</span>}
                        </div>
                        <div className="h-64 min-w-0 sm:h-72" role="img" aria-label="Monthly income and expenses area chart">
                            {chartData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <AreaChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                                        <defs>
                                            <linearGradient id="agrivaIncomeFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#059669" stopOpacity={0.2} /><stop offset="100%" stopColor="#059669" stopOpacity={0} /></linearGradient>
                                            <linearGradient id="agrivaExpenseFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d97706" stopOpacity={0.16} /><stop offset="100%" stopColor="#d97706" stopOpacity={0} /></linearGradient>
                                        </defs>
                                        <CartesianGrid stroke="#e2e8f0" strokeDasharray="3 4" vertical={false} />
                                        <XAxis dataKey="name" tickFormatter={(name, index) => chartData[index]?.year !== new Date().getFullYear() ? `${name} '${String(chartData[index]?.year).slice(-2)}` : name} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={8} />
                                        <YAxis width={54} axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 10 }} tickFormatter={(value) => value >= 1000000 ? `${(value / 1000000).toFixed(1)}m` : value >= 1000 ? `${(value / 1000).toFixed(0)}k` : String(value)} />
                                        <RechartsTooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', boxShadow: '0 8px 24px rgba(15,23,42,.08)' }} formatter={(value, name) => [formatCurrency(value, workingCurrency), name === 'income' ? 'Income' : 'Expenses']} labelFormatter={(label, payload) => payload?.[0]?.payload?.year ? `${label} ${payload[0].payload.year}` : label} />
                                        <Area type="monotone" dataKey="income" name="income" stroke="#059669" strokeWidth={2.5} fill="url(#agrivaIncomeFill)" />
                                        <Area type="monotone" dataKey="expense" name="expense" stroke="#d97706" strokeWidth={2.5} fill="url(#agrivaExpenseFill)" />
                                    </AreaChart>
                                </ResponsiveContainer>
                            ) : <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center text-sm text-slate-500">{(incomeRes?.content?.length || 0) + (expenseRes?.content?.length || 0) === 0 ? 'No income or expense records were returned by the API.' : 'Records were fetched, but none have a usable date and amount in the selected display currency.'}</div>}
                        </div>
                    </Panel>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                        <Panel title="Team productivity" subtitle="Hours recorded against expected hours." action={<Link to="/personnel" className="text-xs font-semibold text-emerald-800 hover:underline">View team</Link>}>
                            {productivity.length === 0 ? <Empty text="No productivity data is available yet." /> : <div className="space-y-4">{productivity.slice(0, 5).map((person) => {
                                const hours = number(person.totalHoursWorked);
                                const expected = number(person.expectedHours || 160);
                                const percent = expected > 0 ? Math.min(100, hours / expected * 100) : 0;
                                return <div key={person.personnelId} className="min-w-0"><div className="mb-1.5 flex items-center justify-between gap-3 text-xs"><span className="min-w-0 truncate font-medium text-slate-800">{person.name} <span className="font-normal text-slate-500">· {person.department?.replace(/_/g, ' ') || '—'}</span></span><span className="shrink-0 tabular-nums text-slate-500">{hours.toFixed(1)} / {expected.toFixed(0)} h</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-emerald-600" style={{ width: `${percent}%` }} /></div></div>;
                            })}</div>}
                        </Panel>

                        <Panel title="Farm operations" subtitle="Jump into the modules you use every day.">
                            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                                <OperationLink to="/crops/cycles" icon={Sprout} tone="emerald" title="Crop cycles" detail="Manage fields and growing cycles" />
                                {fisheryEnabled && <OperationLink to="/fishery/ponds" icon={Fish} tone="sky" title="Fishery" detail={fisherySummary ? `${fisherySummary.activePondCount ?? 0} active ponds · ${number(fisherySummary.totalFish).toLocaleString()} fish` : 'Manage ponds and stock'} />}
                                {poultryEnabled && <OperationLink to="/poultry/houses" icon={Egg} tone="amber" title="Poultry" detail={housesRes?.totalElements != null ? `${housesRes.totalElements} houses` : 'Manage houses and batches'} />}
                                <OperationLink to="/tasks" icon={CheckSquare} tone="slate" title="Tasks" detail={tasksRes?.totalElements != null ? `${tasksRes.totalElements} total tasks` : 'Review team assignments'} />
                            </div>
                        </Panel>
                    </div>
                </div>

                <aside className="min-w-0 space-y-5">
                    <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-700 p-5 text-white shadow-sm sm:p-6">
                        <div className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-white/10 blur-2xl" />
                        <div className="relative">
                            <div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-emerald-100">{isMaster ? 'Farm balance' : 'Your balance'}</p><span className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-semibold">{workingCurrency}</span></div>
                            <p className="mt-5 text-xs text-emerald-100">Net position</p>
                            <p className="mt-1 break-words text-3xl font-bold tracking-tight tabular-nums">{mixedCurrency ? 'Multiple currencies' : netPosition == null ? '—' : fmtMaybe(netPosition)}</p>
                            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/15 pt-4">
                                <div><p className="text-[11px] uppercase tracking-wide text-emerald-100">Income</p><p className="mt-1 break-words text-sm font-semibold">{fmtMaybe(farmIncome)}</p></div>
                                <div><p className="text-[11px] uppercase tracking-wide text-emerald-100">{isMaster ? 'Investments' : 'Expenses'}</p><p className="mt-1 break-words text-sm font-semibold">{isMaster ? fmtMaybe(farmInvestment) : fmtMaybe(farmExpense)}</p></div>
                            </div>
                            <Link to="/transactions" className="mt-5 block"><Button className="w-full border-0 bg-white font-semibold text-emerald-900 hover:bg-emerald-50"><Plus className="mr-2 h-4 w-4" />Open transactions</Button></Link>
                        </div>
                    </section>

                    <Panel title="Recent transactions" subtitle="Latest activity recorded for your farm." action={<Link to="/transactions" className="text-xs font-semibold text-emerald-800 hover:underline">View all</Link>}>
                        {loadingTransactions ? <p className="py-6 text-center text-xs text-slate-500">Loading recent transactions…</p> : transactionsError ? <Empty text="Recent transactions could not be loaded. Please try again." /> : recentTransactions.length === 0 ? <Empty text="No recent transactions yet." /> : <div className="divide-y divide-slate-100">{recentTransactions.map((tx) => {
                            const type = String(tx.type || '').toUpperCase();
                            const income = type.includes('INCOME');
                            const expense = type.includes('EXPENSE');
                            const investment = type.includes('INVESTMENT');
                            const positive = income;
                            const amount = tx.conversionAvailable === false ? null : number(tx.amount);
                            const Icon = income ? ArrowUpRight : ArrowDownRight;
                            const color = income ? 'text-emerald-700 bg-emerald-50' : expense ? 'text-rose-700 bg-rose-50' : 'text-sky-700 bg-sky-50';
                            const typeLabel = income ? 'Income' : expense ? 'Expense' : investment ? 'Investment' : type.replace(/_/g, ' ') || 'Transaction';
                            return <div key={tx.id} className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${color}`}><Icon className="h-4 w-4" /></span><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-slate-900">{tx.title || typeLabel}</p><p className="mt-1 truncate text-[11px] text-slate-500">{typeLabel} · {tx.createdBy || 'System'} · {formatDate(tx.date)}</p></div><p className={`shrink-0 text-right text-xs font-semibold tabular-nums ${positive ? 'text-emerald-700' : 'text-slate-700'}`}>{amount == null ? '—' : `${positive ? '+' : '−'}${mixedCurrency ? amount.toLocaleString() : formatCurrency(amount, tx.currency || workingCurrency)}`}</p></div>;
                        })}</div>}
                    </Panel>

                    <Panel title="Upcoming tasks" subtitle="Your next team follow-ups." action={<Link to="/tasks" className="text-xs font-semibold text-emerald-800 hover:underline">View tasks</Link>}>
                        {tasks.length === 0 ? <Empty text="No tasks to show." /> : <div className="space-y-3">{tasks.slice(0, 4).map((task) => <div key={task.id} className="flex min-w-0 items-start gap-3"><span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500"><CheckSquare className="h-3.5 w-3.5" /></span><div className="min-w-0"><p className="break-words text-xs font-semibold text-slate-800">{task.title}</p><p className="mt-1 text-[11px] text-slate-500">{task.personnelName || 'Unassigned'} · {task.deadline ? formatDate(task.deadline) : 'No deadline'}</p></div></div>)}</div>}
                    </Panel>
                </aside>
            </div>
        </main>
    );
}

function Empty({ text }) {
    return <p className="rounded-xl border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-500">{text}</p>;
}

function OperationLink({ to, icon: Icon, tone, title, detail }) {
    const tones = {
        emerald: 'bg-emerald-50 text-emerald-700',
        sky: 'bg-sky-50 text-sky-700',
        amber: 'bg-amber-50 text-amber-700',
        slate: 'bg-slate-100 text-slate-700',
    };
    return <Link to={to} className="group flex min-w-0 items-center gap-3 rounded-xl border border-slate-200 p-3 transition hover:border-emerald-200 hover:bg-emerald-50/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tones[tone]}`}><Icon className="h-4 w-4" /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-semibold text-slate-900">{title}</span><span className="mt-0.5 block truncate text-[11px] text-slate-500">{detail}</span></span></Link>;
}
