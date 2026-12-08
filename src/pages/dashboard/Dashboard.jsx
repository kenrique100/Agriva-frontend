import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '@/context/AuthContext';
import { Plus, Sprout, Fish, Egg, CheckSquare,
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Button } from "@/components/ui/button";
import StatCard from '@/components/feeding/StatCard.jsx';

export default function Dashboard() {
    const { user } = useAuth();
    const isMaster = user?.role === 'MASTER' || user?.role === 'ADMIN';

    // Fetch Data
    const { data: dashboardData, loading: loadingDash } = useFetch('/dashboard/me');
    const { data: activeInvestment } = useFetch('/investments/active');
    const { data: incomeRes } = useFetch('/incomes?size=100');
    const { data: expenseRes } = useFetch('/expenses?size=100');
    const { data: productivityRes } = useFetch('/dashboard/productivity');
    const { data: tasksRes } = useFetch('/tasks?size=5');
    const { data: fisherySummary } = useFetch('/fishery/summary');
    const { data: housesRes } = useFetch('/poultry/houses?size=1');

    const workingCurrency = activeInvestment?.currency || user?.preferredCurrency || 'XAF';
    const userName = user?.username || user?.email?.split('@')[0] || 'Farmer';

    // Calculate stats
    const { totalIncome, totalExpense, netResult, chartData, recentTransactions } = useMemo(() => {
        if (!dashboardData || !incomeRes || !expenseRes) return {};

        const incomes = incomeRes.content || [];
        const expenses = expenseRes.content || [];

        const incTotal = Number(dashboardData.farm?.totalIncome || 0);
        const expTotal = Number(dashboardData.farm?.totalExpense || 0);
        const net = incTotal - expTotal;

        // Build Chart Data
        const monthMap = {};
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        incomes.forEach(inc => {
            const d = new Date(inc.incomeDate);
            const key = monthNames[d.getMonth()];
            if (!monthMap[key]) monthMap[key] = { name: key, income: 0, expense: 0, sort: d.getMonth() };
            monthMap[key].income += Number(inc.amountReceived);
        });
        expenses.forEach(exp => {
            const d = new Date(exp.expenseDate);
            const key = monthNames[d.getMonth()];
            if (!monthMap[key]) monthMap[key] = { name: key, income: 0, expense: 0, sort: d.getMonth() };
            monthMap[key].expense += Number(exp.amountPaid);
        });

        const chartData = Object.values(monthMap).sort((a, b) => a.sort - b.sort).slice(-6);

        return {
            totalIncome: incTotal,
            totalExpense: expTotal,
            netResult: net,
            chartData,
            recentTransactions: dashboardData.transactions?.slice(0, 5) || []
        };
    }, [dashboardData, incomeRes, expenseRes]);

    const productivity = productivityRes?.users || [];
    const tasks = tasksRes?.content || [];

    if (loadingDash) return <div className="p-8 text-center text-gray-500">Loading dashboard...</div>;
    if (!dashboardData) return <div className="p-8 text-center text-red-500">Failed to load dashboard.</div>;

    return (
        <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-6">

            {/* WELCOME BANNER */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-2">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Dashboard</h1>
                    <p className="text-sm text-gray-500 mt-1">Monitor your farm's finances, operations and team.</p>
                    <div className="flex items-center gap-3 mt-3">
                        <span className="text-lg font-bold text-gray-900">Welcome back, {userName}!</span>
                        <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 text-xs font-medium">Personal</span>
                        <span className="px-2 py-0.5 rounded-full bg-[#0D5F3B] text-white text-xs font-medium">Farm</span>
                    </div>
                </div>
                <div className="flex items-center gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <Link to="/incomes" className="flex-1 md:flex-none">
                        <Button variant="outline" className="w-full border-gray-300 bg-white">
                            <Plus className="h-4 w-4 mr-2" /> New income
                        </Button>
                    </Link>
                    <Link to="/expenses" className="flex-1 md:flex-none">
                        <Button variant="accent" className="w-full">
                            <Plus className="h-4 w-4 mr-2" /> New expense
                        </Button>
                    </Link>
                </div>
            </div>

            {/* MAIN GRID */}
            <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

                {/* LEFT COLUMN (3/4 width) */}
                <div className="lg:col-span-3 space-y-6">
                    {/* Top Stat Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <StatCard
                            title="Total income"
                            value={formatCurrency(totalIncome, workingCurrency)}
                            trend="+11.9% vs last month"
                            trendUp={true}
                        />
                        <StatCard
                            title="Total expenses"
                            value={formatCurrency(totalExpense, workingCurrency)}
                            trend="+4.2% vs last month"
                            trendUp={false}
                        />
                        <StatCard
                            title="Investments"
                            value={formatCurrency(dashboardData.farm?.totalInvestment || 0, workingCurrency)}
                            trend="3 active of 5 total"
                        />
                    </div>

                    {/* Area Chart */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
                        <div className="flex justify-between items-center mb-6">
                            <h2 className="text-base font-bold text-gray-900">Income vs expenses</h2>
                            <select className="text-xs border border-gray-200 rounded-md px-2 py-1 text-gray-600 bg-gray-50">
                                <option>Monthly view</option>
                            </select>
                        </div>
                        <div className="h-[280px]">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0D5F3B" stopOpacity={0.1}/>
                                            <stop offset="95%" stopColor="#0D5F3B" stopOpacity={0}/>
                                        </linearGradient>
                                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#E89F16" stopOpacity={0.1}/>
                                            <stop offset="95%" stopColor="#E89F16" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9CA3AF', fontSize: 12 }} tickFormatter={(v) => `${v / 1000000}M`} />
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F3F4F6" />
                                    <RechartsTooltip
                                        contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                        formatter={(value) => formatCurrency(value, workingCurrency)}
                                    />
                                    <Area type="monotone" dataKey="income" stroke="#0D5F3B" strokeWidth={2} fillOpacity={1} fill="url(#colorIncome)" />
                                    <Area type="monotone" dataKey="expense" stroke="#E89F16" strokeWidth={2} fillOpacity={1} fill="url(#colorExpense)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Bottom Row: Productivity & Ops */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Team Productivity */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-sm font-bold text-gray-900">Team productivity</h2>
                                <Link to="/personnel" className="text-xs text-gray-500 hover:text-gray-900">Personnel &gt;</Link>
                            </div>
                            <div className="space-y-4">
                                {productivity.length === 0 ? (
                                    <p className="text-xs text-gray-500">No productivity data.</p>
                                ) : productivity.slice(0, 4).map(p => (
                                    <div key={p.personnelId}>
                                        <div className="flex justify-between text-xs mb-1">
                                            <span className="font-medium text-gray-800">{p.name} · {p.department?.replace(/_/g, ' ')}</span>
                                            <span className="text-gray-500 font-mono">{p.totalHoursWorked || 0} / {p.expectedHours || 160} h</span>
                                        </div>
                                        <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full"
                                                style={{ width: `${Math.min(100, ((p.totalHoursWorked || 0) / (p.expectedHours || 160)) * 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Farm Operations */}
                        <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                            <h2 className="text-sm font-bold text-gray-900 mb-4">Farm operations</h2>
                            <div className="grid grid-cols-2 gap-3">
                                <Link to="/crops/cycles" className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100">
                                    <div className="h-8 w-8 rounded-md bg-emerald-50 flex items-center justify-center shrink-0">
                                        <Sprout className="h-4 w-4 text-emerald-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-gray-900">Crop cycles</p>
                                        <p className="text-[10px] text-emerald-600 font-medium">6 growing</p>
                                    </div>
                                </Link>
                                <Link to="/fishery/ponds" className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100">
                                    <div className="h-8 w-8 rounded-md bg-blue-50 flex items-center justify-center shrink-0">
                                        <Fish className="h-4 w-4 text-blue-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-gray-900">Fish ponds</p>
                                        <p className="text-[10px] text-blue-600 font-medium">
                                            {fisherySummary
                                                ? `${fisherySummary.activePondCount ?? 0} ponds · ${fisherySummary.totalFish ?? 0} fish`
                                                : '—'}
                                        </p>
                                    </div>
                                </Link>
                                <Link to="/poultry/houses" className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100">
                                    <div className="h-8 w-8 rounded-md bg-orange-50 flex items-center justify-center shrink-0">
                                        <Egg className="h-4 w-4 text-orange-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-gray-900">Poultry batches</p>
                                        <p className="text-[10px] text-orange-600 font-medium">{housesRes?.totalElements || 0} active</p>
                                    </div>
                                </Link>
                                <Link to="/tasks" className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50 border border-transparent hover:border-gray-100">
                                    <div className="h-8 w-8 rounded-md bg-gray-100 flex items-center justify-center shrink-0">
                                        <CheckSquare className="h-4 w-4 text-gray-600" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-gray-900">Open tasks</p>
                                        <p className="text-[10px] text-gray-500 font-medium">12 pending</p>
                                    </div>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                {/* RIGHT COLUMN (1/4 width) */}
                <div className="lg:col-span-1 space-y-6">
                    {/* Farm Balance Card */}
                    <div className="bg-[#0D5F3B] rounded-xl shadow-sm p-6 text-white relative overflow-hidden flex flex-col justify-between min-h-[220px]">
                        <div className="absolute -right-10 -top-10 h-40 w-40 bg-white/5 rounded-full blur-2xl"></div>

                        <div>
                            <div className="flex justify-between items-start mb-2">
                                <p className="text-xs font-bold text-white/70 uppercase tracking-widest">Farm balance</p>
                                <span className="px-2 py-0.5 rounded bg-black/20 text-[10px] font-bold text-white/90">{workingCurrency}</span>
                            </div>
                            <p className="text-xs text-white/80 mb-1">Net position</p>
                            <h2 className="text-3xl font-extrabold tracking-tight">
                                {formatCurrency(netResult, workingCurrency)}
                            </h2>
                        </div>

                        <div className="grid grid-cols-2 gap-4 mt-6 pt-4 border-t border-white/10">
                            <div>
                                <p className="text-[10px] text-white/60 uppercase font-semibold">Net gain</p>
                                <p className="text-xs font-bold mt-0.5">{formatCurrency(netResult, workingCurrency)}</p>
                            </div>
                            <div>
                                <p className="text-[10px] text-white/60 uppercase font-semibold">Investments</p>
                                <p className="text-xs font-bold mt-0.5">{formatCurrency(dashboardData.farm?.totalInvestment || 0, workingCurrency)}</p>
                            </div>
                        </div>

                        <Link to="/transactions" className="mt-6">
                            <Button className="w-full bg-[#E89F16] hover:bg-[#d97706] text-white font-bold border-none shadow-md">
                                <Plus className="h-4 w-4 mr-2" /> Add transaction
                            </Button>
                        </Link>
                    </div>

                    {/* Recent Transactions List */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-sm font-bold text-gray-900">Recent transactions</h2>
                            <Link to="/transactions" className="text-xs text-[#0D5F3B] font-semibold hover:underline">View all &gt;</Link>
                        </div>
                        <div className="space-y-4">
                            {recentTransactions.length === 0 ? (
                                <p className="text-xs text-gray-500">No recent transactions.</p>
                            ) : recentTransactions.map(tx => (
                                <div key={tx.id} className="flex items-center justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className="h-8 w-8 rounded-full bg-gray-50 flex items-center justify-center text-[10px] font-bold text-gray-500 shrink-0">
                                            TX
                                        </div>
                                        <div>
                                            <p className="text-xs font-bold text-gray-900">{tx.reason}</p>
                                            <p className="text-[10px] text-gray-500">{tx.createdByUsername || 'System'} · {formatDate(tx.occurredAt)}</p>
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <p className={`text-xs font-bold ${tx.income > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                            {tx.income > 0 ? '+' : '-'}{formatCurrency(tx.income > 0 ? tx.income : tx.expense, workingCurrency)}
                                        </p>
                                        <p className="text-[10px] text-gray-400 capitalize">{tx.status || 'Posted'}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Tasks due this week */}
                    <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-sm font-bold text-gray-900">Tasks due this week</h2>
                            <Link to="/tasks" className="text-xs text-[#0D5F3B] font-semibold hover:underline">Tasks &gt;</Link>
                        </div>
                        <div className="space-y-3">
                            {tasks.length === 0 ? (
                                <p className="text-xs text-gray-500">No tasks due.</p>
                            ) : tasks.slice(0, 3).map(t => (
                                <div key={t.id} className="flex items-start gap-2">
                                    <div className="h-5 w-5 rounded border border-gray-300 flex items-center justify-center shrink-0 mt-0.5">
                                        <CheckSquare className="h-3 w-3 text-gray-300" />
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold text-gray-900">{t.title}</p>
                                        <p className="text-[10px] text-gray-500">{t.personnelName} · {formatDate(t.deadline)}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}