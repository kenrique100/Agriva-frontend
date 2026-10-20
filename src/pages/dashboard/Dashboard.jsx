import { useMemo, useState } from 'react';
import { useFetch } from '@/hooks/useFetch.js';
import { useAuth } from '../../context/AuthContext';
import {
    Search, Bell, ChevronDown, Calendar, Sun, TrendingUp, TrendingDown,
    Users, Leaf, DollarSign, ArrowRight, Wallet, MapPin, Activity, Award
} from 'lucide-react';
import {
    AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
    PieChart, Pie, Cell
} from 'recharts';
import { formatCurrency, formatDate } from '@/utils/formatters.js';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#8b5cf6', '#ec4899', '#64748b'];

export default function Dashboard() {
    const { user } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const isMaster = user?.role === 'MASTER' || isAdmin;

    const { data: dashboardData, loading: loadingDash } = useFetch('/dashboard/me');
    const { data: activeInvestment } = useFetch('/investments/active');
    const { data: incomeRes, loading: loadingInc } = useFetch('/incomes?size=1000');
    const { data: expenseRes, loading: loadingExp } = useFetch('/expenses?size=1000');
    const { data: farmsRes, loading: loadingFarms } = useFetch(isAdmin ? '/users/admin/all-farms' : null);
    const { data: usersRes, loading: loadingUsers } = useFetch(isAdmin ? '/users/admin/all-users' : null);

    const [searchQuery, setSearchQuery] = useState('');
    const loading = loadingDash || loadingInc || loadingExp || (isAdmin && (loadingFarms || loadingUsers));

    // Use preferredCurrency from user context, fallback to active investment, then XAF
    const workingCurrency = activeInvestment?.currency || user?.preferredCurrency || 'XAF';

    const userName = user?.username || user?.email?.split('@')[0] || 'User';
    const farmName = user?.farmName || dashboardData?.farmName || 'Your Farm';
    const userInitial = userName.charAt(0).toUpperCase();

    const {
        totalIncome, totalExpense, netGain, netLoss, totalInvestment,
        monthlyData, expenseBreakdownData, topFarmsData, recentTransactions
    } = useMemo(() => {
        if (!dashboardData || !incomeRes || !expenseRes) return {};

        const incomes = incomeRes.content || [];
        const expenses = expenseRes.content || [];

        const incTotal = Number(dashboardData.farm?.totalIncome || 0);
        const expTotal = Number(dashboardData.farm?.totalExpense || 0);
        const invTotal = Number(dashboardData.farm?.totalInvestment || 0);
        const difference = incTotal - expTotal;

        // A. Line Chart
        const monthMap = {};
        const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

        incomes.forEach(inc => {
            const d = new Date(inc.incomeDate);
            const key = `${monthNames[d.getMonth()]}`;
            if (!monthMap[key]) monthMap[key] = { name: key, income: 0, expense: 0, sort: d.getMonth() };
            monthMap[key].income += Number(inc.amountReceived);
        });

        expenses.forEach(exp => {
            const d = new Date(exp.expenseDate);
            const key = `${monthNames[d.getMonth()]}`;
            if (!monthMap[key]) monthMap[key] = { name: key, income: 0, expense: 0, sort: d.getMonth() };
            monthMap[key].expense += Number(exp.amountPaid);
        });

        const monthlyData = Object.values(monthMap).sort((a, b) => a.sort - b.sort).slice(-5);

        // B. Expense Breakdown
        const catMap = {};
        expenses.forEach(exp => {
            const cat = exp.category || 'MISCELLANEOUS';
            if (!catMap[cat]) catMap[cat] = 0;
            catMap[cat] += Number(exp.amountPaid);
        });

        const expenseBreakdownData = Object.keys(catMap).map((key, index) => ({
            name: key.replace(/_/g, ' '),
            value: catMap[key],
            color: COLORS[index % COLORS.length]
        })).sort((a, b) => b.value - a.value).slice(0, 6);

        // C. Top Farms
        let topFarmsData = [];
        if (isAdmin && Array.isArray(farmsRes?.farms)) {
            topFarmsData = farmsRes.farms
                .map(f => ({
                    id:     f.farmId,
                    name:   f.farmName,
                    income: f.totalIncomeAmount || 0,
                }))
                .sort((a, b) => b.income - a.income)
                .slice(0, 5);
        }

        return {
            totalIncome: incTotal,
            totalExpense: expTotal,
            totalInvestment: invTotal,
            netGain: difference > 0 ? difference : 0,
            netLoss: difference < 0 ? -difference : 0,
            monthlyData,
            expenseBreakdownData,
            topFarmsData,
            recentTransactions: dashboardData.transactions?.slice(0, 5) || []
        };
    }, [dashboardData, incomeRes, expenseRes, farmsRes, isAdmin]);

    if (loading) return (
        <div className="flex h-[80vh] items-center justify-center">
            <div className="flex flex-col items-center gap-4 text-muted-foreground">
                <Activity className="h-8 w-8 animate-pulse text-primary-500" />
                <p className="text-sm font-medium">Loading dashboard data...</p>
            </div>
        </div>
    );

    if (!dashboardData) return <div className="p-8 text-center text-red-500 font-medium">Failed to load dashboard data.</div>;

    const totalFarms = farmsRes?.totalFarms ?? farmsRes?.farms?.length ?? 0;
    const totalUsers = Array.isArray(usersRes) ? usersRes.length : 0;
    const gridCols = isAdmin ? "lg:grid-cols-4 xl:grid-cols-6" : "lg:grid-cols-5";

    return (
        <div className="space-y-8 max-w-[1600px] mx-auto pb-10">

            {/* Top Header Bar */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white p-4 rounded-xl border shadow-sm">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                        type="text"
                        placeholder="Search anything..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-transparent focus:border-primary-300 focus:bg-white rounded-lg text-sm transition-all focus:outline-none focus:ring-2 focus:ring-primary-100"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <div className="flex items-center gap-4 ml-auto">
                    <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                        <Bell className="h-5 w-5" />
                        <span className="absolute top-1.5 right-1.5 h-2 w-2 bg-red-500 rounded-full border-2 border-white"></span>
                    </button>
                    <div className="flex items-center gap-3 pl-4 border-l cursor-pointer hover:bg-gray-50 p-2 rounded-lg transition-colors">
                        <div className="h-9 w-9 bg-gradient-to-br from-primary-100 to-primary-200 rounded-full flex items-center justify-center overflow-hidden shadow-inner">
                            <span className="text-primary-700 font-bold text-sm">{userInitial}</span>
                        </div>
                        <div className="hidden sm:block">
                            <p className="text-sm font-semibold text-gray-900 leading-none">{userName}</p>
                            <p className="text-xs text-gray-500 mt-1 capitalize">{user?.role || 'System User'}</p>
                        </div>
                        <ChevronDown className="h-4 w-4 text-gray-400" />
                    </div>
                </div>
            </div>

            {/* Advanced Welcome Banner */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-gray-600 to-gray-600 p-8 sm:p-10 shadow-lg">
                <div className="absolute right-0 top-0 h-full w-1/3 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-10 pointer-events-none mix-blend-overlay"></div>
                <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-primary-500/20 blur-3xl"></div>

                <div className="relative z-10 flex flex-col lg:flex-row justify-between items-start lg:items-end gap-6">
                    <div>
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-primary-300 text-xs font-semibold tracking-wide backdrop-blur-sm mb-4 border border-white/10">
                            <MapPin className="h-3.5 w-3.5" /> {farmName}
                        </div>

                        <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight flex flex-wrap items-center gap-2">
                            Welcome back, {userName} to <span className="text-primary-400">{farmName}</span>
                            <span className="text-3xl animate-bounce">👋</span>
                        </h1>

                        <p className="text-gray-400 mt-2 max-w-xl">
                            Here is the latest financial overview and operational summary for your farming business.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <div className="flex items-center gap-2 bg-black/30 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 text-sm text-gray-200 font-medium shadow-sm">
                            <Calendar className="h-4 w-4 text-primary-400" />
                            {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </div>
                        <div className="flex items-center gap-2 bg-black/30 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 text-sm text-gray-200 font-medium shadow-sm">
                            <Sun className="h-4 w-4 text-amber-400" />
                            28°C <span className="text-gray-400 font-normal ml-1">Clear</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* KPI Cards */}
            <div className={`grid grid-cols-1 md:grid-cols-2 ${gridCols} gap-5`}>
                {isAdmin && (
                    <>
                        <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white group">
                            <CardContent className="p-5">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Farms</p>
                                        <h3 className="text-2xl font-bold text-gray-900">{totalFarms}</h3>
                                    </div>
                                    <div className="h-10 w-10 bg-primary-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Leaf className="h-5 w-5 text-primary-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                        <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white group">
                            <CardContent className="p-5">
                                <div className="flex justify-between items-start">
                                    <div>
                                        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Users</p>
                                        <h3 className="text-2xl font-bold text-gray-900">{totalUsers}</h3>
                                    </div>
                                    <div className="h-10 w-10 bg-blue-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                        <Users className="h-5 w-5 text-blue-600" />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </>
                )}

                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white group">
                    <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Income</p>
                                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totalIncome, workingCurrency)}</h3>
                            </div>
                            <div className="h-10 w-10 bg-emerald-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                <DollarSign className="h-5 w-5 text-emerald-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white group">
                    <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Expenses</p>
                                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totalExpense, workingCurrency)}</h3>
                            </div>
                            <div className="h-10 w-10 bg-red-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                <TrendingDown className="h-5 w-5 text-red-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm hover:shadow-md transition-shadow bg-white group">
                    <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Investment</p>
                                <h3 className="text-2xl font-bold text-gray-900">{formatCurrency(totalInvestment, workingCurrency)}</h3>
                            </div>
                            <div className="h-10 w-10 bg-indigo-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                                <Wallet className="h-5 w-5 text-indigo-600" />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className={`border-0 shadow-sm hover:shadow-md transition-shadow group ${netGain > 0 ? 'bg-gradient-to-br from-emerald-50 to-white border-emerald-100' : 'bg-white'}`}>
                    <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Net Gain</p>
                                <h3 className={`text-2xl font-bold ${netGain > 0 ? 'text-emerald-600' : 'text-gray-400'}`}>
                                    {formatCurrency(netGain, workingCurrency)}
                                </h3>
                            </div>
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${netGain > 0 ? 'bg-emerald-100' : 'bg-gray-100'}`}>
                                <TrendingUp className={`h-5 w-5 ${netGain > 0 ? 'text-emerald-600' : 'text-gray-400'}`} />
                            </div>
                        </div>
                    </CardContent>
                </Card>

                <Card className={`border-0 shadow-sm hover:shadow-md transition-shadow group ${netLoss > 0 ? 'bg-gradient-to-br from-red-50 to-white border-red-100' : 'bg-white'}`}>
                    <CardContent className="p-5">
                        <div className="flex justify-between items-start">
                            <div>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Net Loss</p>
                                <h3 className={`text-2xl font-bold ${netLoss > 0 ? 'text-red-600' : 'text-gray-400'}`}>
                                    {formatCurrency(netLoss, workingCurrency)}
                                </h3>
                            </div>
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform ${netLoss > 0 ? 'bg-red-100' : 'bg-gray-100'}`}>
                                <TrendingDown className={`h-5 w-5 ${netLoss > 0 ? 'text-red-600' : 'text-gray-400'}`} />
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <Card className="lg:col-span-2 border-0 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-lg font-bold text-gray-800 flex items-center gap-2">
                            <Activity className="h-5 w-5 text-gray-400" /> Financial Overview
                        </CardTitle>
                        <div className="flex items-center gap-4 text-xs font-semibold">
                            <span className="flex items-center gap-1.5 text-emerald-600"><span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span> Income</span>
                            <span className="flex items-center gap-1.5 text-red-500"><span className="h-2.5 w-2.5 rounded-full bg-red-500"></span> Expenses</span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[320px] mt-4">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                                    <defs>
                                        <linearGradient id="colorIncome" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.4}/>
                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                                        </linearGradient>
                                        <linearGradient id="colorExpense" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#ef4444" stopOpacity={0.4}/>
                                            <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} dy={10} />
                                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} tickFormatter={(value) => `${value / 1000}k`} />
                                    <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#f1f5f9" />
                                    <RechartsTooltip
                                        formatter={(value) => formatCurrency(value, workingCurrency)}
                                        contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                                    />
                                    <Area type="monotone" dataKey="income" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorIncome)" />
                                    <Area type="monotone" dataKey="expense" stroke="#ef4444" strokeWidth={3} fillOpacity={1} fill="url(#colorExpense)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    </CardContent>
                </Card>

                <Card className="border-0 shadow-sm">
                    <CardHeader>
                        <CardTitle className="text-lg font-bold text-gray-800">Expense Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="relative h-[240px] flex items-center justify-center">
                            <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                    <Pie
                                        data={expenseBreakdownData}
                                        cx="50%" cy="50%"
                                        innerRadius={75} outerRadius={95}
                                        paddingAngle={4}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {expenseBreakdownData.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={entry.color} />
                                        ))}
                                    </Pie>
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                                <span className="text-xl font-extrabold text-gray-900">{formatCurrency(totalExpense, workingCurrency)}</span>
                                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-1">Total Spent</span>
                            </div>
                        </div>
                        <ol className="space-y-3.5 mt-6">
                            {expenseBreakdownData.map((item, index) => (
                                <li key={index} className="flex items-center justify-between text-sm group">
                                    <div className="flex items-center gap-3 truncate">
                                        <span className="text-xs font-bold text-gray-300 w-4 text-right group-hover:text-gray-500 transition-colors">{index + 1}.</span>
                                        <span className="h-2.5 w-2.5 rounded-full shrink-0 shadow-sm" style={{ backgroundColor: item.color }}></span>
                                        <span className="text-gray-600 font-medium truncate group-hover:text-gray-900 transition-colors" title={item.name}>{item.name}</span>
                                    </div>
                                    <span className="font-bold text-gray-900 shrink-0 ml-2">{formatCurrency(item.value, workingCurrency)}</span>
                                </li>
                            ))}
                        </ol>
                    </CardContent>
                </Card>
            </div>

            {/* Tables Row */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="border-0 shadow-sm">
                    <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-gray-100">
                        <CardTitle className="text-lg font-bold text-gray-800">Recent Transactions</CardTitle>
                        <Button variant="ghost" size="sm" className="text-gray-500 hover:text-primary-600 text-sm font-semibold group">
                            View All <ArrowRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                        </Button>
                    </CardHeader>
                    <CardContent className="pt-0">
                        <Table>
                            <TableHeader>
                                <TableRow className="border-none hover:bg-transparent">
                                    <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Date</TableHead>
                                    <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Type</TableHead>
                                    <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Description</TableHead>
                                    <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Amount</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {recentTransactions.length === 0 ? (
                                    <TableRow>
                                        <TableCell colSpan={4} className="text-center py-8 text-muted-foreground text-sm">No records found</TableCell>
                                    </TableRow>
                                ) : (
                                    recentTransactions.map(tx => (
                                        <TableRow key={tx.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors group">
                                            <TableCell className="text-sm text-gray-500 font-medium">{formatDate(tx.occurredAt)}</TableCell>
                                            <TableCell>
                                                <Badge
                                                    variant="secondary"
                                                    className={`text-[10px] font-bold tracking-wide uppercase px-2.5 py-1 border-0 ${
                                                        tx.income > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'
                                                    }`}
                                                >
                                                    {tx.income > 0 ? 'Income' : 'Expense'}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-sm font-semibold text-gray-900 truncate max-w-[150px]">{tx.reason || tx.transactionRef}</TableCell>
                                            <TableCell className={`text-sm font-bold text-right ${tx.income > 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                                                {tx.income > 0 ? '+' : '-'}{formatCurrency(tx.income > 0 ? tx.income : tx.expense, workingCurrency)}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                {isAdmin && (
                    <Card className="border-0 shadow-sm">
                        <CardHeader className="flex flex-row items-center justify-between pb-4 border-b border-gray-100">
                            <CardTitle className="text-lg font-bold text-gray-800">Top Farms by Performance</CardTitle>
                            <Button variant="ghost" size="sm" className="text-gray-500 hover:text-primary-600 text-sm font-semibold group">
                                View All <ArrowRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
                            </Button>
                        </CardHeader>
                        <CardContent className="pt-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="border-none hover:bg-transparent">
                                        <TableHead className="w-12 text-[11px] font-bold text-gray-400 uppercase tracking-wider">#</TableHead>
                                        <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">Farm Name</TableHead>
                                        <TableHead className="text-[11px] font-bold text-gray-400 uppercase tracking-wider text-right">Total Income</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {topFarmsData.length === 0 ? (
                                        <TableRow>
                                            <TableCell colSpan={3} className="text-center py-8 text-muted-foreground text-sm">No farms found</TableCell>
                                        </TableRow>
                                    ) : (
                                        topFarmsData.map((farm, index) => (
                                            <TableRow key={farm.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors group">
                                                <TableCell className="text-sm font-bold text-gray-400 group-hover:text-gray-600">
                                                    {index === 0 ? <Award className="h-5 w-5 text-amber-500" /> : index + 1}
                                                </TableCell>
                                                <TableCell className="flex items-center gap-3">
                                                    <div className={`h-8 w-8 rounded-lg flex items-center justify-center ${index === 0 ? 'bg-amber-100 text-amber-600' : 'bg-primary-50 text-primary-600'}`}>
                                                        <Leaf className="h-4 w-4" />
                                                    </div>
                                                    <span className="text-sm font-semibold text-gray-900">{farm.name}</span>
                                                </TableCell>
                                                <TableCell className="text-sm font-bold text-right text-gray-900">{formatCurrency(farm.income, workingCurrency)}</TableCell>
                                            </TableRow>
                                        ))
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}